variable "manage_ecs_cluster" {
  description = "Adopt the existing Fargate cluster or create it in a fresh environment."
  type        = bool
  default     = false
}

resource "aws_ecs_cluster" "api" {
  count = var.manage_ecs_cluster ? 1 : 0
  name  = var.prefix

  setting {
    name  = "containerInsights"
    value = "disabled"
  }

  configuration {
    execute_command_configuration {
      logging = "DEFAULT"
    }
  }

  tags = { Project = "RuneAndReason", Environment = "production" }
}

resource "aws_ecs_cluster_capacity_providers" "api" {
  count              = var.manage_ecs_cluster ? 1 : 0
  cluster_name       = aws_ecs_cluster.api[0].name
  capacity_providers = ["FARGATE", "FARGATE_SPOT"]
}

import {
  for_each = var.existing != null && var.manage_ecs_cluster ? local.manual : {}
  to       = aws_ecs_cluster.api[0]
  id       = var.prefix
}

import {
  for_each = var.existing != null && var.manage_ecs_cluster ? local.manual : {}
  to       = aws_ecs_cluster_capacity_providers.api[0]
  id       = var.prefix
}
