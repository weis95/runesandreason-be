# Frankfurt network

The configuration covers the VPC, six subnets, internet gateway, three
custom route tables, their associations, the public route and the S3 gateway
endpoint. It leaves the main table alone. The application services
are outside this stage.

## Adopt the manual setup

Finish the S3 endpoint first. Use Terraform 1.7 or later in this directory.
Keep the provider lock file in Git. Choose an encrypted remote state backend
with locking before sharing management across machines. The default state
is local. Keep it private and backed up.

1. Copy `terraform.tfvars.example` to `terraform.tfvars` and replace all IDs
   with the actual Frankfurt resources, including the three custom tables.
2. Check the account with `aws sts get-caller-identity`.
3. Run `terraform init`, then `terraform plan -input=false -out=adopt.tfplan`.
4. On first adoption expect 19 imports and zero additions, changes or
   removals. Stop if anything differs. Check names, routes, associations,
   DNS settings and IDs before proceeding.
5. When ready to let Terraform manage the network, run
   `terraform apply adopt.tfplan`. Verify a clean second plan.
   Record subsequent manual changes here before applying again.

## Recreate elsewhere

Use separate state and a clean target environment. Set `existing = null`
in the new inputs and choose a distinct prefix. Review the plan before
creating resources. Never use null to adopt an existing network.

Run `terraform fmt -check`, `terraform validate` and `terraform test` to
check the configuration using a mock provider.

## Security groups

When adopting existing infrastructure, omit `security_groups` until all
three groups exist. On the load balancer group replace the default outbound
rule with TCP 3001 to the API group. Enter the three group IDs and the API
group's inbound and outbound rule IDs as shown in the example. Keep them
in the inputs. Expect five more imports, or 24 total if adopting
everything together. Review all rules before applying. Removing these IDs
after adoption would plan deletion. Fresh networks include all three groups.

## RDS subnet group

Set `adopt_db_subnet_group = true` to import the existing Frankfurt group
by name. Keep this enabled after import. Expect one additional import
(25 total with networking and security groups). New networks create the
group automatically. Only the two database subnets belong in this group.

## PostgreSQL

Set `manage_postgres = true` together with the security groups and subnet
group above to import `rune-prod-postgres` (26 total imports when starting
with empty state). Keep these settings enabled. Stop if the plan shows
creation, changes or replacement of the existing instance. The same flag
in a fresh VPC creates a billable production database. It defaults to off.

Frankfurt launched on PostgreSQL 18.3. Terraform tracks major version 18
to allow automatic minor upgrades. RDS manages the master secret. Use
separate roles for migrations and the API.

## API image repository

Set `manage_api_repository = true` to import `rune-prod-api` alongside the
existing network (27 imports with all prior resources and empty state).
Keep the flag enabled after adoption. A fresh environment creates the
repository when enabled. Review the plan before applying.

Terraform enables repository scan on push in the Frankfurt basic scanning
registry. Registry-wide scanning rules are
outside this module.

Set `manage_api_retention = true` alongside `manage_api_repository` to
import the lifecycle policy (28 imports with all prior resources). Only
untagged images older than seven days since push expire. Tagged releases
remain available for rollback.

## ECS cluster

Set `manage_ecs_cluster = true` to import the cluster and capacity provider
associations (30 imports with all prior resources and empty state). The ECS
console associates both Fargate providers. Use regular Fargate for the API.
This flag creates no tasks or services. For console-created clusters, check
CloudFormation ownership before adopting. Avoid managing the same resource
from both tools.

## Task execution roles

Enable `manage_execution_roles` to adopt both roles (32 imports with all prior
resources). Leave `enable_execution_permissions` off during import. For a new environment it creates
two inline policies and requires the managed repository, both roles, existing
log groups and AWS-managed encryption keys for the secrets. For rune-prod use
log groups `/ecs/rune-prod-api` and `/ecs/rune-prod-migration`. Create the
following secrets outside Terraform in Frankfurt.

- `rune-prod/api` contains JSON keys STRIPE_SECRET_KEY, STRIPE_PRICE_ID,
  STRIPE_WEBHOOK_SECRET and RESEND_API_KEY. Map each JSON key separately in ECS.
- `rune-prod/database/api` and `rune-prod/database/migration` each contain
  a raw connection URL for the corresponding PostgreSQL role. Inject each as
  DATABASE_URL only in the matching task.

Never use the master secret in a task definition. For the existing production setup, enable execution permissions to
import both existing policies by role and policy name (36 total imports including both log groups).

## CloudWatch Logs

Set `manage_execution_logs = true` to import the two Standard groups named
above (34 imports including all prior resources) or create them in a fresh
environment. Review the 14-day retention before applying. With this flag
off the execution policies look up existing groups by name.

## Initial ECS task definitions

After the execution permissions are enabled, use
`terraform output -json bootstrap_tasks | jq '.api'` and the same command
with `.migration` for the two console inputs. These use production domains
and secret references. Register each once. GitHub manages subsequent task
revisions. Keep desired count zero until the first release replaces the
placeholder image. Before importing, verify the S3
gateway endpoint is associated with the private API route table. The live
association was on the public table during setup. Resolve drift before apply.
A route association does not grant S3 data access.

## Optional outbound access

Keep all four account-wide S3 Block Public Access settings enabled. Manage
these separately from this project to avoid changing other applications.

NAT is disabled by default. For manual adoption set both enable_api_nat and
existing_api_nat with the existing network IDs after creating the address,
zonal gateway in public-a and API default route. Enabling NAT without import
IDs creates billable resources. Both API subnets share one gateway and lose
internet access if its zone fails. Cross-zone charges may apply. Keep the
database route table isolated.

## API certificate

Set `api_certificate` with the public zone ID, API domain, existing ACM ARN
and full validation record name to import both console resources. Keep the
leading underscore. Review the plan before applying. The validation waiter
tracks issuance. In a fresh environment omit the two existing identifiers
to request a new certificate and publish the validation record. Preserve the
CNAME for renewal. The load balancer alias is a separate record.

## API target group

Set `api_target_group.existing_arn` to the full target group ARN for import.
Use `api_target_group = {}` only in a fresh environment. ECS registers the
task IPs dynamically. Leave the group empty until the service starts.

## API load balancer

Configure the security groups, API certificate and target group first. For
adoption, set all three ARNs in `api_load_balancer`. An empty object creates
a new billable ALB. Before applying an adoption plan or publishing the DNS
alias, verify that port 80 redirects to HTTPS with the path and query intact
and port 443 forwards to the API target group. Correct any redirect loop
in the console and check the plan again. This option leaves the DNS alias
unmanaged.

## API DNS alias

Set `api_dns_alias = "import"` to adopt the existing Route 53 A alias after
configuring the API certificate and load balancer. Use `"create"` only for
a new record. The zone and hostname come from the API certificate settings.
Check the plan for an unchanged alias target and preserve the validation CNAME.

## Public-IP Fargate service

Leave `enable_api_nat` false. Set `api_service` with the registered API
task definition ARN, and set `adopt = true` for an existing service named
`rune-prod-api`. New services start at zero tasks. GitHub manages subsequent
task revisions and desired count. Both the API and one-off migrations use
the public subnets and only the API security group. Keep inbound TCP 3001
restricted to the ALB group. RDS stays in isolated subnets.

For a future private deployment, provision and verify outbound access first,
then switch the service subnets to api-a and api-b and disable public IP
assignment together. The release script inherits the service network.
