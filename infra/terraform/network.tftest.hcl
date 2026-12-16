mock_provider "aws" {}

run "new_network" {
  command = plan
  variables { existing = null }
  assert {
    condition     = length(aws_subnet.this) == 6 && length(aws_route_table_association.this) == 6 && length(aws_route_table.tier) == 3 && aws_subnet.this["db-b"].cidr_block == "10.0.22.0/24"
    error_message = "Expected six associated subnets across three tiers."
  }
  assert {
    condition     = aws_vpc_endpoint.s3.vpc_endpoint_type == "Gateway" && aws_vpc_endpoint.s3.service_name == "com.amazonaws.eu-central-1.s3"
    error_message = "Expected an S3 gateway endpoint in Frankfurt."
  }
  assert {
    condition     = length(aws_security_group.alb[0].ingress) == 2 && aws_vpc_security_group_ingress_rule.from_alb[0].from_port == 3001 && one(aws_security_group.db[0].ingress).from_port == 5432
    error_message = "Expected only the load balancer, API and PostgreSQL listeners."
  }
  assert {
    condition     = one(aws_security_group.alb[0].egress).from_port == 3001 && one(aws_security_group.alb[0].egress).to_port == 3001 && one(aws_security_group.alb[0].egress).protocol == "tcp"
    error_message = "The load balancer must only forward to TCP port 3001."
  }
}

run "database_subnets" {
  command = apply
  variables { existing = null }
  assert {
    condition     = aws_db_subnet_group.postgres[0].subnet_ids == toset([aws_subnet.this["db-a"].id, aws_subnet.this["db-b"].id])
    error_message = "RDS must use exactly the two database subnets."
  }
}

run "private_postgres" {
  command = plan
  variables {
    existing        = null
    manage_postgres = true
  }
  assert {
    condition     = !aws_db_instance.postgres[0].publicly_accessible && aws_db_instance.postgres[0].storage_encrypted && aws_db_instance.postgres[0].deletion_protection && aws_db_instance.postgres[0].manage_master_user_password && aws_db_instance.postgres[0].instance_class == "db.t4g.micro" && aws_db_instance.postgres[0].db_subnet_group_name == aws_db_subnet_group.postgres[0].name
    error_message = "PostgreSQL must stay private, encrypted, deletion protected and use managed credentials and the database network."
  }
}

run "api_repository" {
  command = plan
  variables {
    existing              = null
    manage_api_repository = true
  }
  assert {
    condition     = aws_ecr_repository.api[0].name == "rune-prod-api" && aws_ecr_repository.api[0].image_tag_mutability == "IMMUTABLE" && one(aws_ecr_repository.api[0].encryption_configuration).encryption_type == "AES256" && one(aws_ecr_repository.api[0].image_scanning_configuration).scan_on_push && !aws_ecr_repository.api[0].force_delete
    error_message = "The API repository must preserve release tags and encrypt images."
  }
}

run "api_retention" {
  command = plan
  variables {
    existing              = null
    manage_api_repository = true
    manage_api_retention  = true
  }
  assert {
    condition     = one(jsondecode(aws_ecr_lifecycle_policy.api[0].policy).rules).selection == { tagStatus = "untagged", countType = "sinceImagePushed", countUnit = "days", countNumber = 7 }
    error_message = "Only untagged images pushed more than seven days ago should expire."
  }
}

run "fargate_cluster" {
  command = plan
  variables {
    existing           = null
    manage_ecs_cluster = true
  }
  assert {
    condition = (
      aws_ecs_cluster_capacity_providers.api[0].cluster_name == "rune-prod" &&
      aws_ecs_cluster_capacity_providers.api[0].capacity_providers == toset(["FARGATE", "FARGATE_SPOT"]) &&
      length(aws_ecs_cluster_capacity_providers.api[0].default_capacity_provider_strategy) == 0 &&
      one(aws_ecs_cluster.api[0].setting).value == "disabled"
    )
    error_message = "Use Fargate capacity without a default Spot strategy or Container Insights."
  }
}

run "separate_execution_roles" {
  command = plan
  variables {
    existing                     = null
    manage_execution_roles       = true
    manage_api_repository        = true
    enable_execution_permissions = true
  }
  assert {
    condition = (
      local.execution_secret_arns["migration"] == [data.aws_secretsmanager_secret.execution["database/migration"].arn] &&
      local.execution_secret_arns["api"] == [data.aws_secretsmanager_secret.execution["api"].arn, data.aws_secretsmanager_secret.execution["database/api"].arn]
    )
    error_message = "Execution roles must read only their own secrets."
  }
}

run "execution_logs" {
  command = plan
  variables {
    existing                     = null
    manage_execution_logs        = true
    manage_execution_roles       = true
    manage_api_repository        = true
    enable_execution_permissions = true
  }
  assert {
    condition = (
      aws_cloudwatch_log_group.execution["api"].name == "/ecs/rune-prod-api" &&
      aws_cloudwatch_log_group.execution["migration"].name == "/ecs/rune-prod-migration" &&
      alltrue([for group in aws_cloudwatch_log_group.execution : group.retention_in_days == 14 && group.log_group_class == "STANDARD"])
    )
    error_message = "Use separate Standard log groups with two weeks of retention."
  }
}

run "private_s3_route" {
  command = apply
  variables { existing = null }
  assert {
    condition     = aws_vpc_endpoint.s3.route_table_ids == toset([aws_route_table.tier["api"].id])
    error_message = "Route the S3 gateway through the private API table only."
  }
}

run "optional_api_nat" {
  command = apply
  variables {
    existing       = null
    enable_api_nat = true
  }
  assert {
    condition = (
      aws_nat_gateway.api[0].subnet_id == aws_subnet.this["public-a"].id &&
      aws_route.api_internet[0].route_table_id == aws_route_table.tier["api"].id &&
      aws_route.api_internet[0].nat_gateway_id == aws_nat_gateway.api[0].id &&
      aws_route.api_internet[0].destination_cidr_block == "0.0.0.0/0"
    )
    error_message = "Use one public NAT for private API egress only."
  }
}

run "api_tls" {
  command = plan
  variables {
    existing        = null
    api_certificate = { domain_name = "api.example.com", zone_id = "Z123456789" }
  }
  assert {
    condition = (
      aws_acm_certificate.api["api"].domain_name == "api.example.com" &&
      aws_acm_certificate.api["api"].validation_method == "DNS" &&
      aws_route53_record.api_validation["api"].type == "CNAME"
    )
    error_message = "Use DNS validation for the API certificate."
  }
}

run "fargate_targets" {
  command = plan
  variables {
    existing         = null
    api_target_group = {}
  }
  assert {
    condition = (
      aws_lb_target_group.api["api"].target_type == "ip" &&
      aws_lb_target_group.api["api"].port == 3001 &&
      one(aws_lb_target_group.api["api"].health_check).path == "/health" &&
      one(aws_lb_target_group.api["api"].health_check).matcher == "200"
    )
    error_message = "Fargate requires IP targets and a working API health check."
  }
}

run "api_listeners" {
  command = plan
  variables {
    existing          = null
    api_certificate   = { domain_name = "api.example.com", zone_id = "Z123456789" }
    api_target_group  = {}
    api_load_balancer = {}
  }
  assert {
    condition = (
      aws_lb_listener.http["api"].port == 80 &&
      aws_lb_listener.http["api"].default_action[0].type == "redirect" &&
      aws_lb_listener.http["api"].default_action[0].redirect[0].port == "443" &&
      aws_lb_listener.http["api"].default_action[0].redirect[0].path == "/#{path}" &&
      aws_lb_listener.http["api"].default_action[0].redirect[0].query == "#{query}" &&
      aws_lb_listener.https["api"].port == 443 &&
      aws_lb_listener.https["api"].default_action[0].type == "forward"
    )
    error_message = "Preserve the HTTP request path and query when redirecting to HTTPS. Forward HTTPS to the API."
  }
}

run "api_dns_and_service" {
  command = apply
  variables {
    existing           = null
    api_certificate    = { domain_name = "api.example.com", zone_id = "Z123456789" }
    api_target_group   = {}
    api_load_balancer  = {}
    api_dns_alias      = "create"
    manage_ecs_cluster = true
    api_service        = { task_definition = "arn:aws:ecs:eu-central-1:123456789012:task-definition/rune-prod-api:1" }
  }
  override_resource {
    target = aws_acm_certificate.api["api"]
    values = {
      arn = "arn:aws:acm:eu-central-1:123456789012:certificate/00000000-0000-0000-0000-000000000000"
      domain_validation_options = [{
        domain_name           = "api.example.com"
        resource_record_name  = "_token.api.example.com."
        resource_record_type  = "CNAME"
        resource_record_value = "_token.acm-validations.aws."
      }]
    }
  }
  override_resource {
    target = aws_lb_target_group.api["api"]
    values = { arn = "arn:aws:elasticloadbalancing:eu-central-1:123456789012:targetgroup/test/1234567890123456" }
  }
  override_resource {
    target = aws_lb.api["api"]
    values = { arn = "arn:aws:elasticloadbalancing:eu-central-1:123456789012:loadbalancer/app/test/1234567890123456", dns_name = "test.elb.amazonaws.com", zone_id = "Z12345678" }
  }
  assert {
    condition = (
      aws_route53_record.api[0].name == "api.example.com" &&
      aws_route53_record.api[0].zone_id == "Z123456789" &&
      aws_route53_record.api[0].type == "A" &&
      one(aws_route53_record.api[0].alias).name == "dualstack.test.elb.amazonaws.com" &&
      one(aws_route53_record.api[0].alias).zone_id == "Z12345678" &&
      one(aws_route53_record.api[0].alias).evaluate_target_health
    )
    error_message = "The API hostname must alias the ALB in its canonical zone with health evaluation enabled."
  }
  assert {
    condition = (
      aws_ecs_service.api[0].desired_count == 0 &&
      aws_ecs_service.api[0].network_configuration[0].assign_public_ip &&
      aws_ecs_service.api[0].network_configuration[0].subnets == toset([aws_subnet.this["public-a"].id, aws_subnet.this["public-b"].id]) &&
      aws_ecs_service.api[0].network_configuration[0].security_groups == toset([aws_security_group.api[0].id]) &&
      one(aws_ecs_service.api[0].load_balancer).container_port == 3001 &&
      length(aws_nat_gateway.api) == 0
    )
    error_message = "Bootstrap with zero tasks, public IP networking, the API group only and no NAT."
  }
}
