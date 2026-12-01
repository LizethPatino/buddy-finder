# Google provider setup, login comes from gcloud application-default

provider "google" {
  project = var.project_id
  region  = var.region
}
