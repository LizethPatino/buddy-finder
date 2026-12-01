# VPC and subnet for the GKE cluster

resource "google_compute_network" "vpc" {
  name                    = "buddy-finder-vpc"
  auto_create_subnetworks = false

  depends_on = [google_project_service.apis]
}

resource "google_compute_subnetwork" "subnet" {
  name          = "buddy-finder-subnet"
  network       = google_compute_network.vpc.id
  ip_cidr_range = "10.0.0.0/20"

  # separate ranges so pods and services get their own IPs
  secondary_ip_range {
    range_name    = "pods"
    ip_cidr_range = "10.4.0.0/16"
  }

  secondary_ip_range {
    range_name    = "services"
    ip_cidr_range = "10.8.0.0/20"
  }
}
