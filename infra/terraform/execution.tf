variable "manage_execution_roles" {
  type        = bool
  default     = false
  description = "Create or adopt both ECS task execution roles."
}

variable "enable_execution_permissions" {
  type        = bool
  default     = false
  description = "Attach scoped permissions after the ECR repository, log groups and three secrets exist."
}

locals {
  execution_secrets = {
    api       = ["api", "database/api"]
    migration = ["database/migration"]
  }
  execution_roles    = var.manage_execution_roles ? local.execution_secrets : {}
  execution_policies = var.enable_execution_permissions ? local.execution_secrets : {}
}

resource "aws_iam_role" "execution" {
  for_each = local.execution_roles
  name     = "${var.prefix}-${each.key}-execution"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "ecs-tasks.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
  tags = { Project = "RuneAndReason", Environment = "production" }
}

import {
  for_each = var.existing != null ? local.execution_roles : {}
  to       = aws_iam_role.execution[each.key]
  id       = "${var.prefix}-${each.key}-execution"
}

# Read metadata only. Never fetch secret versions into Terraform state.
data "aws_secretsmanager_secret" "execution" {
  for_each = toset(flatten(values(local.execution_policies)))
  name     = "${var.prefix}/${each.key}"
}

data "aws_cloudwatch_log_group" "execution" {
  for_each = var.manage_execution_logs ? {} : local.execution_policies
  name     = "/ecs/${var.prefix}-${each.key}"
}

locals {
  execution_secret_arns = { for role, paths in local.execution_policies : role => [for path in paths : data.aws_secretsmanager_secret.execution[path].arn] }
}

resource "aws_iam_role_policy" "execution" {
  for_each = local.execution_policies
  name     = "${var.prefix}-${each.key}-startup"
  role     = aws_iam_role.execution[each.key].name
  lifecycle {
    precondition {
      condition     = var.manage_execution_roles && var.manage_api_repository
      error_message = "Manage the execution roles and API repository before enabling startup permissions."
    }
  }
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      { Effect = "Allow", Action = "ecr:GetAuthorizationToken", Resource = "*" },
      {
        Effect   = "Allow"
        Action   = ["ecr:BatchCheckLayerAvailability", "ecr:GetDownloadUrlForLayer", "ecr:BatchGetImage"]
        Resource = aws_ecr_repository.api[0].arn
      },
      {
        Effect   = "Allow"
        Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${trimsuffix(var.manage_execution_logs ? aws_cloudwatch_log_group.execution[each.key].arn : data.aws_cloudwatch_log_group.execution[each.key].arn, ":*")}:log-stream:*"
      },
      {
        Effect   = "Allow"
        Action   = "secretsmanager:GetSecretValue"
        Resource = local.execution_secret_arns[each.key]
      }
    ]
  })
}

import {
  for_each = var.existing != null ? local.execution_policies : {}
  to       = aws_iam_role_policy.execution[each.key]
  id       = "${var.prefix}-${each.key}-execution:${var.prefix}-${each.key}-startup"
}
