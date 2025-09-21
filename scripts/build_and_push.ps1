param(
  [Parameter(Mandatory=$true)][string]$DockerHubUser
)

$ErrorActionPreference = "Stop"

# Build images
Push-Location ..\services\auth
docker build -t $DockerHubUser/notes-auth:1.0.0 .
Pop-Location

Push-Location ..\services\notes
docker build -t $DockerHubUser/notes-service:1.0.0 .
Pop-Location

Push-Location ..\frontend
docker build -t $DockerHubUser/notes-web:1.0.0 .
Pop-Location

# Push images
docker push $DockerHubUser/notes-auth:1.0.0
docker push $DockerHubUser/notes-service:1.0.0
docker push $DockerHubUser/notes-web:1.0.0

Write-Host "Done. Update k8s/kustomization.yaml images newName to docker.io/$DockerHubUser/* (or run kubectl kustomize with --load-restrictor=LoadRestrictionsNone and edit inline)."
