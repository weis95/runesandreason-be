variable "enable_api_nat" {
  description = "Create or adopt one billable public NAT gateway for the private API subnets."
  type        = bool
  default     = false
}

variable "existing_api_nat" {
  description = "IDs for adopting a manually created gateway, its public address and API default route."
  type        = object({ allocation_id = string, gateway_id = string })
  default     = null
}

locals {
  api_nat_import = var.enable_api_nat && var.existing_api_nat != null ? { main = var.existing_api_nat } : {}
}

resource "aws_eip" "api_nat" {
  count  = var.enable_api_nat ? 1 : 0
  domain = "vpc"
}

resource "aws_nat_gateway" "api" {
  count             = var.enable_api_nat ? 1 : 0
  allocation_id     = aws_eip.api_nat[0].id
  subnet_id         = aws_subnet.this["public-a"].id
  connectivity_type = "public"
  depends_on        = [aws_internet_gateway.main]
  tags              = { Name = "${var.prefix}-nat-a" }
}

resource "aws_route" "api_internet" {
  count                  = var.enable_api_nat ? 1 : 0
  route_table_id         = aws_route_table.tier["api"].id
  destination_cidr_block = "0.0.0.0/0"
  nat_gateway_id         = aws_nat_gateway.api[0].id
}

import {
  for_each = local.api_nat_import
  to       = aws_eip.api_nat[0]
  id       = each.value.allocation_id
}
import {
  for_each = local.api_nat_import
  to       = aws_nat_gateway.api[0]
  id       = each.value.gateway_id
}
import {
  for_each = local.api_nat_import
  to       = aws_route.api_internet[0]
  id       = "${var.existing.tables.api}_0.0.0.0/0"
}
