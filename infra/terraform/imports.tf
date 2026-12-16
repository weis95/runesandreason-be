variable "existing" {
  description = "Enter the IDs of the completed manual network. Explicit null creates a new network."
  type = object({
    vpc    = string
    igw    = string
    s3     = string
    tables = object({ public = string, api = string, db = string })
    subnets = object({
      public-a = string, public-b = string
      api-a    = string, api-b = string
      db-a     = string, db-b = string
    })
  })
}
locals {
  manual = var.existing == null ? {} : { main = var.existing }
}

import {
  for_each = local.manual
  to       = aws_vpc.main
  id       = each.value.vpc
}
import {
  for_each = local.manual
  to       = aws_internet_gateway.main
  id       = each.value.igw
}
import {
  for_each = local.manual
  to       = aws_vpc_endpoint.s3
  id       = each.value.s3
}
import {
  for_each = local.manual
  to       = aws_route.internet
  id       = "${each.value.tables.public}_0.0.0.0/0"
}
import {
  for_each = var.existing == null ? {} : var.existing.tables
  to       = aws_route_table.tier[each.key]
  id       = each.value
}
import {
  for_each = var.existing == null ? {} : var.existing.subnets
  to       = aws_subnet.this[each.key]
  id       = each.value
}
import {
  for_each = var.existing == null ? {} : var.existing.subnets
  to       = aws_route_table_association.this[each.key]
  id       = "${each.value}/${var.existing.tables[local.subnets[each.key].tier]}"
}
