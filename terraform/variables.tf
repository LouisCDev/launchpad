variable "name" {
  type    = string
  default = "launchpad"
}

variable "region" {
  type    = string
  default = "us-east-2"
}

variable "environment" {
  type = string
  validation {
    condition     = contains(["dev", "staging", "prod"], var.environment)
    error_message = "Use dev, staging or prod."
  }
}

variable "image" {
  description = "Image pinned by digest, so every environment runs the same bytes"
  type        = string
  validation {
    condition     = can(regex("@sha256:[0-9a-f]{64}$", var.image))
    error_message = "Pass the image as repository@sha256:digest."
  }
}

variable "boundary_arn" {
  type = string
}

variable "vpc_cidr" {
  type = string
}

variable "cpu" {
  type = number
}

variable "memory" {
  type = number
}

variable "min_tasks" {
  type = number
}

variable "max_tasks" {
  type = number
}

variable "log_retention_days" {
  type    = number
  default = 14
}

variable "certificate_arn" {
  description = "ACM certificate. Without one the load balancer serves plain HTTP."
  type        = string
  default     = ""
}
