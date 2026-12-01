# Remote state in a GCS bucket
# The bucket is created once with gcloud, since it must exist before terraform init

terraform {
  backend "gcs" {
    bucket = "buddy-finder-qmul-2026-tfstate"
    prefix = "infra"
  }
}
