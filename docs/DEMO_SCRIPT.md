# Demo Script (5–10 minutes)

1) **What is this?** A Notes app with login/register and per-user notes, built as microservices.
2) **Microservices**: Auth (JWT), Notes (CRUD), Postgres (persistent), Web (UI + API Gateway).
3) **Kubernetes**:
   - Show `k8s/` YAML: `Deployment`, `Service`, `StatefulSet`, `HPA`, `Secrets`.
   - Apply manifests and show pods rolling out.
   - Show `kubectl get pods,svc,hpa -n notes-app`.
4) **Run the app**:
   - Open the external URL for the `web` Service.
   - Register a user, log in, create/edit/delete notes.
   - Show browser devtools Network tab (requests to `/api/...`). 
5) **Logs/health**:
   - `kubectl logs deploy/auth -n notes-app`
   - `kubectl logs deploy/notes -n notes-app`
   - `kubectl port-forward svc/auth 4000 -n notes-app` then `GET /healthz`.
6) **Wrap**: mention benefits and challenges (see ARCHITECTURE.md).
