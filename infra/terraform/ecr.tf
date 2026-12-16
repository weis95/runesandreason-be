variable "manage_api_repository" {
  description = "Adopt the manually created API repository or create it in a fresh environment."
  type        = bool
  default     = false
}

resource "aws_ecr_repository" "api" {
  count                = var.manage_api_repository ? 1 : 0
  name                 = "${var.prefix}-api"
  image_tag_mutability = "IMMUTABLE"
  force_delete         = false

  image_scanning_configuration {
    scan_on_push = true
  }

  encryption_configuration {
    encryption_type = "AES256"
  }

  lifecycle {
    prevent_destroy = true
  }
}

import {
  for_each = var.existing != null && var.manage_api_repository ? local.manual : {}
  to       = aws_ecr_repository.api[0]
  id       = "${var.prefix}-api"
}

variable "manage_api_retention" {
  description = "Adopt or create the API repository's untagged image cleanup rule."
  type        = bool
  default     = false
}

resource "aws_ecr_lifecycle_policy" "api" {
  count      = var.manage_api_retention ? 1 : 0
  repository = one(aws_ecr_repository.api[*].name)
  policy = jsonencode({
    rules = [{
      rulePriority = 1
      description  = "Remove unused untagged images"
      selection = {
        tagStatus   = "untagged"
        countType   = "sinceImagePushed"
        countUnit   = "days"
        countNumber = 7
      }
      action = { type = "expire" }
    }]
  })

  lifecycle {
    precondition {
      condition     = var.manage_api_repository
      error_message = "Enable manage_api_repository before managing its cleanup rule."
    }
  }
}

import {
  for_each = var.existing != null && var.manage_api_retention ? local.manual : {}
  to       = aws_ecr_lifecycle_policy.api[0]
  id       = "${var.prefix}-api"
}
