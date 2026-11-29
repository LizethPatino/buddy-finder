# Docker registry for the frontend and backend images

resource "google_artifact_registry_repository" "images" {
  repository_id = "buddy-finder"
  location      = var.region
  format        = "DOCKER"

  depends_on = [google_project_service.apis]
}
