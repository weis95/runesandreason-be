variable "manage_execution_logs" {
  description = "Create or adopt the API and migration CloudWatch log groups."
  type        = bool
  default     = false
}

resource "aws_cloudwatch_log_group" "execution" {
  for_each          = var.manage_execution_logs ? local.execution_secrets : {}
  name              = "/ecs/${var.prefix}-${each.key}"
  log_group_class   = "STANDARD"
  retention_in_days = 14
  tags              = { Project = "RuneAndReason", Environment = "production" }
}

import {
  for_each = var.existing != null && var.manage_execution_logs ? local.execution_secrets : {}
  to       = aws_cloudwatch_log_group.execution[each.key]
  id       = "/ecs/${var.prefix}-${each.key}"
}
