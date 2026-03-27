# ISIMA Pixel War 2026

A collaborative real-time pixel canvas — Cloud-Native DevOps project.

## Architecture

```
Browser → nginx (frontend:80) → proxy /api/* → backend:3001 → Redis:6379
                                                     ↓
                                            Prometheus (metrics)
                                                     ↓
                                              Grafana (dashboards)
```

All components run in the `pixelwar` Kubernetes namespace, isolated by NetworkPolicies provisioned via Terraform.

---

## Prerequisites

| Tool | Version |
|------|---------|
| Docker Desktop | with Kubernetes enabled |
| kubectl | v1.29+ |
| Terraform | v1.14+ |
| Ansible | v2.14+ |
| Node.js | v18+ (local dev only) |

---

## Deploy from zero

### 1. Clone the repository

```bash
git clone https://github.com/<your-org>/pixelwar.git
cd pixelwar
```

### 2. Build Docker images

```bash
docker build -t pixelwar-backend:latest ./app/backend
docker build -t pixelwar-frontend:latest ./app/frontend
```

### 3. Provision namespace and NetworkPolicies with Terraform

```bash
cd terraform
terraform init
terraform apply
cd ..
```

This creates the `pixelwar` namespace and applies:
- `default-deny-ingress` — blocks all ingress by default
- `allow-internal` — allows traffic within the namespace

### 4. Deploy with Ansible (or kubectl directly)

**Option A — Ansible (recommended)**
```bash
cd ansible
ansible-playbook -i inventory.ini playbook.yml
```

**Option B — kubectl directly**
```bash
kubectl apply -f k8s/grafana-secret.yaml
kubectl apply -f k8s/redis.yaml
kubectl apply -f k8s/backend.yaml
kubectl apply -f k8s/frontend.yaml
kubectl apply -f k8s/monitoring.yaml
```

### 5. Verify all pods are running

```bash
kubectl get pods -n pixelwar
```

Expected output:
```
NAME                          READY   STATUS    RESTARTS   AGE
backend-xxx                   1/1     Running   0          1m
backend-yyy                   1/1     Running   0          1m
frontend-xxx                  1/1     Running   0          1m
frontend-yyy                  1/1     Running   0          1m
grafana-xxx                   1/1     Running   0          1m
prometheus-xxx                1/1     Running   0          1m
redis-xxx                     1/1     Running   0          1m
```

---

## Access the application

| Service | URL |
|---------|-----|
| Pixel War canvas | http://localhost:30080 |
| Prometheus | http://localhost:30090 |
| Grafana | http://localhost:30030 (admin / pixelwar2026) |

---

## CI/CD Pipeline (GitHub Actions)

On every push to `main`, the pipeline:
1. Builds and pushes Docker images to GitHub Container Registry (ghcr.io)
2. Runs `terraform apply` to ensure infrastructure is up to date
3. Applies all Kubernetes manifests
4. Updates image tags to the new SHA
5. Waits for rollout to complete

**Required GitHub secret:**
- `KUBECONFIG` — base64-encoded kubeconfig: `cat ~/.kube/config | base64`

---

## Architecture decisions

**Why Redis?** The grid is a flat array of 2500 hex color strings. Redis stores and retrieves it as a single JSON blob — simple, fast, and sufficient for this scale. `appendonly yes` ensures durability across restarts backed by a PersistentVolumeClaim.

**Why nginx proxy?** Vite bakes `VITE_*` env vars at build time, making them unavailable at runtime in containers. Rather than rebuilding the image per environment, nginx proxies `/api/*` to the backend service internally — the browser only ever talks to one origin, which also eliminates CORS issues.

**Why Terraform for NetworkPolicies?** Network isolation is infrastructure, not application config. Keeping it in Terraform means it is provisioned before any pod is deployed and is tracked in state, preventing accidental drift.

**Resilience:** Backend and frontend run with 2 replicas each. Redis uses a PVC so the grid survives pod deletion. Kubernetes restarts any crashed container automatically.

---

## Observability

Prometheus scrapes the backend `/metrics` endpoint every 15s. Available metrics:
- `pixelwar_pixels_placed_total` — counter of all pixel placements
- Standard Node.js process metrics (CPU, memory, event loop lag)

To set up Grafana: add Prometheus as a data source (`http://prometheus:9090`) and import or build a dashboard using the `pixelwar_pixels_placed_total` metric.