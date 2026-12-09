"""Load test that drives the backend autoscaler.

Run it against the live site and watch the pod count grow:
    locust -f infra/loadtest/locustfile.py --host https://buddy-finder.duckdns.org
"""
from collections import Counter

from locust import HttpUser, between, events, task

# how many times each pod answered, printed at the end
pods = Counter()


class BuddyFinderUser(HttpUser):
    """A student hammering the API."""

    # a short pause looks more like real traffic than no pause at all
    wait_time = between(0.1, 0.5)

    @task(5)
    def load(self):
        """The heavy endpoint, this is what uses the CPU."""
        self.client.get("/api/load")

    @task(1)
    def health(self):
        """Cheap call, records which pod answered so we can show load balancing."""
        response = self.client.get("/api/health")
        if response.ok:
            pods[response.json().get("pod", "unknown")] += 1


@events.quitting.add_listener
def show_pods(environment, **kwargs):
    """Print the pods that served traffic, newest ones appear as it scales up."""
    print(f"\npods that answered /api/health ({len(pods)} total):")
    for pod, hits in pods.most_common():
        print(f"  {pod}  {hits}")
