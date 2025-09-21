#!/usr/bin/env bash
set -euo pipefail
USER="${1:?Docker Hub username required}"

# Build
docker build -t "$USER/notes-auth:1.0.0" ./services/auth
docker build -t "$USER/notes-service:1.0.0" ./services/notes
docker build -t "$USER/notes-web:1.0.0" ./frontend

# Push
docker push "$USER/notes-auth:1.0.0"
docker push "$USER/notes-service:1.0.0"
docker push "$USER/notes-web:1.0.0"

echo "Remember to set images in k8s/kustomization.yaml to docker.io/$USER/*"
