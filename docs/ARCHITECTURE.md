# Architecture & Design

## Overview
This system is a small, clean microservice architecture for a **Notes** application:

- **Auth Service** (Node/Express): registration, login, and `GET /me` using JWT.
- **Notes Service** (Node/Express): user‑scoped notes CRUD.
- **Postgres** (DB): single instance as a separate microservice, persistent storage via PVC.
- **Web (Nginx + SPA)**: serves the React UI and proxies `/api/auth/*` → Auth, `/api/notes/*` → Notes.

## Architecture Principles & Patterns
- **API Gateway**: Nginx collapses multiple internal APIs into one external host, simplifies CORS and client logic.
- **Externalized Config**: Secrets and env in Kubernetes (12‑Factor).
- **Immutable Infrastructure**: Docker images built once and deployed; k8s controls rollout.
- **Horizontal Scalability**: `Deployment` per microservice with `HPA` to scale on CPU.
- **Persistent Storage**: Database via `StatefulSet` + `PVC`. DB is not horizontally scaled (by requirement).
- **Health Probes**: `/healthz` endpoints for liveness/readiness.

## Component Responsibilities
- **Auth Service**
  - Owns users table; hashes passwords with BCrypt.
  - Issues JWTs signed with `JWT_SECRET`.
  - Validates tokens for `/me` endpoint.
- **Notes Service**
  - Owns notes table; restricts access to authenticated users (via JWT verification using same `JWT_SECRET`).
  - CRUD operations for notes.
- **Web**
  - Serves SPA files and reverse proxies `/api/*` to internal services by path prefix.
- **Postgres**
  - Durable storage. Tables are created on service start if missing.

## Mapping: Components → Deployables
- `services/auth` → Docker image → K8s `Deployment` + `Service` (ClusterIP) + `HPA`
- `services/notes` → Docker image → K8s `Deployment` + `Service` (ClusterIP) + `HPA`
- `postgres` → K8s `StatefulSet` + `Service` (ClusterIP) + PVC
- `web` (Nginx + built SPA) → Docker image → K8s `Deployment` + `Service` (`LoadBalancer` or `NodePort`)

## Benefits
- Clear separation of concerns (Auth vs Notes).
- Independent scaling of compute‑heavy services.
- Simple client integration via single host (`web`) and `/api/*` proxy.
- Easy local + cluster dev flow.

## Challenges & Mitigations
- **Single shared DB** (Auth + Notes): acceptable here; in larger systems, prefer database‑per‑service or evented integration.
- **Token management**: use JWT expiration/refresh in production (demo uses single short-lived token). Add revocation via allow/deny lists if needed.
- **Secrets management**: K8s `Secret` objects here; production may use external vault (HashiCorp Vault, cloud KMS).
- **Network policies**: not included; add `NetworkPolicy` to isolate traffic.
- **Observability**: no tracing/metrics; add OpenTelemetry and a collector for production.

## Security Considerations
- BCrypt password hashing, JWTs, Helmet security headers.
- Principle of least privilege: services only get what they need (DB creds, JWT secret).
- Avoids leaking stack traces in production; returns generic error messages.
- Rate limiting, request size limits, and WAF could be added at Nginx/Ingress in real deployments.
