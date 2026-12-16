variable "api_load_balancer" {
  description = "Set all three ARNs to adopt an existing ALB and its listeners, or use {} for a new ALB."
  type = object({
    existing_arn = optional(string)
    http_arn     = optional(string)
    https_arn    = optional(string)
  })
  default = null
  validation {
    condition     = var.api_load_balancer == null ? true : contains([0, 3], length(compact(values(var.api_load_balancer))))
    error_message = "Supply all three ARNs together or omit all three."
  }
}

locals {
  api_balancers      = var.api_load_balancer == null ? {} : { api = var.api_load_balancer }
  existing_balancers = { for k, v in local.api_balancers : k => v if v.existing_arn != null }
}

resource "aws_lb" "api" {
  for_each           = local.api_balancers
  name               = "${var.prefix}-alb"
  internal           = false
  load_balancer_type = "application"
  ip_address_type    = "ipv4"
  security_groups    = aws_security_group.alb[*].id
  subnets            = [aws_subnet.this["public-a"].id, aws_subnet.this["public-b"].id]
  tags               = { Project = "RuneAndReason", Environment = "production" }

  lifecycle {
    precondition {
      condition     = local.manage_groups && var.api_certificate != null && var.api_target_group != null
      error_message = "Configure security groups, api_certificate and api_target_group before enabling the ALB."
    }
  }
}

resource "aws_lb_listener" "http" {
  for_each          = local.api_balancers
  load_balancer_arn = aws_lb.api[each.key].arn
  port              = 80
  protocol          = "HTTP"
  default_action {
    type = "redirect"
    redirect {
      protocol    = "HTTPS"
      port        = "443"
      host        = var.api_certificate.domain_name
      path        = "/#{path}"
      query       = "#{query}"
      status_code = "HTTP_301"
    }
  }
}

resource "aws_lb_listener" "https" {
  for_each          = local.api_balancers
  load_balancer_arn = aws_lb.api[each.key].arn
  port              = 443
  protocol          = "HTTPS"
  ssl_policy        = "ELBSecurityPolicy-TLS13-1-2-Res-PQ-2025-09"
  certificate_arn   = aws_acm_certificate_validation.api[each.key].certificate_arn
  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.api[each.key].arn
  }
}

import {
  for_each = local.existing_balancers
  to       = aws_lb.api[each.key]
  id       = each.value.existing_arn
}

import {
  for_each = local.existing_balancers
  to       = aws_lb_listener.http[each.key]
  id       = each.value.http_arn
}

import {
  for_each = local.existing_balancers
  to       = aws_lb_listener.https[each.key]
  id       = each.value.https_arn
}
