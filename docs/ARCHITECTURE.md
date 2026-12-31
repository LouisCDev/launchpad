# Architecture

```mermaid
sequenceDiagram
  participant Dev
  participant GH as GitHub Actions
  participant ECR
  participant ECS
  Dev->>GH: Run Deploy (up to prod)
  GH->>ECR: Push image tagged with the commit
  GH->>ECS: terraform apply (dev, image by digest)
  ECS-->>GH: /version matches the commit
  Dev->>GH: Approve staging
  GH->>ECS: terraform apply (staging, same digest)
  Dev->>GH: Approve prod
  GH->>ECS: terraform apply (prod, same digest)
  ECS->>ECS: Unhealthy or 5xx: roll back
```

## Decisions

| Decision | Reason | Cost of the choice |
| --- | --- | --- |
| Fargate over EC2 | No servers to patch or size | Higher unit price |
| ARM64 | Lower Fargate price than x86 | Images must be built for ARM |
| Public subnets, no NAT gateway | A NAT gateway would cost more than the tasks | Tasks have public addresses, closed by security group |
| Promote by digest | Prod runs exactly what staging ran | Configuration must come from the environment, not the image |
| One state file per environment | A mistake in dev cannot touch prod state | The same init command takes a different key each time |
| Separate bootstrap stack | State, images and the pipeline role must exist before any environment | One manual apply per account |

## Release safety

The load balancer sends traffic only to tasks that pass `/ready`. New tasks start before old ones stop. On shutdown the app reports not ready, waits, then closes. The deployment circuit breaker covers tasks that never become healthy, and the 5xx alarm covers releases that start but fail requests.

## What is verified

| Check | How |
| --- | --- |
| Application behaviour | Unit tests |
| Image starts read-only, as a non-root user, and exits cleanly on SIGTERM | CI container job |
| Terraform is valid | CI |
| Bootstrap and all three environments plan cleanly | `terraform plan` run against an AWS account |
| Deploy, rollback, scaling, IAM sufficiency | **Not verified: nothing has been applied** |
