# Auditoría final — Sistema Lácteos

**Fecha:** 14 de diciembre de 2026
**Repositorio:** `C:\Users\Usuario\Documents\backend\sistema-lacteos`
**Remoto:** `https://github.com/Sarawix-art/sistema-lacteos.git` (rama `main`)
**Alcance:** verificación de las 8 etapas y los 20 requisitos solicitados, más las
correcciones obligatorias A–E, usando únicamente código real y pruebas ejecutadas.

---

## 1. Resumen ejecutivo

El sistema queda funcional de extremo a extremo en local: registro público de
clientes, autenticación con JWT, roles, CAPTCHA real, bloqueo por intentos,
recuperación y cambio de contraseña, pedidos y facturas propias, perfil propio,
logs de acceso en PostgreSQL, reportes con exportación CSV/PDF, Swagger completo,
Docker y Kubernetes definidos y documentación de despliegue.

**Resultado global:** 15 requisitos verificados en ejecución, 4 entregados con
verificación estática (Docker, Kubernetes y guía de despliegue) y 1 opcional no
implementado. **No se desplegó nada en la nube y no se hizo `git push`.**

| Estado | Significado |
| --- | --- |
| ✅ Verificado | Probado con pruebas automatizadas o en navegador real. |
| 🟡 Definido, sin runtime | Archivos y configuración validados, pero no ejecutados por falta de Docker daemon / clúster. |
| ⚪ Opcional | No implementado por decisión de alcance. |

---

## 2. Entorno de verificación

| Elemento | Versión / detalle |
| --- | --- |
| Sistema operativo | Windows |
| Node.js | 24.19.0 |
| PostgreSQL | 17.10 (base `sistema_lacteos` en local) |
| Backend | NestJS 12, TypeORM, ESM |
| Frontend | React 19, Vite 8 |
| Navegador de pruebas | Chrome vía DevTools, viewports 360×740, 390×844 y 768×1024 |
| Docker CLI | 29.10.1 — **daemon no disponible** |
| kubectl | v1.36.1 (cliente) — **sin clúster** |

---

## 3. Cumplimiento por requisito

| # | Requisito | Estado | Evidencia |
| --- | --- | --- | --- |
| 1 | Etapa 1: registro y seguridad | ✅ | `auth-security.e2e-spec.ts` (6 pruebas), `password-reset.e2e-spec.ts` (8), `password.service.spec.ts` (6), `captcha.service.spec.ts` (3). |
| 2 | Etapa 2: pedidos y facturas | ✅ | `client-portal.e2e-spec.ts` (6); `GET /pedidos/mis-pedidos`, `/mis-pedidos/:id`, `/facturas/mis-facturas`, `/mis-facturas/:id`. |
| 3 | Etapa 3: usuarios y perfil | ✅ | `client-profile.e2e-spec.ts` (5); `GET/PATCH /clientes/mi-perfil`; `PATCH /usuarios/cambiar-password`. |
| 4 | Etapa 4: reportes y estadísticas | ✅ | `Reportes.jsx` calcula desde listados reales; exportación CSV y PDF real (`reportPdf.js`, jsPDF). |
| 5 | Etapa 5: logs y responsive | ✅ | Logs enriquecidos con usuario; verificación en Chrome a 360/390/768 px sin desbordamiento horizontal. |
| 6 | Etapa 6: Docker | 🟡 | `backend/Dockerfile`, `frontend/Dockerfile`, `nginx.conf`, `docker-compose.yml`, `docker/postgres/init.sql`; `docker compose config` válido. Sin arranque real. |
| 7 | Etapa 7: Kubernetes | 🟡 | 11 archivos en `k8s/`; `kubectl kustomize k8s` renderiza 9 recursos. Sin aplicar a clúster. |
| 8 | Etapa 8: documentación y despliegue | ✅ | `docs/DESPLIEGUE.md`, `docs/KUBERNETES.md`, este documento. |
| 9 | Fortaleza de contraseña | ✅ | `PasswordService` (bcrypt costo 12), `PasswordStrength.jsx` reactivo, reglas backend; hash nunca devuelto. |
| 10 | Login, JWT, roles, guards, CAPTCHA | ✅ | `JwtAuthGuard` + `RolesGuard`, roles `ADMINISTRADOR`/`CLIENTE`, CAPTCHA aritmético verificado en servidor. |
| 11 | Máximo 3 intentos y bloqueo temporal | ✅ | `MAX_INTENTOS_FALLIDOS = 3`, `BLOQUEO_MINUTOS = 15`, HTTP 423; contador reiniciado al iniciar sesión. |
| 12 | Recuperación + cambio autenticado | ✅ | Recuperación con token SHA-256 de un solo uso; cambio con contraseña actual desde «Mi perfil». |
| 13 | Logs de acceso reales en PostgreSQL | ✅ | Tabla `log_acceso`; `INGRESO`, `SALIDA`, `FALLO_LOGIN` con IP, navegador y fecha/hora. |
| 14 | Responsive móvil | ✅ | Revisado en navegador: login, registro, catálogo, panel admin, portal, pedidos, facturas y reportes. La aplicación **no tiene módulo de carrito**: el catálogo del cliente es informativo y los pedidos se crean desde el panel administrativo. |
| 15 | Swagger en `/api/docs` | ✅ | 55 rutas, todas con resumen; `bearer` configurado; DTOs de usuarios documentados; respuestas y roles descritos. |
| 16 | Verificación de Git y secretos | ✅ | Remoto `origin` correcto, `main` sincronizado con `origin/main`; `.env` ignorado y no versionado; sin secretos reales en archivos del repo. |
| 17 | Documentación de despliegue gratuito | ✅ | `docs/DESPLIEGUE.md` con variables, pasos y opciones gratuitas. **No se desplegó.** |
| 18 | Docker completo | 🟡 | Compose con PostgreSQL, backend, frontend, red interna, volumen, healthchecks y arranque ordenado. Sin runtime por daemon apagado. |
| 19 | Kubernetes básico | 🟡 | Deployment/Service/ConfigMap/Secret de ejemplo/PVC + Kustomize y documentación. Sin aplicar. |
| 20 | Asistente inteligente (opcional) | ⚪ | No implementado; fuera de prioridad. |

---

## 4. Etapas: detalle de lo implementado

### Etapa 1 — Registro y seguridad

- **Contraseñas:** `src/usuarios/password.service.ts` centraliza la política:
  mínimo 8 caracteres, mayúscula, minúscula, número, símbolo, sin ser común ni
  contener el correo, máximo 72 bytes. Nivel `INTERMEDIA` es el mínimo aceptado
  y `FUERTE` desde 12 caracteres. Hash con **bcrypt costo 12**.
- **Registro público:** `POST /usuarios/registro` crea usuario y cliente dentro
  de una transacción (`dataSource.transaction`), asigna solo rol `CLIENTE` y no
  permite elegir rol.
- **Login:** `POST /usuarios/login` valida CAPTCHA, credenciales, cuenta activa,
  bloqueo e intentos; emite JWT `{ sub, correo, rol }`.
- **CAPTCHA:** `CaptchaService` genera una operación aritmética como SVG en
  `data:image/svg+xml`, con TTL de 5 minutos, un solo uso y límite de 5000
  desafíos en memoria.
- **Bloqueo:** 3 intentos fallidos → 15 minutos → HTTP 423. Al iniciar sesión
  correctamente se reinician `intentos_fallidos` y `bloqueado_hasta`.
- **Correo:** recuperación con token aleatorio; solo se guarda su **SHA-256**,
  expira según `PASSWORD_RESET_TTL_MINUTES`, es de un solo uso y la solicitud
  responde siempre 200 para no revelar si el correo existe.
- **Frontend:** `PasswordStrength` muestra Débil/Intermedia/Fuerte en vivo;
  `CaptchaField`, `Login` y `Registro` consumen los endpoints reales.

### Etapa 2 — Pedidos y facturas

- `GET /pedidos/mis-pedidos` y `GET /pedidos/mis-pedidos/:id` resuelven el
  cliente desde el JWT y devuelven solo sus pedidos; un pedido ajeno responde 404.
- `GET /facturas/mis-facturas` y `GET /facturas/mis-facturas/:id` recorren
  `CLIENTE → PEDIDO → FACTURA` y solo devuelven comprobantes propios.
- `MisPedidos.jsx` y `MisFacturas.jsx` muestran datos reales y permiten exportar
  la factura en PDF.

### Etapa 3 — Usuarios y perfil

- `GET /clientes/mi-perfil` devuelve datos del cliente y de la cuenta **sin**
  `password_hash`.
- `PATCH /clientes/mi-perfil` acepta solo nombre, apellido, CI, teléfono y
  dirección; rechaza `rol`, `correo`, contraseñas, IDs y `activo`; valida CI
  duplicado (409) y sincroniza nombre/apellido con `usuario` en transacción.
- `PATCH /usuarios/cambiar-password` exige la contraseña actual, valida la nueva
  con la misma política y no reutiliza la anterior.
- `MiPerfil.jsx` permite editar el perfil y cambiar la contraseña con indicador
  de fortaleza; `AuthContext.updateUsuario` mantiene la sesión sincronizada.
- `POST /clientes` (creación desde el panel) quedó restringido a `ADMINISTRADOR`.

### Etapa 4 — Reportes y estadísticas

- `Reportes.jsx` agrega ventas, compras, inventario, productos y clientes a partir
  de los listados reales, con rango de fechas, pestañas y tabla paginada.
- Exportación **CSV** y **PDF** (jsPDF) de la pestaña activa y el rango elegido.
- No existen endpoints de reportes en el backend; la interfaz lo indica y no
  inventa cifras. El inventario es estado actual, no histórico.

### Etapa 5 — Logs y responsive

- `LogsService` enriquece cada registro con `id_usuario`, nombre, apellido,
  correo y estado del usuario, sin duplicar datos en `log_acceso`.
- `Logs.jsx` muestra nombres reales, buscador, filtros, detalle y exportación CSV.
- El login registra `INGRESO` o `FALLO_LOGIN`; el logout registra `SALIDA`, con
  IP y `User-Agent`.
- **Responsive verificado en Chrome:** sin desbordamiento horizontal de documento
  en 360, 390 y 768 px. El menú lateral móvil se abre con overlay (de −266 px a
  0), las tablas anchas quedan dentro de su contenedor con scroll y los
  formularios de autenticación ocupan el ancho disponible. No existe carrito en
  la aplicación: el catálogo del cliente es de consulta y los pedidos se
  registran desde el panel administrativo.

### Etapa 6 — Docker

- `backend/Dockerfile`: multi-stage `node:24-bookworm-slim`, compila, poda
  devDependencies, ejecuta como usuario `node`, healthcheck HTTP.
- `frontend/Dockerfile`: build de Vite + `nginx:1.27-alpine`, healthcheck.
- `frontend/nginx.conf`: SPA fallback, proxy `/api/` → `backend:3000`, cache de
  estáticos y gzip.
- `docker-compose.yml`: PostgreSQL 17 con volumen y `init.sql`, backend con
  `env_file` + variables de entorno, frontend en `80:80`, red interna
  `lacteos_net`, `depends_on` con healthchecks y volumen `lacteos_data`.
- `docker/postgres/init.sql`: esquema con **16 tablas**, generado con `pg_dump`
  desde la base real.
- **Limitación:** el daemon de Docker no estaba activo; solo se validó
  `docker compose config`. **No se verificó el arranque de contenedores.**

### Etapa 7 — Kubernetes

- Recursos: `Namespace`, `ConfigMap`, `Secret` de ejemplo, `PVC` 5Gi,
  `Deployment`/`Service` de PostgreSQL, `Deployment`/`Service` del backend,
  `Deployment`/`Service` (NodePort 30080) del frontend y `kustomization.yaml`.
- El backend lee variables del ConfigMap y las credenciales del Secret; el
  frontend (Nginx) resuelve `backend:3000` por el Service interno.
- `kubectl kustomize k8s` renderiza correctamente 9 recursos.
- El esquema se inicializa manualmente tras el primer arranque (documentado).
- **Limitación:** no había clúster; no se aplicaron los manifiestos ni se probó
  el servicio en ejecución.

### Etapa 8 — Documentación y despliegue

- `docs/DESPLIEGUE.md`: requisitos, variables de entorno, ejecución local, Docker
  Compose, opciones gratuitas (Neon/Supabase, Render/Railway/Fly, Vercel/Netlify),
  checklist y verificación funcional.
- `docs/KUBERNETES.md`: arquitectura, construcción de imágenes, Secret, aplicación,
  inicialización del esquema, acceso y limitaciones.
- No se afirma ningún despliegue en la nube.

---

## 5. Correcciones obligatorias A–E

| ID | Corrección | Estado | Evidencia |
| --- | --- | --- | --- |
| A | Registro público de cliente transaccional | ✅ | `UsuariosService.registrarCliente` usa `dataSource.transaction`; `POST /usuarios/registro` probado en e2e. |
| B | Asociaciones de venta en el panel admin | ✅ | `POST /pedidos` recibe `id_cliente`; `POST /facturas` recibe `id_pedido`; validaciones en servicio. |
| C | Pedidos propios del cliente | ✅ | `GET /pedidos/mis-pedidos` y `/mis-pedidos/:id`; 404 para pedidos ajenos. |
| D | Facturas propias vía CLIENTE → PEDIDO → FACTURA | ✅ | `GET /facturas/mis-facturas` y `/mis-facturas/:id`; 404 para facturas ajenas. |
| E | Perfil propio y cambio de contraseña | ✅ | `GET/PATCH /clientes/mi-perfil` y `PATCH /usuarios/cambiar-password`; pruebas de perfil 5/5. |

---

## 6. Evidencia de pruebas ejecutadas

Todas las pruebas se ejecutaron contra el código y la base de datos reales.

| Comprobación | Comando | Resultado |
| --- | --- | --- |
| Build backend | `npm run build` (backend) | ✅ Sin errores. |
| Lint backend | `npm run lint` (backend) | ✅ 0 errores; solo advertencias preexistentes `no-misused-spread`. |
| e2e backend | `npm run test:e2e` | ✅ **5 archivos, 26 pruebas** (31,44 s). |
| Unitarias backend | `npx vitest run password|captcha|recovery|roles` | ✅ **4 archivos, 22 pruebas**. |
| Build frontend | `npm run build` (frontend) | ✅ Compila (aviso de chunk > 500 kB). |
| Lint frontend | `npm run lint` (frontend) | ✅ 0 errores; advertencias preexistentes de hooks. |
| Swagger | `GET /api/docs-json` | ✅ 55 rutas, 0 sin resumen, esquema `bearer`, 5 DTOs. |
| Compose | `docker compose config` | ✅ Definición válida. |
| Kustomize | `kubectl kustomize k8s` | ✅ 9 recursos. |
| Responsive | Chrome DevTools 360/390/768 | ✅ Sin desbordamiento horizontal; drawer funcional. |
| Limpieza de BD | Consulta de correos/CI de prueba | ✅ 0 registros residuales. |

Detalle de las pruebas e2e:

| Archivo | Pruebas | Cubre |
| --- | --- | --- |
| `app.e2e-spec.ts` | 1 | Arranque del módulo. |
| `auth-security.e2e-spec.ts` | 6 | CAPTCHA, registro, login, bloqueo, cambio de contraseña. |
| `client-portal.e2e-spec.ts` | 6 | Pedidos y facturas propias, aislamiento entre clientes. |
| `client-profile.e2e-spec.ts` | 5 | Perfil propio, campos prohibidos, CI duplicado, protección de `POST /clientes`. |
| `password-reset.e2e-spec.ts` | 8 | Recuperación con token, expiración, un solo uso, límites. |

> Nota: se corrigió una prueba preexistente incoherente en
> `roles.guard.spec.ts` (esperaba rechazar el rol `ADMIN` pero enviaba
> `ADMINISTRADOR`). Ahora valida realmente un rol inexistente y la suite pasa.

---

## 7. Seguridad: controles y limitaciones reales

### Controles implementados

- Hash bcrypt costo 12; comparación con `bcrypt.compare`.
- `password_hash` con `select: false` en la entidad y excluido de las respuestas;
  las pruebas comprueban que no aparece en el JSON.
- JWT firmado con `JWT_SECRET`; guards globales por ruta y verificación de rol.
- CAPTCHA obligatorio en login y registro, verificado en el servidor, de un solo
  uso y con expiración.
- Bloqueo de cuenta tras 3 fallos durante 15 minutos.
- Token de recuperación: solo SHA-256 en base, expiración, un solo uso y límites
  de frecuencia (1/minuto, 3/hora).
- Validación de campos sensibles en el perfil propio (no se puede escalar a
  administrador ni cambiar correo/contraseña por esa vía).
- Consultas de pedidos/facturas propias devuelven 404 ante recursos ajenos para
  no filtrar su existencia.
- Logs de acceso en PostgreSQL con usuario, IP, evento, navegador y fecha/hora.

### Limitaciones (no son fallos ocultos)

1. **CAPTCHA en memoria:** se pierde al reiniciar y no se comparte entre
   instancias. El backend debe ejecutarse con una sola réplica.
2. **JWT sin revocación:** el logout registra `SALIDA` pero no invalida el token
   en el servidor; un token robado sigue siendo válido hasta expirar. No hay
   refresh tokens ni lista negra.
3. **IP detrás de proxy:** se registra `request.ip` / `socket.remoteAddress`. En
   Docker/Nginx o nube, sin `trust proxy`, la IP registrada puede ser la del
   proxy. Nginx ya envía `X-Real-IP`, pero el backend no la usa.
4. **Sin CORS:** el frontend debe servirse desde el mismo dominio o mediante
   proxy. Está documentado como requisito de despliegue.
5. **Swagger público:** `/api/docs` no está protegido. Conviene deshabilitarlo o
   restringirlo en producción.
6. **Sin migraciones:** el esquema se gestiona fuera del repositorio; Docker lo
   inicializa con `init.sql` y Kubernetes de forma manual.
7. **Sin rate limiting general:** solo hay bloqueo de login y límites en
   recuperación; el resto de endpoints depende de JWT y roles.
8. **Docker/Kubernetes no ejecutados:** no se verificó el arranque real por falta
   de daemon y de clúster.

---

## 8. Git y secretos

- Remoto `origin` correcto: `https://github.com/Sarawix-art/sistema-lacteos.git`.
- Rama `main` sincronizada con `origin/main`; único commit `bc17c03`.
- Hay cambios locales sin confirmar (esperado: el trabajo de las etapas).
- `.env` (raíz y backend) está **ignorado** por `.gitignore` y **no versionado**;
  solo se versionan `.env.example`.
- Búsqueda de los valores reales de `DB_PASSWORD`, `JWT_SECRET` y
  `BOOTSTRAP_ADMIN_SECRET` en archivos versionados/no ignorados: **sin
  coincidencias**.
- **No se ejecutó `git push`.** Publicar requiere autorización explícita.

---

## 9. Inventario de entregables nuevos o modificados

### Backend

- `src/usuarios/password.service.ts`, `captcha.service.ts`,
  `password.service.spec.ts`, `captcha.service.spec.ts`.
- `src/usuarios/dto/registro.dto.ts`, `cambiar-password.dto.ts`.
- `src/usuarios/usuarios.controller.ts`, `usuarios.service.ts`,
  `usuarios.module.ts` (registro, login con CAPTCHA/bloqueo, logout, cambio de
  contraseña, logs).
- `src/clientes/clientes.controller.ts`, `clientes.service.ts`
  (`mi-perfil`, protección de `POST`, Swagger).
- `src/logs/logs.service.ts`, `logs.module.ts`, `logs.controller.ts`
  (enriquecido con usuario y documentación).
- `src/pedidos`, `src/facturas`: rutas propias y Swagger de administración.
- `src/agencias`, `compras`, `empresas`, `inventario`, `pagos`,
  `presentaciones`, `productos`: anotaciones Swagger completas.
- `src/database.controller.ts`, `src/app.controller.ts`: documentación Swagger.
- `test/auth-security.e2e-spec.ts`, `test/client-portal.e2e-spec.ts`,
  `test/client-profile.e2e-spec.ts`.
- `src/usuarios/guards/roles.guard.spec.ts`: corrección de la prueba.

### Frontend

- `src/components/ui/PasswordStrength.jsx`, `CaptchaField.jsx`.
- `src/utils/passwordStrength.js`, `src/utils/reportPdf.js`.
- `src/pages/auth/Login.jsx`, `Registro.jsx`, `ForgotPassword.jsx`,
  `ResetPassword.jsx`.
- `src/pages/admin/{Dashboard,Ventas,Clientes,Facturas,Reportes,Logs,Usuarios}.jsx`.
- `src/pages/cliente/{MisPedidos,MisFacturas,MiPerfil}.jsx`.
- `src/context/AuthContext.jsx`, `src/services/{authService,clientesService,logsService}.js`.
- `vite.config.js` (proxy `/api`), estilos responsive en `src/index.css`.

### Infraestructura y documentación

- `backend/Dockerfile`, `backend/.dockerignore`.
- `frontend/Dockerfile`, `frontend/nginx.conf`, `frontend/.dockerignore`.
- `docker-compose.yml`, `docker/postgres/init.sql`.
- `k8s/` (11 archivos) y `docs/KUBERNETES.md`.
- `docs/DESPLIEGUE.md`, `AUDITORIA_FINAL.md`.

---

## 10. Recomendaciones priorizadas

1. **Antes de publicar:** cambiar `JWT_SECRET` y credenciales, aplicar el esquema,
   configurar HTTPS, decidir si Swagger queda expuesto y fijar una sola réplica
   del backend (o externalizar el CAPTCHA).
2. **Producción tras proxy:** configurar `trust proxy` o leer `X-Real-IP` para que
   los logs guarden la IP del cliente y no la del proxy.
3. **Sesiones:** evaluar refresh tokens y revocación (lista negra o `jti`) si se
   requiere cierre de sesión inmediato.
4. **CAPTCHA:** mover el estado a Redis si se necesita escalar horizontalmente.
5. **Base de datos:** incorporar migraciones versionadas para dejar de depender de
   `init.sql` manual.
6. **Despliegue:** validar Docker y Kubernetes en un entorno con daemon y clúster
   antes de afirmar que están operativos.
7. **Asistente inteligente (opcional):** definir alcance, proveedor y límites de
   costo antes de implementarlo.

---

## 11. Conclusión

El proyecto cumple los requisitos funcionales y de seguridad solicitados y cuenta
con evidencia ejecutada: **26 pruebas e2e y 22 unitarias en verde**, builds de
backend y frontend correctos, Swagger completo y verificación responsive en
navegador real. Docker y Kubernetes están definidos y validados estáticamente,
pero **no se ejecutaron** por limitaciones del entorno. No se desplegó en la nube
ni se publicaron cambios en Git. Las limitaciones de seguridad están identificadas
y documentadas, no ocultas.
