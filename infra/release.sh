#!/usr/bin/env bash
set -euo pipefail

: "${ECS_CLUSTER:?}" "${ECS_SERVICE:?}" "${ECR_REPOSITORY:?}" "${ECS_MIGRATION_TASK:?}"
: "${GITHUB_SHA:?}" "${GITHUB_RUN_ID:?}" "${GITHUB_RUN_ATTEMPT:?}" "${GITHUB_REPOSITORY:?}" "${AWS_REGION:?}"

check_head() {
  local head
  head=$(gh api "repos/$GITHUB_REPOSITORY/git/ref/heads/main" --jq .object.sha)
  if [[ "$head" != "$GITHUB_SHA" ]]; then
    echo "Skipping superseded revision $GITHUB_SHA."
    exit 0
  fi
}

service() {
  aws ecs describe-services --cluster "$ECS_CLUSTER" --services "$ECS_SERVICE" --output json |
    jq -e '.services[0] | select(.status=="ACTIVE" and .deploymentController.type=="ECS")'
}

# Retain the configured roles, network mode, secret references and logging.
register() {
  local definition=$1
  aws ecs describe-task-definition --task-definition "$definition" --output json |
    jq -e --arg image "$image" '
      .taskDefinition | select(.containerDefinitions | length==1 and .[0].name=="api")
      | del(.taskDefinitionArn,.revision,.status,.requiresAttributes,.compatibilities,
            .registeredAt,.registeredBy,.deregisteredAt)
      | .containerDefinitions[0].image=$image' > "$work/task.json"
  aws ecs register-task-definition --cli-input-json "file://$work/task.json" --output json |
    jq -er .taskDefinition.taskDefinitionArn
}

check_head
work=$(mktemp -d)
trap 'rm -f "$work/task.json" "$work/network.json"; rmdir "$work"' EXIT
current=$(service)
previous=$(jq -er .taskDefinition <<<"$current")
jq -e '.networkConfiguration | select(.awsvpcConfiguration.subnets | length>0)' <<<"$current" > "$work/network.json"
registry="$(aws sts get-caller-identity --query Account --output text).dkr.ecr.$AWS_REGION.amazonaws.com"
tag="$GITHUB_SHA-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
image="$registry/$ECR_REPOSITORY:$tag"
aws ecr get-login-password | docker login --username AWS --password-stdin "$registry"
docker tag rune-api:checked "$image"
docker push "$image"
digest=$(aws ecr describe-images --repository-name "$ECR_REPOSITORY" --image-ids "imageTag=$tag" --query 'imageDetails[0].imageDigest' --output text)
[[ "$digest" =~ ^sha256:[a-f0-9]{64}$ ]]
image="$registry/$ECR_REPOSITORY@$digest"

migration=$(register "$ECS_MIGRATION_TASK")
next=$(register "$previous")
check_head
task=$(aws ecs run-task --cluster "$ECS_CLUSTER" --launch-type FARGATE \
  --task-definition "$migration" --network-configuration "file://$work/network.json" \
  --overrides '{"containerOverrides":[{"name":"api","command":["node","scripts/migrate.mjs"]}]}' \
  --output json | jq -er 'select(.failures | length==0) | .tasks[0].taskArn')
aws ecs wait tasks-stopped --cluster "$ECS_CLUSTER" --tasks "$task"
aws ecs describe-tasks --cluster "$ECS_CLUSTER" --tasks "$task" --output json |
  jq -e '.tasks[0].containers | length==1 and .[0].name=="api" and .[0].exitCode==0' >/dev/null ||
  { echo "Migration failed. Check CloudWatch for $task."; exit 1; }

check_head
[[ "$(service | jq -er .taskDefinition)" == "$previous" ]] || { echo 'Service changed during migration.'; exit 1; }
set --
if [[ "$(jq -r .desiredCount <<<"$current")" == 0 ]]; then set -- --desired-count 1; fi
aws ecs update-service --cluster "$ECS_CLUSTER" --service "$ECS_SERVICE" --task-definition "$next" \
  --deployment-configuration 'deploymentCircuitBreaker={enable=true,rollback=true},minimumHealthyPercent=100,maximumPercent=200' \
  "$@" --output json >/dev/null
aws ecs wait services-stable --cluster "$ECS_CLUSTER" --services "$ECS_SERVICE"
# A rollback can also reach steady state. Require the exact new revision.
service | jq -e --arg next "$next" '.taskDefinition==$next and .runningCount>0 and
  any(.deployments[]; .taskDefinition==$next and .rolloutState=="COMPLETED")' >/dev/null ||
  { echo "Release failed or rolled back. Previous task definition was $previous."; exit 1; }
echo "Deployed $GITHUB_SHA as $next. Previous task definition was $previous."
