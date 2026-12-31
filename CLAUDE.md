# Launchpad

Container platform on ECS Fargate. `app/` is a dependency-free Node service, `bootstrap/` is applied once per account, `terraform/` once per environment (`envs/*.tfvars`).

## Rules

- Applying `terraform/` costs money by the hour. State the cost from README.md and get the user's agreement before any apply or deploy run.
- Never run `terraform destroy` without naming the environment and getting confirmation.
- Never commit state files or credentials.
- Staging and prod approvals are the user's to give. Do not approve them.

## Commands

- Test: `npm test`
- Validate: `terraform -chdir=terraform init -backend=false && terraform -chdir=terraform validate`
- Deploy and destroy: follow DEPLOY.md
