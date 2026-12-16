# GitHub publishes new revisions. Only render the initial console inputs here.
output "bootstrap_tasks" {
  description = "Frankfurt production task definitions with secret references for initial registration."
  value = { for role, paths in local.execution_policies : role => jsondecode(templatefile("${path.module}/${role}.json.tftpl", {
    prefix          = var.prefix
    region          = var.region
    execution_role  = aws_iam_role.execution[role].arn
    repository      = aws_ecr_repository.api[0].repository_url
    database_secret = data.aws_secretsmanager_secret.execution["database/${role}"].arn
    api_secret      = role == "api" ? data.aws_secretsmanager_secret.execution["api"].arn : ""
  })) }
}
