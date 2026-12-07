# GKE autopilot cluster, google manages the nodes and we pay per pod
resource "google_container_cluster" "gke" {
  name     = "buddy-finder-gke"
  location = var.region

  enable_autopilot = true

  network    = google_compute_network.vpc.id
  subnetwork = google_compute_subnetwork.subnet.id

  # use the secondary ranges from network.tf for pods and services
  ip_allocation_policy {
    cluster_secondary_range_name  = "pods"
    services_secondary_range_name = "services"
  }

  # so terraform destroy works at tear down
  deletion_protection = false

  depends_on = [google_project_service.apis]
}
