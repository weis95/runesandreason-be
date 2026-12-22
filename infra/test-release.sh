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
sleep() { echo "sleep $1" >>"$log"; }
aws() {
  echo "$*" >>"$log"
  case "$1 $2" in
    'sts get-caller-identity') echo 123456789012 ;;
    'ecr get-login-password') echo example ;;
    'ecr describe-images') printf 'sha256:%064d\n' 0 ;;
    'ecs describe-services')
      local revision=old state=COMPLETED running=1
      if grep -q '^ecs update-service' "$log"; then
        revision=new
        case "$scenario" in
          delayed) if ! grep -q '^sleep ' "$log"; then state=IN_PROGRESS; fi ;;
          draining) if ! grep -q '^sleep ' "$log"; then running=2; fi ;;
          rollback) revision=old ;;
          late-rollback) if grep -q '^sleep ' "$log"; then revision=old; else state=IN_PROGRESS; fi ;;
          rollout-failed) state=FAILED ;;
          stuck) state=IN_PROGRESS ;;
          read-error) return 1 ;;
        esac
      fi
      echo '{"services":[{"status":"ACTIVE","taskDefinition":"'"$revision"'","deploymentController":{"type":"ECS"},"runningCount":'"$running"',"desiredCount":1,"networkConfiguration":{"awsvpcConfiguration":{"subnets":["public-a","public-b"],"securityGroups":["sg-api"],"assignPublicIp":"ENABLED"}},"deployments":[{"status":"PRIMARY","taskDefinition":"'"$revision"'","rolloutState":"'"$state"'"}]}]}'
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
export -f gh docker aws sleep
for scenario in stale failed rollback success delayed draining late-rollback rollout-failed stuck read-error; do
  export scenario
  : >"$log"
  status=0
  output=$(bash infra/release.sh 2>&1) || status=$?
  echo "$scenario ($status): ${output##*$'\n'}"
  case "$scenario" in
    stale) [[ ! -s "$log" && "$status" == 0 ]] || exit 1; continue ;;
    failed) [[ "$status" != 0 ]] && grep -q '^ecs describe-tasks' "$log" || exit 1
      if grep -q '^ecs update-service' "$log"; then exit 1; fi
      continue ;;
  esac

  # Only the read after services-stable may repeat.
  [[ $(grep -c '^ecs run-task' "$log") == 1 ]] || exit 1
  [[ $(grep -c '^ecs update-service.*--task-definition new' "$log") == 1 ]] || exit 1
  [[ $(grep -c '^ecs wait services-stable' "$log") == 1 ]] || exit 1
  waits=$(grep -c '^sleep ' "$log" || true)
  case "$scenario" in
    success) [[ "$status" == 0 && "$waits" == 0 ]] ;;
    delayed|draining) [[ "$status" == 0 && "$waits" == 1 && "$output" == *"Deployed abc as new"* ]] ;;
    rollback) [[ "$status" != 0 && "$waits" == 0 && "$output" == *"rolled back"* ]] ;;
    late-rollback) [[ "$status" != 0 && "$waits" == 1 && "$output" == *"rolled back"* ]] ;;
    rollout-failed) [[ "$status" != 0 && "$waits" == 0 && "$output" == *"rollout failed"* ]] ;;
    read-error) [[ "$status" != 0 && "$waits" == 0 && "$output" == *"Could not read"* ]] ;;
    stuck) [[ "$status" != 0 && "$waits" == 24 && "$output" == *"Timed out"* ]] ;;
  esac || exit 1
done
