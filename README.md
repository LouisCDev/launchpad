# Launchpad

A dev, staging and prod container platform on Amazon ECS Fargate, with one image promoted through all three and automatic rollback.

> **Status: designed and validated, not deployed.** The load balancer and public IPv4 addresses are billed by the hour, so no environment is kept running. The Terraform validates and produces a clean plan, and CI builds and runs the container. It has not been applied to AWS, so the deploy pipeline and its IAM policy have not been exercised.

## Architecture

```mermaid
flowchart LR
  U((Users)) --> ALB[Application Load Balancer]
  subgraph VPC[VPC, two availability zones]
    ALB --> T1[Fargate task]
    ALB --> T2[Fargate task]
  end
  GH[GitHub Actions] -- OIDC --> ECR[(ECR)]
  GH --> TF[Terraform] --> VPC
  ECR --> T1
  ECR --> T2
  T1 --> CW[CloudWatch logs and 5xx alarm]
  CW -- rollback --> T1
```

More detail and the reasoning are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Deployment steps are in [DEPLOY.md](DEPLOY.md).

## What it does

- Builds one ARM64 image, tagged with the commit, and deploys it by digest to dev, then staging, then prod.
- Pauses for approval before staging and prod (GitHub environment reviewers).
- Rolls a release back when tasks fail to start or the service returns server errors.
- Scales tasks on CPU, separately sized per environment.
- Keeps one Terraform state file per environment in S3 with locking.
- Gives the pipeline short-lived OIDC credentials, and caps every role it creates with a permissions boundary.
- Ends each release by checking that `/version` reports the deployed commit.

## Estimated cost

On-demand prices for us-east-2, checked December 2026, at 730 hours a month and very light traffic. Taxes, data transfer and log volume are extra.

| Environment | Tasks | Per month | Per hour |
| --- | --- | --- | --- |
| dev | 1 x 0.25 vCPU / 0.5 GB | about $35 | about $0.05 |
| staging | 2 x 0.25 vCPU / 0.5 GB | about $45 | about $0.06 |
| prod | 2 x 0.5 vCPU / 1 GB (up to 4) | about $60 | about $0.08 |
| All three | | about $140 | about $0.19 |

The load balancer is about $16 of each, and each public IPv4 address about $3.65. Destroy environments when you are done: see [DEPLOY.md](DEPLOY.md).

## Run locally

```sh
npm test
npm start                       # http://localhost:8080
docker build -t launchpad . && docker run --rm -p 8080:8080 launchpad
```

## Limits

- Plain HTTP unless you pass an ACM certificate (`certificate_arn`).
- Tasks have public addresses to avoid a NAT gateway. Their security group accepts traffic only from the load balancer.
- No database, WAF or multi-region failover.
