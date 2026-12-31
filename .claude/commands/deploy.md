---
description: Deploy Launchpad up to dev, staging or prod
argument-hint: dev|staging|prod
---
Deploy up to `$ARGUMENTS` (default dev) by following DEPLOY.md.

1. Check the tools and that `aws sts get-caller-identity` and `gh auth status` succeed. Tell me the account and repository.
2. State the hourly and monthly cost of every environment this run will create, and wait for me to agree.
3. Run the bootstrap only if `gh variable list` does not show STATE_BUCKET. Create the GitHub environments if missing.
4. Start the workflow and watch it. Leave approvals to me.
5. On failure, read the logs, fix the cause and say what you changed.
6. Report each URL, confirm `/version` matches the commit, and remind me how to destroy.
