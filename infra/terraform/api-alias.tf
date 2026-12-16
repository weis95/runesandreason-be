variable "api_dns_alias" {
  description = "Choose import for the existing API A record, create for a new record, or leave null to skip."
  type        = string
  default     = null
  validation {
    condition     = var.api_dns_alias == null ? true : contains(["import", "create"], var.api_dns_alias)
    error_message = "Use import, create or null for api_dns_alias."
  }
}

resource "aws_route53_record" "api" {
  count   = var.api_dns_alias == null ? 0 : 1
  zone_id = var.api_certificate.zone_id
  name    = var.api_certificate.domain_name
  type    = "A"
  alias {
    name                   = "dualstack.${aws_lb.api["api"].dns_name}"
    zone_id                = aws_lb.api["api"].zone_id
    evaluate_target_health = true
  }
  depends_on = [aws_lb_listener.https, aws_lb_listener.http]
  lifecycle {
    precondition {
      condition     = var.api_load_balancer != null && var.api_certificate != null
      error_message = "Configure api_load_balancer and api_certificate before enabling the API alias."
    }
  }
}

import {
  for_each = var.api_dns_alias == "import" ? local.api_tls : {}
  to       = aws_route53_record.api[0]
  id       = "${each.value.zone_id}_${trimsuffix(each.value.domain_name, ".")}_A"
}
