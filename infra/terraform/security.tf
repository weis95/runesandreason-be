variable "security_groups" {
  description = "For an existing VPC, supply the three group IDs and both API rule IDs after manual setup to adopt them."
  type        = object({ alb = string, api = string, db = string, api_in = string, api_out = string })
  default     = null
}

locals {
  manage_groups = var.existing == null || var.security_groups != null
  group_imports = var.security_groups == null ? {} : { main = var.security_groups }
}

resource "aws_security_group" "alb" {
  count       = local.manage_groups ? 1 : 0
  name        = "${var.prefix}-alb-sg"
  description = "Rune production alb"
  vpc_id      = aws_vpc.main.id
  ingress {
    protocol    = "tcp"
    from_port   = 80
    to_port     = 80
    cidr_blocks = ["0.0.0.0/0"]
  }
  ingress {
    protocol    = "tcp"
    from_port   = 443
    to_port     = 443
    cidr_blocks = ["0.0.0.0/0"]
  }
  egress {
    protocol        = "tcp"
    from_port       = 3001
    to_port         = 3001
    security_groups = [aws_security_group.api[0].id]
  }
}

import {
  for_each = local.group_imports
  to       = aws_security_group.alb[0]
  id       = each.value.alb
}

resource "aws_security_group" "api" {
  count       = local.manage_groups ? 1 : 0
  name        = "${var.prefix}-api-sg"
  description = "Rune production api"
  vpc_id      = aws_vpc.main.id
}

import {
  for_each = local.group_imports
  to       = aws_security_group.api[0]
  id       = each.value.api
}

resource "aws_security_group" "db" {
  count       = local.manage_groups ? 1 : 0
  name        = "${var.prefix}-db-sg"
  description = "Rune production db"
  vpc_id      = aws_vpc.main.id
  ingress {
    protocol        = "tcp"
    from_port       = 5432
    to_port         = 5432
    security_groups = [aws_security_group.api[0].id]
  }
  egress {
    protocol    = "-1"
    from_port   = 0
    to_port     = 0
    cidr_blocks = ["0.0.0.0/0"]
  }
}

import {
  for_each = local.group_imports
  to       = aws_security_group.db[0]
  id       = each.value.db
}

# Keep API rules separate so the load balancer can also reference the API group.
resource "aws_vpc_security_group_ingress_rule" "from_alb" {
  count                        = local.manage_groups ? 1 : 0
  security_group_id            = aws_security_group.api[0].id
  referenced_security_group_id = aws_security_group.alb[0].id
  ip_protocol                  = "tcp"
  from_port                    = 3001
  to_port                      = 3001
}

resource "aws_vpc_security_group_egress_rule" "api_default" {
  count             = local.manage_groups ? 1 : 0
  security_group_id = aws_security_group.api[0].id
  ip_protocol       = "-1"
  cidr_ipv4         = "0.0.0.0/0"
}

import {
  for_each = local.group_imports
  to       = aws_vpc_security_group_ingress_rule.from_alb[0]
  id       = each.value.api_in
}
import {
  for_each = local.group_imports
  to       = aws_vpc_security_group_egress_rule.api_default[0]
  id       = each.value.api_out
}
