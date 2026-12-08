# Input values, project_id is set in terraform.tfvars (not committed)

variable "project_id" {
  description = "GCP project ID"
  type        = string
}

variable "region" {
  description = "GCP region, London is closest to our users"
  type        = string
  default     = "europe-west2"
}

variable "github_repo" {
  description = "Only this repo can deploy from github actions"
  type        = string
  default     = "LizethPatino/buddy-finder"
}
