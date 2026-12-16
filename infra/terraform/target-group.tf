variable "api_target_group" {
  description = "Set existing_arn for manual adoption or pass an empty object to create a new group."
  type        = object({ existing_arn = optional(string) })
  default     = null
}

locals {
  api_target_groups = var.api_target_group == null ? {} : { api = var.api_target_group }
}

resource "aws_lb_target_group" "api" {
  for_each         = local.api_target_groups
  name             = "${var.prefix}-api-tg"
  vpc_id           = aws_vpc.main.id
  protocol         = "HTTP"
  protocol_version = "HTTP1"
  port             = 3001
  target_type      = "ip"
  ip_address_type  = "ipv4"
  health_check {
    enabled             = true
    path                = "/health"
    protocol            = "HTTP"
    port                = "traffic-port"
    interval            = 30
    timeout             = 5
    healthy_threshold   = 2
    unhealthy_threshold = 3
    matcher             = "200"
  }
  tags = { Project = "RuneAndReason", Environment = "production" }
}

import {
  for_each = { for k, v in local.api_target_groups : k => v if v.existing_arn != null }
  to       = aws_lb_target_group.api[each.key]
  id       = each.value.existing_arn
}
