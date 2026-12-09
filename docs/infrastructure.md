# Infrastructure

How Buddy Finder runs on Google Cloud: what is built, how a commit reaches the live
site, how it scales, and how to take it all down.

**Live:** https://buddy-finder.duckdns.org

## What is running

| Thing | Value |
| --- | --- |
| GCP project | `buddy-finder-qmul-2026` |
| Region | `europe-west2` (London) |
| Cluster | `buddy-finder-gke`, GKE Autopilot |
| Image registry | `europe-west2-docker.pkg.dev/buddy-finder-qmul-2026/buddy-finder` |
| Static IP | `34.111.177.93`, named `buddy-finder-ip` |
| Domain | `buddy-finder.duckdns.org`, a free DuckDNS name pointing at that IP |
| Certificate | Google-managed, renews itself |
| Helm release | `buddy-finder` in the `default` namespace |

One HTTPS load balancer is the only way in. Requests to `/api/*` go to the Flask
pods, everything else goes to the nginx pods serving the React build.

## Terraform

Everything in Google Cloud is created by Terraform, so the whole setup can be
rebuilt from scratch. The files are flat, with no modules, because the project is
small and flat files are easier to read.

```text
infra/terraform/
  versions.tf providers.tf variables.tf
  backend.tf     state lives in the GCS bucket buddy-finder-qmul-2026-tfstate
  apis.tf        turns on the Google APIs we need
  network.tf     vpc, subnet 10.0.0.0/20, pod and service ranges
  registry.tf    artifact registry for the two images
  gke.tf         the Autopilot cluster
  ip.tf          the global static IP
  ci.tf          the deploy account and workload identity federation
  outputs.tf     values the other steps need
```

State is kept in a Google Cloud Storage bucket rather than on one laptop, so any
team member can run Terraform against the same infrastructure.

To run it you need a `terraform.tfvars` containing `project_id = "buddy-finder-qmul-2026"`.
That file is git-ignored and must never be committed.

```bash
cd infra/terraform
terraform init
terraform plan        # always read the plan before applying
terraform apply
```

## Kubernetes, with Helm

The cluster is **GKE Autopilot**: Google manages the nodes and bills for what the
pods request, so there are no machines to patch or size. Because of that, the CPU
and memory requests in `values.yaml` are the actual cost lever, and they are kept
small on purpose.

```text
infra/helm/buddy-finder/
  Chart.yaml
  values.yaml                 image tags, replica and autoscaling settings, resources, domain
  templates/backend.yaml      Flask Deployment + Service, probes on /api/health
  templates/frontend.yaml     nginx Deployment + Service
  templates/hpa.yaml          autoscaler for the backend
  templates/ingress.yaml      ManagedCertificate + FrontendConfig + Ingress
```

Resource requests: backend 250m CPU and 256Mi memory, frontend 100m and 128Mi.

Both Deployments have health checks. The readiness probe keeps traffic away from a
pod until it answers `/api/health`, which is what makes a rolling deploy invisible
to users. The liveness probe restarts a pod that has stopped answering.

The liveness probe allows 5 seconds per check and six failures in a row. The
defaults, one second and three failures, turned out to be too strict: during the
load test the pods were busy enough that health checks took over a second, and
Kubernetes restarted pods that were slow rather than broken, exactly when the load
was highest.

Render the chart without touching the cluster:

```bash
helm template buddy-finder infra/helm/buddy-finder
```

## HTTPS

Three objects in `templates/ingress.yaml` do the work:

- **ManagedCertificate** asks Google for a free certificate for the domain. Google
  validates it, serves it and renews it. Nothing expires by hand.
- **FrontendConfig** turns on the redirect, so plain `http://` answers `301` and
  sends the browser to `https://`.
- **Ingress** ties the static IP, the certificate and the two Services together, and
  routes `/api` to the backend and `/` to the frontend.

Check it:

```bash
kubectl describe managedcertificate buddy-finder-cert   # Status should be Active
curl -I http://buddy-finder.duckdns.org                 # expect 301 to https
```

A new certificate can take up to 15 minutes to go from `Provisioning` to `Active`.
The domain has to already point at the static IP before Google will issue it.

## Autoscaling

The backend scales on CPU. The frontend stays at one pod, because serving static
files is cheap.

| Setting | Value |
| --- | --- |
| Minimum pods | 2 |
| Maximum pods | 6 |
| Target | 60% of the CPU request |
| Scale-down wait | 10 seconds |

Two pods is the floor rather than one, so there is always more than one pod to load
balance across and a single pod failing cannot take the API down.

Scale-down normally waits 5 minutes. It is set to 10 seconds here so the scale back
down is short enough to show in the demo. For a real service that would be too
twitchy: a short dip in traffic would throw away pods that are about to be needed
again. Even at 10 seconds the pods take about a minute to go, because the CPU
readings the autoscaler reads lag behind the real load by roughly that long.

The Deployment deliberately has **no `replicas` field**. If it did, Helm and the
autoscaler would each keep resetting the count the other had set.

Two autoscalers are involved. The Horizontal Pod Autoscaler adds pods; if the
cluster has no room for them, Autopilot's node autoscaler adds a node. That is why
a new pod can sit in `Pending` for a minute or two before it runs.

### Load test

`infra/loadtest/locustfile.py` drives the autoscaler. It mostly calls `/api/load`,
an endpoint that does some pointless maths to burn CPU, because none of the real
endpoints are heavy enough to move the CPU figure. It also calls `/api/health` and
prints which pods answered, which shows the load balancing.

`/api/load` exists only for this demo. A public endpoint that burns CPU on request
is an easy way to attack a real service, so it would either be removed or put behind
staff authentication before anyone relied on this deployment.

```bash
pip install -r infra/loadtest/requirements.txt
locust -f infra/loadtest/locustfile.py --host https://buddy-finder.duckdns.org
```

Open http://localhost:8089 and start 18 users at a spawn rate of 2. That is enough
to push CPU to about 150%, well over the target, without overloading the pods:
gunicorn runs only 2 workers per pod, so a much heavier test simply queues requests
until the load balancer gives up and returns 502s. In two other terminals:

```bash
kubectl get hpa -w
kubectl get pods -w
```

The CPU figure climbs past 60%, the replica count rises towards 6, and about a
minute after the load stops it settles back to 2.

## CI/CD

`.github/workflows/ci-cd.yml` has three jobs.

| Job | When | What it does |
| --- | --- | --- |
| `backend-test` | every push and pull request | Postgres 17 service container, Python 3.13, `pytest` |
| `frontend-test` | every push and pull request | Node 24, `npm ci`, `npm test`, `npm run build` |
| `deploy` | only a push to `main`, after both test jobs pass | builds, pushes and deploys |

The deploy job builds both images tagged with the commit SHA, pushes them to
Artifact Registry, writes the `backend-secrets` Kubernetes secret from GitHub
Secrets, then runs `helm upgrade --install`. Tagging by commit SHA means every
deploy is traceable to one commit, and a rollback is just the previous tag.

### No keys in the repo

GitHub authenticates to Google Cloud with **Workload Identity Federation**, not a
service account key file. GitHub presents a short-lived token, Google trusts it,
and only this repository on `refs/heads/main` is allowed to use it. There is no
long-lived credential to leak or rotate.

The deploy service account has only `artifactregistry.writer` and
`container.developer`.

### Secrets

| Secret | Used for |
| --- | --- |
| `DATABASE_URL` | the app's database role |
| `ANALYTICS_DATABASE_URL` | the read-only role behind the staff stats |
| `JWT_SECRET_KEY` | signing login tokens |
| `NATIVE_WEBHOOK_SECRET` | checking the Native ticket webhook is genuine |

They are GitHub repository secrets. The workflow turns them into a Kubernetes
secret at deploy time, so no value is ever written into git or into an image.
`.env`, `*.tfvars` and `*.tfstate` are all git-ignored.

## Cost

On the education billing account with roughly $40 of credit and a $30 budget alert.

| Item | Rough cost |
| --- | --- |
| HTTPS load balancer | about $0.60 a day |
| Pods, at the requests above | about $0.50 a day |
| Autopilot cluster management | free, the free tier covers one cluster |
| Artifact Registry, static IP | pennies |

About **$1.10 a day** at rest. Only ever run one cluster: a second one is not
covered by the free tier.

## Common commands

```bash
# connect to the cluster on a new machine
gcloud auth login
gcloud config set project buddy-finder-qmul-2026
gcloud container clusters get-credentials buddy-finder-gke --region europe-west2

# what is running
kubectl get pods
kubectl get deploy -o wide        # shows the image tag, so you can see what is live
kubectl get hpa
helm list

# logs from every backend pod
kubectl logs -l app=backend --tail=50

# which pod answered
curl -s https://buddy-finder.duckdns.org/api/health

# roll back the last deploy
helm history buddy-finder
helm rollback buddy-finder <revision>
```

## Teardown

Order matters: remove the workloads before the infrastructure under them, or
Terraform will fail to delete a network that the load balancer is still using.

```bash
helm uninstall buddy-finder
kubectl get ingress          # wait until it is gone
cd infra/terraform
terraform destroy
```

Then point the DuckDNS domain away from the IP, or delete it.

Do not open the DuckDNS dashboard while screen sharing: it shows the account token.
