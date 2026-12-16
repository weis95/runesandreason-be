variable "api_certificate" {
  description = "Optional API TLS setup. Supply both existing identifiers when adopting console resources."
  type = object({
    domain_name    = string
    zone_id        = string
    existing_arn   = optional(string)
    existing_cname = optional(string)
  })
  default = null
}

locals {
  api_tls = var.api_certificate == null ? {} : { api = var.api_certificate }
}

resource "aws_acm_certificate" "api" {
  for_each          = local.api_tls
  domain_name       = each.value.domain_name
  validation_method = "DNS"
  key_algorithm     = "RSA_2048"
  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_route53_record" "api_validation" {
  for_each = local.api_tls
  zone_id  = each.value.zone_id
  name     = one(aws_acm_certificate.api[each.key].domain_validation_options).resource_record_name
  type     = "CNAME"
  ttl      = 300
  records  = [one(aws_acm_certificate.api[each.key].domain_validation_options).resource_record_value]
}

resource "aws_acm_certificate_validation" "api" {
  for_each                = local.api_tls
  certificate_arn         = aws_acm_certificate.api[each.key].arn
  validation_record_fqdns = [aws_route53_record.api_validation[each.key].fqdn]
}

import {
  for_each = { for k, v in local.api_tls : k => v if v.existing_arn != null }
  to       = aws_acm_certificate.api[each.key]
  id       = each.value.existing_arn
}

import {
  for_each = { for k, v in local.api_tls : k => v if v.existing_cname != null }
  to       = aws_route53_record.api_validation[each.key]
  id       = "${each.value.zone_id}_${trimsuffix(each.value.existing_cname, ".")}_CNAME"
}
