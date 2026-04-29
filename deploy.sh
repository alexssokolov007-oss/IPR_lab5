#!/bin/bash
set -e

echo "=== Lab 5: Kubernetes Deploy ==="

# 1. Build images
echo "[1/4] Building Docker images..."
docker build -t k8s-backend:1.0 ./backend
docker build -t k8s-frontend:1.0 ./frontend

# 2. Apply manifests
echo "[2/4] Applying Kubernetes manifests..."
kubectl apply -f k8s-manifests/namespace.yaml
kubectl apply -f k8s-manifests/configmap.yaml
kubectl apply -f k8s-manifests/secret.yaml
kubectl apply -f k8s-manifests/backend-deployment.yaml
kubectl apply -f k8s-manifests/backend-service.yaml
kubectl apply -f k8s-manifests/frontend-deployment.yaml
kubectl apply -f k8s-manifests/frontend-service.yaml

# 3. Wait for pods
echo "[3/4] Waiting for pods to be ready..."
kubectl rollout status deployment/backend-deployment -n lab5
kubectl rollout status deployment/frontend-deployment -n lab5

# 4. Status
echo "[4/4] Deployment status:"
kubectl get pods,svc -n lab5

echo ""
echo "=== Done! ==="
echo "Frontend: http://localhost:30080"
echo ""
echo "Useful commands:"
echo "  kubectl get pods -n lab5"
echo "  kubectl logs deploy/frontend-deployment -n lab5"
echo "  kubectl logs deploy/backend-deployment -n lab5"
echo "  kubectl scale deployment frontend-deployment --replicas=3 -n lab5"
echo "  kubectl rollout undo deployment/frontend-deployment -n lab5"
