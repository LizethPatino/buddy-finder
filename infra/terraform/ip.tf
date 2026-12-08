# fixed public ip for the ingress load balancer, the duckdns domain points here
resource "google_compute_global_address" "ip" {
  name       = "buddy-finder-ip"
  depends_on = [google_project_service.apis]
}
