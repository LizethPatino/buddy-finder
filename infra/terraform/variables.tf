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
