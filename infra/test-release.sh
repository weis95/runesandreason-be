#!/usr/bin/env bash
# Exercise the release decisions without credentials or network access.
set -euo pipefail
export ECS_CLUSTER=example ECS_SERVICE=api ECR_REPOSITORY=api ECS_MIGRATION_TASK=migration
export AWS_REGION=eu-central-1 GITHUB_SHA=abc GITHUB_RUN_ID=1 GITHUB_RUN_ATTEMPT=1 GITHUB_REPOSITORY=example/app
log=$(mktemp)
export log
trap 'rm -f "$log"' EXIT
gh() { if [[ "$scenario" == stale ]]; then echo def; else echo abc; fi; }
docker() { if [[ "$1" == login ]]; then cat >/dev/null; fi; }
aws() {
  echo "$*" >>"$log"
  case "$1 $2" in
    'sts get-caller-identity') echo 123456789012 ;;
    'ecr get-login-password') echo example ;;
    'ecr describe-images') printf 'sha256:%064d\n' 0 ;;
    'ecs describe-services')
      revision=old
      if grep -q '^ecs update-service' "$log" && [[ "$scenario" != rollback ]]; then revision=new; fi
      echo '{"services":[{"status":"ACTIVE","taskDefinition":"'"$revision"'","deploymentController":{"type":"ECS"},"runningCount":1,"desiredCount":1,"networkConfiguration":{"awsvpcConfiguration":{"subnets":["public-a","public-b"],"securityGroups":["sg-api"],"assignPublicIp":"ENABLED"}},"deployments":[{"taskDefinition":"'"$revision"'","rolloutState":"COMPLETED"}]}]}'
      ;;
    'ecs describe-task-definition')
      echo '{"taskDefinition":{"family":"'"$4"'","revision":1,"containerDefinitions":[{"name":"api","image":"old"}]}}'
      ;;
    'ecs register-task-definition')
      local file=${4#file://}
      jq -e 'has("revision") == false and (.containerDefinitions[0].image | contains("@sha256:"))' "$file" >/dev/null || return 1
      if [[ $(jq -r .family "$file") == migration ]]; then
        echo '{"taskDefinition":{"taskDefinitionArn":"migrate-new"}}'
      else
        echo '{"taskDefinition":{"taskDefinitionArn":"new"}}'
      fi
      ;;
    'ecs run-task')
      [[ "$*" == *"migrate-new"* ]] || return 1
      local network=${10#file://}
      jq -e '.awsvpcConfiguration == {subnets:["public-a","public-b"],securityGroups:["sg-api"],assignPublicIp:"ENABLED"}' "$network" >/dev/null || return 1
      echo '{"failures":[],"tasks":[{"taskArn":"one"}]}' ;;
    'ecs describe-tasks')
      if [[ "$scenario" == failed ]]; then
        echo '{"tasks":[{"containers":[{"name":"api","exitCode":1}]}]}'
      else
        echo '{"tasks":[{"containers":[{"name":"api","exitCode":0}]}]}'
      fi ;;
    'ecs wait'|'ecs update-service') ;;
    *) return 1 ;;
  esac
}
export -f gh docker aws
for scenario in stale failed rollback success; do
  export scenario
  : >"$log"
  status=0
  bash infra/release.sh || status=$?
  case "$scenario" in
    stale) [[ ! -s "$log" && "$status" == 0 ]] ;;
    failed) [[ "$status" != 0 ]] && grep -q '^ecs describe-tasks' "$log" || exit 1
      if grep -q '^ecs update-service' "$log"; then exit 1; fi ;;
    rollback) [[ "$status" != 0 ]] && grep -q '^ecs wait services-stable' "$log" || exit 1 ;;
    success) [[ "$status" == 0 ]] && grep -q '^ecs update-service.*--task-definition new' "$log" || exit 1 ;;
  esac
done
