# Guía de despliegue

Cómo ejecutar Sistema Lácteos en local, con Docker Compose y en servicios gratuitos.
Para Kubernetes consulta [`KUBERNETES.md`](./KUBERNETES.md).

> **Estado:** este documento describe **cómo desplegar**. El proyecto **no está
> desplegado** en ningún proveedor de nube desde este repositorio. No hay URL
> pública asociada.

## Arquitectura

| Componente | Tecnología | Puerto por defecto |
| --- | --- | --- |
| Frontend | React 19 + Vite (SPA) | 5173 (dev) / 80 (Nginx) |
| Backend | NestJS 12 + TypeORM | 3000 |
| Base de datos | PostgreSQL 17 | 5432 |
| Documentación API | Swagger UI | `http://<backend>/api/docs` |

El frontend llama a `/api/*`. En desarrollo lo resuelve el proxy de Vite; en
Docker lo resuelve Nginx. En un despliegue separado debes configurar
`VITE_API_URL` con la URL pública del backend.

## Variables de entorno

El backend lee `.env` con `getOrThrow`: si falta una clave obligatoria, **no
arranca**.

### Obligatorias

| Variable | Ejemplo | Descripción |
| --- | --- | --- |
| `DB_HOST` | `localhost` | Host de PostgreSQL. |
| `DB_PORT` | `5432` | Puerto de PostgreSQL. |
| `DB_USERNAME` | `postgres` | Usuario de la base. |
| `DB_PASSWORD` | `***` | Contraseña de la base. |
| `DB_DATABASE` | `sistema_lacteos` | Nombre de la base. |
| `JWT_SECRET` | `***` | Secreto para firmar los JWT. Largo y aleatorio. |

### Opcionales

| Variable | Default | Descripción |
| --- | --- | --- |
| `PORT` | `3000` | Puerto HTTP del backend. |
| `PASSWORD_RESET_URL` | — | URL base del enlace de recuperación (ej. `https://app.example.com/restablecer-password`). |
| `PASSWORD_RESET_TTL_MINUTES` | `15` | Vigencia del token de recuperación. |
| `SMTP_HOST` | — | Servidor SMTP. Vacío en desarrollo usa Ethereal. |
| `SMTP_PORT` | `587` | Puerto SMTP. |
| `SMTP_SECURE` | `false` | `true` para TLS directo (puerto 465). |
| `SMTP_USER` / `SMTP_PASS` | — | Credenciales SMTP. |
| `SMTP_FROM` | — | Remitente de los correos. |

El frontend solo usa `VITE_API_URL` (opcional): si no se define, usa `/api`.

## 1. Ejecución local

Requisitos: Node 20.19+/22.12+, PostgreSQL 17.

```bash
# 1. Base de datos
createdb sistema_lacteos
psql -d sistema_lacteos -f docker/postgres/init.sql

# 2. Backend
cd backend
cp .env.example .env      # completa DB_* y JWT_SECRET
npm ci
npm run start:dev         # http://localhost:3000
```

```bash
# 3. Frontend (otra terminal)
cd frontend
npm ci
npm run dev               # http://localhost:5173
```

Comprobaciones:

- `GET http://localhost:3000/api/health/db` → conexión correcta.
- `http://localhost:3000/api/docs` → Swagger.
- `http://localhost:5173/login` → formulario con CAPTCHA.

> El esquema se gestiona fuera del repositorio (`synchronize: false`, sin
> migraciones). `docker/postgres/init.sql` es el esquema actual exportado de la
> base; úsalo para inicializar una base nueva.

## 2. Docker Compose

Requisitos: Docker Engine + Docker Compose v2.

```bash
# .env en la raíz: solo DB_PASSWORD (y opcionalmente DB_USERNAME/DB_DATABASE)
# backend/.env: DB_*, JWT_SECRET y SMTP_* reales
docker compose up --build -d
```

Servicios:

- `postgres` — PostgreSQL 17, volumen `lacteos_data`, healthcheck `pg_isready`.
- `backend` — imagen multi-stage, usuario no root, espera a Postgres sano.
- `frontend` — Nginx sirve el SPA y hace proxy de `/api/` a `backend:3000`.

Acceso:

- Aplicación: `http://localhost`
- Swagger: `http://localhost/api/docs`
- PostgreSQL (inspección): `localhost:5433`

El esquema se carga automáticamente **solo la primera vez**, cuando el volumen
está vacío. Para reiniciar desde cero:

```bash
docker compose down -v   # elimina también los datos
docker compose up --build -d
```

Ver logs y estado:

```bash
docker compose ps
docker compose logs -f backend
```

> No se pudo verificar el arranque real de los contenedores en este equipo
> porque el daemon de Docker no estaba disponible. `docker compose config` sí
> valida la definición.

## 3. Opciones gratuitas (guía, no ejecutada)

Una combinación habitual sin costo inicial:

| Pieza | Servicio gratuito | Notas |
| --- | --- | --- |
| PostgreSQL | Neon / Supabase | Requiere SSL en producción; revisa el pooler. |
| Backend | Render / Railway / Fly.io | Plan gratuito con suspensión por inactividad. |
| Frontend | Vercel / Netlify | Build `npm run build`, salida `dist/`. |

### 3.1 Base de datos

1. Crea un proyecto PostgreSQL gratuito.
2. Copia host, puerto, usuario, contraseña y nombre de la base.
3. Ejecuta el esquema: `psql "<cadena-de-conexion>" -f docker/postgres/init.sql`
   (o pega el contenido en el editor SQL del proveedor).

### 3.2 Backend

1. Conecta el repositorio y selecciona la carpeta `backend` como raíz.
2. Build: `npm ci && npm run build`. Start: `npm run start:prod`.
3. Define las variables `DB_*`, `JWT_SECRET`, `PASSWORD_RESET_URL` y, si
   quieres correo real, `SMTP_*`.
4. En muchos planes gratuitos el backend duerme: la primera petición puede
   tardar. Los CAPTCHA en memoria se pierden al reiniciar el proceso.

### 3.3 Frontend

1. Conecta el repositorio con raíz `frontend`.
2. Build: `npm ci && npm run build`; carpeta publicada: `dist`.
3. Define `VITE_API_URL=https://<backend>/api` **antes** del build (Vite lo
   incrusta en tiempo de compilación).
4. Configura el rewrite de SPA: toda ruta desconocida debe servir `index.html`
   (Vercel/Netlify lo hacen con `vercel.json` / `_redirects`).

> El backend no habilita CORS. Si sirves el frontend en otro dominio, expón el
> backend a través del mismo dominio (proxy/rewrite del hosting del frontend) o
> añade CORS explícito en `src/main.ts` antes de separar dominios.

## 4. Checklist antes de publicar

- [ ] `JWT_SECRET` distinto del de desarrollo y suficientemente largo.
- [ ] Contraseña de base de datos robusta; nunca en el repositorio.
- [ ] `.env` y `.env.*` fuera de Git (ya están en `.gitignore`).
- [ ] Esquema aplicado en la base de producción.
- [ ] `PASSWORD_RESET_URL` apunta al dominio real del frontend.
- [ ] SMTP configurado si se usará recuperación por correo.
- [ ] HTTPS en frontend y backend.
- [ ] Backend con una sola instancia (CAPTCHA en memoria) o almacén compartido.
- [ ] `GET /api/health/db` responde correctamente.
- [ ] Swagger accesible en `/api/docs` (o deshabilitado en producción si se
      prefiere no exponerlo).

## 5. Verificación funcional mínima

1. Registrar un cliente en `/registro` (CAPTCHA + fortaleza de contraseña).
2. Iniciar sesión y comprobar el registro `INGRESO` en `log_acceso`.
3. Crear un pedido desde el panel administrativo y confirmarlo.
4. Emitir la factura y verla en el portal del cliente.
5. Exportar un reporte en CSV y PDF.
6. Cambiar la contraseña desde «Mi perfil» y volver a iniciar sesión.
7. Cerrar sesión y comprobar el registro `SALIDA`.
