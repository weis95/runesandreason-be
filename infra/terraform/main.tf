variable "region" {
  default = "eu-central-1"
}

variable "prefix" {
  default = "rune-prod"
}

locals {
  subnets = {
    public-a = { tier = "public", zone = "a", number = 1 }
    public-b = { tier = "public", zone = "b", number = 2 }
    api-a    = { tier = "api", zone = "a", number = 11 }
    api-b    = { tier = "api", zone = "b", number = 12 }
    db-a     = { tier = "db", zone = "a", number = 21 }
    db-b     = { tier = "db", zone = "b", number = 22 }
  }
}

resource "aws_vpc" "main" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_support   = true
  enable_dns_hostnames = true
  tags                 = { Name = var.prefix }
}

resource "aws_subnet" "this" {
  for_each                = local.subnets
  vpc_id                  = aws_vpc.main.id
  cidr_block              = cidrsubnet(aws_vpc.main.cidr_block, 8, each.value.number)
  availability_zone       = "${var.region}${each.value.zone}"
  map_public_ip_on_launch = false
  tags                    = { Name = "${var.prefix}-${each.key}" }
}

resource "aws_internet_gateway" "main" {
  vpc_id = aws_vpc.main.id
  tags   = { Name = "${var.prefix}-igw" }
}

resource "aws_route_table" "tier" {
  for_each = toset(["public", "api", "db"])
  vpc_id   = aws_vpc.main.id
  tags     = { Name = "${var.prefix}-${each.key}-rt" }
}

resource "aws_route" "internet" {
  route_table_id         = aws_route_table.tier["public"].id
  destination_cidr_block = "0.0.0.0/0"
  gateway_id             = aws_internet_gateway.main.id
}

resource "aws_route_table_association" "this" {
  for_each       = local.subnets
  subnet_id      = aws_subnet.this[each.key].id
  route_table_id = aws_route_table.tier[each.value.tier].id
}

resource "aws_vpc_endpoint" "s3" {
  vpc_id            = aws_vpc.main.id
  service_name      = "com.amazonaws.${var.region}.s3"
  vpc_endpoint_type = "Gateway"
  route_table_ids   = [aws_route_table.tier["api"].id]
  tags              = { Name = "${var.prefix}-s3" }
}

output "vpc_id" {
  value = aws_vpc.main.id
}
output "subnet_ids" {
  value = { for key, subnet in aws_subnet.this : key => subnet.id }
}
