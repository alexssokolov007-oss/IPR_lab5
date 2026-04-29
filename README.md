# Лабораторная работа 5: Основы Kubernetes

## Архитектура

```
[User] --> NodePort:30080 --> [frontend-service:3000] --> [frontend pods x2]
                                                                  |
                                              DNS: backend-service:5000
                                                                  |
                                              [backend-service:5000] --> [backend pods x2]
```

## Структура проекта

```
.
├── backend/            Go HTTP сервер (порт 5000)
│   ├── main.go
│   ├── go.mod
│   └── Dockerfile
├── frontend/           Node.js Express сервер (порт 3000)
│   ├── server.js
│   ├── package.json
│   └── Dockerfile
└── k8s-manifests/      Kubernetes манифесты
    ├── namespace.yaml          Namespace: lab5
    ├── configmap.yaml          Конфигурация приложения
    ├── secret.yaml             Секреты (base64)
    ├── backend-deployment.yaml Деплоймент бэкенда (2 реплики)
    ├── backend-service.yaml    ClusterIP сервис бэкенда
    ├── frontend-deployment.yaml Деплоймент фронтенда (2 реплики)
    ├── frontend-service.yaml   NodePort:30080 сервис фронтенда
    ├── ingress.yaml            Ingress (nginx)
    └── hpa.yaml                HPA (min:2, max:10, cpu:50%)
```

## Запуск

### Предварительные требования
- Docker Desktop с включённым Kubernetes
- `kubectl` (входит в Docker Desktop)

### Быстрый старт

```bash
# 1. Собрать образы
docker build -t k8s-backend:1.0 ./backend
docker build -t k8s-frontend:1.0 ./frontend

# 2. Задеплоить всё
kubectl apply -f k8s-manifests/

# 3. Дождаться готовности
kubectl rollout status deployment/backend-deployment -n lab5
kubectl rollout status deployment/frontend-deployment -n lab5

# 4. Открыть в браузере
# http://localhost:30080
```

Или использовать скрипт `deploy.sh`.

## API эндпоинты

### Backend (порт 5000)
| Метод | Путь | Описание |
|-------|------|----------|
| GET | / | Список доступных эндпоинтов |
| GET | /api/info | Имя пода, время, аптайм |
| GET | /health | Health check |

### Frontend (порт 3000)
| Метод | Путь | Описание |
|-------|------|----------|
| GET | / | Главная страница с инфо о бэкенде |
| GET | /api/data | Проксирует /api/info бэкенда |
| GET | /health | Health check |

## Полезные команды kubectl

```bash
# Статус
kubectl get pods,svc -n lab5
kubectl get all -n lab5

# Логи
kubectl logs deploy/frontend-deployment -n lab5
kubectl logs deploy/backend-deployment -n lab5 -f

# Масштабирование
kubectl scale deployment frontend-deployment --replicas=3 -n lab5

# Обновление образа
kubectl set image deployment/backend-deployment backend=k8s-backend:2.0 -n lab5

# Откат
kubectl rollout undo deployment/backend-deployment -n lab5

# Зайти в под
kubectl exec -it deploy/backend-deployment -n lab5 -- sh

# Port-forward (альтернатива NodePort)
kubectl port-forward svc/frontend-service 8080:3000 -n lab5

# HPA статус
kubectl get hpa -n lab5

# Удалить всё
kubectl delete namespace lab5
```

## Концепции Kubernetes в проекте

### ConfigMap (`configmap.yaml`)
Хранит незащищённую конфигурацию (порты, окружение, версию). Монтируется в поды через `configMapKeyRef`.

### Secret (`secret.yaml`)
Хранит чувствительные данные в base64. Значения монтируются через `secretKeyRef`. **Никогда не хранить реальные секреты в git!**

### Deployment
- **replicas: 2** — две копии пода для отказоустойчивости
- **livenessProbe** — перезапускает под если он завис
- **readinessProbe** — не пускает трафик пока под не готов
- **resources.requests/limits** — гарантирует и ограничивает ресурсы

### Service
- **ClusterIP** (backend) — доступен только внутри кластера по DNS `backend-service`
- **NodePort** (frontend) — доступен снаружи на порту 30080

### DNS-обнаружение сервисов
Frontend находит backend по имени `backend-service:5000` — Kubernetes DNS автоматически резолвит имя сервиса в его ClusterIP.

### HPA (Horizontal Pod Autoscaler)
Автоматически масштабирует деплойменты от 2 до 10 реплик при нагрузке CPU > 50%.

## Ответы на контрольные вопросы

1. **Что такое Pod?** — минимальная единица деплоймента. Один или несколько контейнеров с общим сетевым namespace (один IP). Эфемерен — при рестарте создаётся новый.

2. **Deployment vs StatefulSet?** — Deployment для stateless приложений (поды взаимозаменяемы). StatefulSet для stateful (БД): стабильные имена podов, упорядоченный запуск, персистентное хранилище на каждый под.

3. **Как Service обеспечивает стабильный доступ?** — Service имеет стабильный ClusterIP и DNS-имя. kube-proxy направляет трафик на живые поды через label selector, даже когда поды пересоздаются.

4. **Типы Service:** ClusterIP (внутри кластера), NodePort (внешний порт на каждой ноде), LoadBalancer (внешний балансировщик облака).

5. **Namespace** — логическая изоляция ресурсов внутри кластера. Позволяет разделить окружения (dev/prod) или команды.

6. **Как работает Ingress?** — Ingress controller (nginx) получает входящий HTTP трафик и по правилам (host/path) направляет его в нужные Service.

7. **livenessProbe vs readinessProbe?** — liveness перезапускает контейнер если он завис. readiness убирает под из балансировщика если он не готов принимать трафик (например, ещё загружается).

8. **Zero-downtime updates** — Rolling update: Kubernetes поднимает новые поды перед удалением старых. `maxSurge` и `maxUnavailable` контролируют скорость.

9. **HPA** — Horizontal Pod Autoscaler автоматически меняет количество реплик на основе метрик CPU/Memory (или кастомных). Опрашивает Metrics Server.

10. **ConfigMap и Secret** — ConfigMap для незащищённых настроек, Secret для паролей/ключей. Монтируются как переменные окружения или файлы в volumes.
