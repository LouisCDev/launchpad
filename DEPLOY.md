# Deploying from another computer

**Applying this costs money** (see the table in the README). Set an AWS Budget first and destroy what you are not using.

## 1. Tools

Git, Node 22+, Terraform 1.10+, AWS CLI v2, GitHub CLI, and optionally Claude Code. Docker is not needed: GitHub builds the image. On Windows run the commands in Git Bash.

```sh
git clone https://github.com/LouisCDev/launchpad && cd launchpad
aws configure            # or aws sso login; needs rights to create IAM roles, VPCs, ECS and load balancers
gh auth login
aws sts get-caller-identity
```

With Claude Code, run `claude` in this folder and type `/deploy dev`. It follows the steps below and asks before anything that costs money. To deploy into your own account from a fork, use your fork's name in the commands.

## 2. Bootstrap (once per AWS account)

```sh
REPO=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
OWNER=${REPO%/*}; NAME=${REPO#*/}
SUBJECT="repo:$OWNER@$(gh api repos/$REPO --jq .owner.id)/$NAME@$(gh api repos/$REPO --jq .id)"
terraform -chdir=bootstrap init
terraform -chdir=bootstrap apply -var "github_repository_subject=$SUBJECT"
```

Add `-var create_oidc_provider=true` if the account has no GitHub OIDC provider. The bootstrap state file stays on the computer that ran it (`bootstrap/terraform.tfstate`): keep a copy.

```sh
out() { terraform -chdir=bootstrap output -raw "$1"; }
gh variable set AWS_ROLE_ARN --body "$(out deploy_role_arn)"
gh variable set AWS_REGION --body us-east-2
gh variable set STATE_BUCKET --body "$(out state_bucket)"
gh variable set REPOSITORY_URL --body "$(out repository_url)"
gh variable set BOUNDARY_ARN --body "$(out boundary_arn)"
```

## 3. Approvals (once per repository)

```sh
ME=$(gh api user --jq .id)
gh api -X PUT "repos/$REPO/environments/dev" >/dev/null
for e in staging prod; do
  echo "{\"reviewers\":[{\"type\":\"User\",\"id\":$ME}]}" | gh api -X PUT "repos/$REPO/environments/$e" --input - >/dev/null
done
```

## 4. Deploy

```sh
gh workflow run deploy.yml -f up_to=dev      # or staging, prod
gh run watch
```

The run summary shows each URL. Approve staging and prod on the run page. Allow about ten minutes for a first deployment.

The pipeline's IAM policy has not yet been exercised. If Terraform reports `AccessDenied`, add the named action to `bootstrap/main.tf`, apply the bootstrap again and re-run.

## 5. Destroy

In a new shell, run the `REPO`, `SUBJECT` and `out` lines from step 2 first. Then, for each environment you deployed (`dev`, `staging`, `prod`):

```sh
ENV=dev
terraform -chdir=terraform init -reconfigure \
  -backend-config="bucket=$(out state_bucket)" -backend-config="key=launchpad/$ENV.tfstate" -backend-config="region=us-east-2"
terraform -chdir=terraform destroy -var-file="envs/$ENV.tfvars" \
  -var "image=$(out repository_url)@sha256:$(printf '0%.0s' $(seq 64))" -var "boundary_arn=$(out boundary_arn)"
```

Then, if you are finished with the project entirely (this deletes the images and all state):

```sh
terraform -chdir=bootstrap destroy -var "github_repository_subject=$SUBJECT"
```

Confirm nothing billable is left:

```sh
aws elbv2 describe-load-balancers --region us-east-2 --query "LoadBalancers[].LoadBalancerName"
aws ecs list-clusters --region us-east-2
```
