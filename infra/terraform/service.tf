variable "api_service" {
  description = "Initial registered API task definition ARN and whether to adopt the existing service."
  type = object({
    task_definition = string
    adopt           = optional(bool, false)
  })
  default = null
}

resource "aws_ecs_service" "api" {
  count                             = var.api_service == null ? 0 : 1
  name                              = "${var.prefix}-api"
  cluster                           = aws_ecs_cluster.api[0].arn
  launch_type                       = "FARGATE"
  task_definition                   = var.api_service.task_definition
  desired_count                     = 0
  health_check_grace_period_seconds = 60

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  network_configuration {
    subnets          = [aws_subnet.this["public-a"].id, aws_subnet.this["public-b"].id]
    assign_public_ip = true
    security_groups  = [aws_security_group.api[0].id]
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.api["api"].arn
    container_name   = "api"
    container_port   = 3001
  }

  depends_on = [aws_lb_listener.https, aws_route.internet, aws_route_table_association.this]
  lifecycle {
    # GitHub releases set the current revision and start the first task.
    ignore_changes = [task_definition, desired_count]
    precondition {
      condition     = var.manage_ecs_cluster && var.api_load_balancer != null && var.api_target_group != null && local.manage_groups
      error_message = "Configure the cluster, security groups, ALB and target group before enabling the API service."
    }
  }
}

import {
  for_each = try(var.api_service.adopt, false) ? { api = var.prefix } : {}
  to       = aws_ecs_service.api[0]
  id       = "${each.value}/${each.value}-api"
}
