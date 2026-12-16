variable "adopt_db_subnet_group" {
  description = "Import the manually configured RDS subnet group in an existing VPC."
  type        = bool
  default     = false
}

resource "aws_db_subnet_group" "postgres" {
  count       = var.existing == null || var.adopt_db_subnet_group ? 1 : 0
  name        = "${var.prefix}-db-subnet-group"
  description = "Rune production PostgreSQL subnets"
  subnet_ids  = [aws_subnet.this["db-a"].id, aws_subnet.this["db-b"].id]
}

import {
  for_each = var.existing != null && var.adopt_db_subnet_group ? local.manual : {}
  to       = aws_db_subnet_group.postgres[0]
  id       = "${var.prefix}-db-subnet-group"
}

variable "manage_postgres" {
  description = "Import the existing RDS instance or provision one in a fresh VPC."
  type        = bool
  default     = false
}

resource "aws_db_instance" "postgres" {
  count = var.manage_postgres ? 1 : 0

  identifier                  = "${var.prefix}-postgres"
  engine                      = "postgres"
  engine_version              = "18"
  instance_class              = "db.t4g.micro"
  db_name                     = "rune"
  username                    = "postgres"
  manage_master_user_password = true
  port                        = 5432
  db_subnet_group_name        = one(aws_db_subnet_group.postgres[*].name)
  vpc_security_group_ids      = aws_security_group.db[*].id
  publicly_accessible         = false
  multi_az                    = false

  storage_type                          = "gp3"
  allocated_storage                     = 20
  max_allocated_storage                 = 50
  storage_encrypted                     = true
  auto_minor_version_upgrade            = true
  backup_retention_period               = 7
  copy_tags_to_snapshot                 = true
  deletion_protection                   = true
  performance_insights_enabled          = true
  performance_insights_retention_period = 7
  database_insights_mode                = "standard"

  tags = { Project = "RuneAndReason", Environment = "production" }

  lifecycle {
    prevent_destroy = true
    precondition {
      condition     = var.existing == null || (var.adopt_db_subnet_group && local.manage_groups)
      error_message = "Adopt the database subnet group and security groups before importing PostgreSQL."
    }
  }
}

import {
  for_each = var.existing != null && var.manage_postgres ? local.manual : {}
  to       = aws_db_instance.postgres[0]
  id       = "${var.prefix}-postgres"
}
