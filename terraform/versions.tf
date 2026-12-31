terraform {
  required_version = ">= 1.10"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 6.28" }
  }
  # One state file per environment: bucket, key and region are passed to `terraform init`
  backend "s3" {
    use_lockfile = true
  }
}

provider "aws" {
  region = var.region
  default_tags { tags = { Project = var.name, Environment = var.environment, ManagedBy = "terraform" } }
}
