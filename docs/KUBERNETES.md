# Despliegue en Kubernetes

Manifiestos básicos para ejecutar Sistema Lácteos en un clúster de Kubernetes:
PostgreSQL con persistencia, backend NestJS y frontend React servido por Nginx.

> **Estado de verificación:** los manifiestos se validaron con `kubectl`/`kustomize`
> únicamente de forma estática (`kubectl kustomize k8s`). **No se desplegaron ni
> probaron contra un clúster real desde este equipo**, porque no había un clúster
> disponible. Trátalos como una base funcional que debes validar en tu entorno.

## Arquitectura

```
Navegador
   │  http://<nodo>:30080
   ▼
Service frontend (NodePort 30080)
   ▼
Deployment frontend (Nginx, 2 réplicas)
   │  /api/*  ->  http://backend:3000
   ▼
Service backend (ClusterIP 3000)
   ▼
Deployment backend (NestJS)
   │  postgres:5432
   ▼
Service postgres (ClusterIP 5432)
   ▼
Deployment postgres + PVC postgres-data (5Gi)
```

## Archivos

| Archivo | Contenido |
| --- | --- |
| `namespace.yaml` | Namespace `sistema-lacteos`. |
| `configmap.yaml` | Variables no secretas (host/puerto/base de datos, `PORT`, recuperación). |
| `secret.example.yaml` | Plantilla del Secret. **No contiene valores reales.** |
| `postgres-pvc.yaml` | PVC de 5Gi para los datos de PostgreSQL. |
| `postgres-deployment.yaml` | PostgreSQL 17 con probes y volumen persistente. |
| `postgres-service.yaml` | Service `ClusterIP` en el puerto 5432. |
| `backend-deployment.yaml` | Backend NestJS, variables desde ConfigMap + Secret, probes HTTP. |
| `backend-service.yaml` | Service `ClusterIP` en el puerto 3000. |
| `frontend-deployment.yaml` | Nginx con el SPA, 2 réplicas, probes en `/healthz`. |
| `frontend-service.yaml` | Service `NodePort` 30080. |
| `kustomization.yaml` | Agrupa todos los recursos (`kubectl apply -k k8s`). |

## Requisitos

- Clúster con un StorageClass por defecto (minikube, kind, Docker Desktop, k3s…).
- `kubectl` apuntando a ese clúster.
- Docker para construir las imágenes y cargarlas en el clúster.

## 1. Construir las imágenes

```bash
docker build -t sistema-lacteos-backend:latest ./backend
docker build -t sistema-lacteos-frontend:latest ./frontend
```

Cárgalas en el clúster según tu herramienta:

```bash
# minikube
minikube image load sistema-lacteos-backend:latest
minikube image load sistema-lacteos-frontend:latest

# kind
kind load docker-image sistema-lacteos-backend:latest
kind load docker-image sistema-lacteos-frontend:latest

# Docker Desktop / k3s: las imágenes locales suelen estar disponibles directamente
```

Los manifiestos usan `imagePullPolicy: IfNotPresent`, así que toman las imágenes
locales. Si publicas en un registry, cambia `image:` en los Deployments.

## 2. Crear el Secret (obligatorio)

El Secret **no se versiona**. Créalo con valores reales:

```bash
kubectl create namespace sistema-lacteos

kubectl create secret generic lacteos-secrets -n sistema-lacteos \
  --from-literal=DB_PASSWORD='<clave-de-postgres>' \
  --from-literal=JWT_SECRET='<secreto-largo-y-aleatorio>' \
  --from-literal=SMTP_HOST='' \
  --from-literal=SMTP_PORT='587' \
  --from-literal=SMTP_SECURE='false' \
  --from-literal=SMTP_USER='' \
  --from-literal=SMTP_PASS='' \
  --from-literal=SMTP_FROM='Sistema Lacteos <no-reply@example.com>'
```

`DB_PASSWORD` y `JWT_SECRET` son obligatorios: sin ellos el backend no arranca.
Las claves SMTP son opcionales (el backend usa Ethereal si están vacías y
`NODE_ENV` no es `production`; con `NODE_ENV=production` y sin SMTP el envío de
correo falla).

## 3. Aplicar los manifiestos

```bash
kubectl apply -k k8s
kubectl get pods -n sistema-lacteos -w
```

Espera a que `postgres`, `backend` y `frontend` queden `Running` y `Ready`.

## 4. Inicializar el esquema de la base de datos

El esquema **no** lo crea TypeORM (`synchronize: false`, sin migraciones). El
esquema SQL del proyecto está en `docker/postgres/init.sql`. En Docker se carga
automáticamente en el primer arranque; en Kubernetes hay que aplicarlo a mano
una sola vez:

```bash
kubectl cp docker/postgres/init.sql sistema-lacteos/<pod-postgres>:/tmp/init.sql
kubectl exec -n sistema-lacteos <pod-postgres> -- \
  psql -U postgres -d sistema_lacteos -f /tmp/init.sql
```

Comprueba que existen las tablas:

```bash
kubectl exec -n sistema-lacteos <pod-postgres> -- \
  psql -U postgres -d sistema_lacteos -c '\dt'
```

## 5. Acceder a la aplicación

```bash
# Opción A: NodePort
kubectl get svc -n sistema-lacteos frontend
# abrir http://<IP-del-nodo>:30080

# Opción B: port-forward (útil en local)
kubectl port-forward -n sistema-lacteos svc/frontend 8080:80
# abrir http://localhost:8080
```

El frontend reenvía `/api/*` al Service `backend`; no necesitas exponer el
backend por separado. Swagger queda en `http://<host>/api/docs`.

## Notas y limitaciones

- **Un solo backend:** el backend tiene `replicas: 1`. Los CAPTCHA se guardan en
  memoria del proceso, así que con varias réplicas un CAPTCHA generado en una
  podría validarse en otra y fallar. Mantén una réplica o mueve el estado a un
  almacén compartido antes de escalar.
- **PostgreSQL de un solo nodo:** usa `strategy: Recreate` y un PVC `ReadWriteOnce`.
  No es una configuración de alta disponibilidad.
- **Secretos:** `secret.example.yaml` solo documenta las claves. No lo apliques
  con valores reales ni lo subas al repositorio con datos sensibles.
- **TLS/Ingress:** el `NodePort` es para pruebas. En producción usa un Ingress con
  certificado y `proxy-body-size`/timeouts acordes.
- **Persistencia:** borrar el PVC `postgres-data` elimina los datos.
