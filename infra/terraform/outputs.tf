# Values we need outside terraform

output "registry_url" {
  description = "Prefix for image names, used by docker push and helm"
  value       = "${var.region}-docker.pkg.dev/${var.project_id}/${google_artifact_registry_repository.images.repository_id}"
}

output "cluster_name" {
  value = google_container_cluster.gke.name
}

output "ip_address" {
  value = google_compute_global_address.ip.address
}
