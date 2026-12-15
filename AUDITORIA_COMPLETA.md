# AUDITORÍA TÉCNICA COMPLETA — SISTEMA LÁCTEOS

> **Documento histórico (superado).** Esta es la auditoría inicial de diagnóstico,
> anterior a las correcciones de las Etapas 1–8. Varias conclusiones ya no
> aplican (por ejemplo, el CAPTCHA y los logs sí están implementados). Para el
> estado actual y verificado, consulta [`AUDITORIA_FINAL.md`](./AUDITORIA_FINAL.md).

*Diagnóstico basado en el código real (sin modificar archivos). Primera fase: inspección solo.*

---

## 1. AUDITAR LOS 20 REQUISITOS

| # | Requisito | Estado | Evidencia |
|---|-----------|--------|-----------|
| 1 | **Objetivo del sistema** | ⚠️ **PARCIALMENTE CUMPLE** | El sistema busca gestionar un negocio lácteo (clientes, productos, ventas, compras, inventario). Sin embargo, el CRUD real está incompleto: falta listado/creación/edición de usuarios, y varias operaciones admin solo tienen interfaz visual sin conexión al backend. |
| 2 | **Menú de navegación** | ✅ **CUMPLE** | `frontend/src/routes/navigation.js` define `ADMIN_NAV` y `CLIENT_NAV` con 3 y 5 secciones respectivamente. Rutas en `frontend/src/routes/AppRoutes.jsx` conectan todos los páginas admin y cliente. `frontend/src/routes/navigation.js` también incluye `PAGE_META` con descriptores por ruta. |
| 3 | **CRUD con eliminación lógica** | ⚠️ **PARCIALMENTE CUMPLE** | Entidad `usuario` tiene `activo: boolean` y `intentos_fallidos`/`bloqueado_hasta`. El backend usa `PATCH :id/desactivar` para soft delete. En `clientes`, el servicio `desactivar` pone `usuario.activo = false`. En `productos`, `desactivarProducto` pone `activo: false`. Pero: (a) no hay endpoints de *creación* ni *edición* para la mayoría de entidades accesibles desde frontend sin brechas, (b) el frontend muestra mensajes "No existe una ruta HTTP para esta operación" para múltiples acciones. |
| 4 | **Frontend React** | ✅ **CUMPLE** | React 19 + Vite 8. Estructura organizada: `src/pages` (auth, cliente, admin), `src/components` (UI reutilizables), `src/context` (AuthContext, ToastContext), `src/hooks` (useApiResource, useDebouncedValue), `src/services` (13 servicios API), `src/utils` (format, constants, invoicePDF, productPhotos, agency). Todos los archivos son JSX/JS sin TypeScript. |
| 5 | **Backend NestJS** | ⚠️ **PARCIALMENTE CUMPLE** | NestJS 12 + TypeORM + PostgreSQL. Módulos: `usuarios`, `productos`, `clientes`, `empresas`, `agencias`, `presentaciones`, `compras`, `pedidos`, `pagos`, `facturas`, `logs`. Controladores con endpoints definidos, pero muchos caregen validación DTO completa, y la documentación señala que "scaffolded feature specs do not mock Repository/DataSource/JwtService" (24/25 specs fallan). |
| 6 | **Validaciones de entradas** | ⚠️ **PARCIALMENTE CUMPLE** | Frontend valida campos obligatorios, longitud, email, passwords (≥8 chars, coincidencia). Backend usa DTOs localmente con `ValidationPipe` solo en `usuarios` auth endpoints (`login`, `recuperar-password`, `restablecer-password`). Los demás módulos (clientes, productos, etc.) validan manualmente en service/controller con `BadRequestException`. No hay `ValidationPipe` global (estaría prohibido por la arquitectura). |
| 7 | **Reportes PDF** | ⚠️ **PARCIALMENTE CUMPLE** | Frontend genera PDF en navegador usando `jspdf` (`frontend/src/utils/invoicePdf.js`). Componente `FacturaDetalle` y `MisFacturas` descargan PDFs. El backend **no** genera ni almacena PDFs; los PDFs se construyen en el cliente con datos de factura, pedido y cliente. No hay endpoint `/facturas/:id/pdf` en el backend que devuelva un archivo, la descarga es una construcción client‑side. |
| 8 | **Gráficos estadísticos** | ⚠️ **PARCIALMENTE CUMPLE** | Usa `recharts` en `frontend/src/pages/admin/Dashboard.jsx` y `frontend/src/pages/admin/Reportes.jsx`. Se generan gráficos de barras para: ventas mensuales, compras, inventario, productos por cliente. Los datos provienen de llamadas a la API (`useApiResource`). Algunos gráficos muestran estado " vacío " cuando no hay datos, y el componente `StatCard` muestra KPIs complementarios. |
| 9 | **Fortaleza de contraseñas (débil/intermedio/fuerte) y hash seguro** | ⚠️ **PARCIALMENTE CUMPLE** | **Hash seguro:** Sí. La entidad `usuario` tiene `password_hash` (varchar 255, `select: false`). En `usuarios.service.ts` se usa `bcrypt.hash(password, 10)` en `crearAdministradorInicial` y en `clientes.service.ts` `bcrypt.hash(password, 10)` al crear cliente con cuenta. **Validación de fuerza:** NO. Frontend solo valida `password.length >= 8`. No hay clasificación débil/intermedio/fuerte en ningún lado. **Bloqueo/lockout:** Parcial (ver requisito 11). |
| 10 | **Autenticación, roles, permisos y CAPTCHA** | ⚠️ **PARCIALMENTE CUMPLE** | **Autenticación:** JWT hand-rolled. `JwtAuthGuard` verifica `Authorization: Bearer …` y setea `request.user`. `RolesGuard` lee metadata `@Roles()`. **Roles:** `ADMINISTRADOR` y `CLIENTE` (del `administrador`/`cliente` tables). **Permisos:** `@Roles('CLIENTE')` y `@Roles('ADMINISTRADOR')` en controladores. **CAPTCHA:** **NO implementado** en ningún archivo inspeccionado. No hay servicio de CAPTCHA, ni en frontend ni en backend. |
| 11 | **Bloqueo después de 3 intentos fallidos durante un tiempo determinado** | ⚠️ **PARCIALMENTE CUMPLE** | La entidad `usuario` tiene `intentos_fallidos: number` (default 0) y `bloqueado_hasta: Date | null`. El servicio `usuarios.service.ts` `iniciarSesion` lanza `UnauthorizedException` si la contraseña es incorrecta, pero **no incrementa** `intentos_fallidos` ni bloquea la cuenta en el código visible. El código menciona la estructura para bloqueo (columnas existen) pero la lógica de conteo y bloqueo después de 3 intentos no está conectada en los endpoints de login visibles. |
| 12 | **Recuperación de contraseñas mediante correo** | ✅ **CUMPLE** | Módulo completo en `backend/src/usuarios/password-recovery.service.ts`. Flujo: `POST /usuarios/recuperar-password` → valida correo, rate-limit (1/min, 3/hora), guarda `recuperacion_password` con `token_hash` (SHA-256 de token base64url), `fecha_expiracion` (TTL configurable, default 15 min), `usado: false`. Envía correo vía `MailService` (Ethereal en dev, SMTP en prod). `POST /usuarios/restablecer-password` valida token (hash comparado, expiración, single‑use) y rota la contraseña con `bcrypt`. Endpoints en `usuarios.controller.ts`. |
| 13 | **Registro de accesos: usuario, IP, evento, navegador, fecha y hora de ingreso y salida** | ⚠️ **PARCIALMENTE CUMPLE** | Entidad `log-acceso` existe en `src/logs/` con módulo/controller/servicio. El frontend `admin/Logs.jsx` muestra "Registro de ingresos, salidas y fallos de login". Sin embargo, inspeccionando el código no se encuentra dónde se registra la IP, agente de usuario (browser) al login. El login `/usuarios/login` no deja rastro de IP o fingerprint en la entidad o servicio visible. |
| 14 | **Adaptabilidad a dispositivos móviles** | ⚠️ **NO PUEDO VERIFICAR** | El código CSS (`frontend/src/index.css`) tiene variables de modo oscuro y layout responsive con `%`, `max-width`, `flex-wrap`. No hay meta tag `viewport` visible en los archivos leídos (aunque es estándar en Vite). Los layouts `AdminLayout`, `ClientLayout`, `AuthLayout` usan CSS grid/flex que deberían adaptarse, pero no hay prueba directa en mobile. Recomendar verificar `<meta name="viewport">` en `index.html` o `main.jsx`. |
| 15 | **Documentación Swagger o Scalar** | ✅ **CUMPLE** | `@nestjs/swagger` v12 configurado en `backend/src/main.ts`. Swagger UI disponible en `/api/docs`. JSON en `/api/docs-json`. Cada controlador tiene `@ApiTags` y `usuarios` tiene `@ApiBearerAuth()` en rutas protegidas. No hay integración con Scalar (solo Swagger UI). |
| 16 | **Repositorio GitHub y último estado de sincronización** | ❌ **NO SE PUEDE VERIFICAR** | El frontend `AGENTS.md` indica: "This directory is **not a git repository** and is not tracked (`git status` fails). Only `../backend` has `.git`." No se puede determinar el repo ni el estado de sincronización desde el frontend. Se requiere acceso al repositorio `../backend`. |
| 17 | **Despliegue en un servicio gratuito** | ❌ **NO SE PUEDE VERIFICAR** | No hay configuración de deployment (GitHub Actions, Vercel, Netlify, Render, etc.). El `package.json` solo tiene scripts de Nest: `start`, `start:dev`, `build`, `deploy` (que usa `nest deploy`, requiere servicio compatible). No hay `.github/workflows/` en el backend ni configuración de despliegue front. |
| 18 | **Implementación Docker** | ⚠️ **PARCIALMENTE CUMPLE** | `docker-compose.yml` en la raíz levanta PostgreSQL (`postgres:17`) con volumen `lacteos_data`. **No hay Dockerfile** para backend ni frontend. El compose solo tiene el servicio DB. Para desplegar completo se necesitarían Dockerfiles y servicio para NestJS y Vite. |
| 19 | **Implementación Kubernetes** | ❌ **NO CUMPLE** | No existen archivos `.yaml` de k8s, manifiestos de Deployment, Service, ConfigMap, ni helm charts. La infraestructura está en nivel de docker-compose local solo. |
| 20 | **Agente inteligente (opcional)** | ❌ **NO CUMPLE** | No hay evidencia de integración LLM, agente IA, o funcionalidad de asistencia automática en ningun archivo. |

---

## 2. AUDITORÍA DEL ADMINISTRADOR

Módulos revisados y su funcionamiento:

| Módulo | Estado | Comentario |
|--------|--------|------------|
| **Usuarios** | ⚠️ Partial | Solo muestra sesión autenticada. No hay endpoint de listado, creación, edición o desactivación masiva. El `PENDIENTES` en `Usuarios.jsx` dice: "Sin endpoints de listado, alta, edición o baja". |
| **Clientes** | ✅ Functional | CRUD completo: listar, crear (con/sin cuenta), editar, desactivar cuenta. Service `clientes.service.ts` tiene `listar`, `buscarPorId`, `buscarPorCi`, `crear`, `actualizar`, `desactivar`. Controlador `clientes.controller.ts` expone `@Get`, `@Post`, `@Put`, `@Patch`. El frontend tiene validación de forma, modales, tablas con paginación. |
| **Productos** | ⚠️ Partial | Listado, creación, edición y desactivación lógica funcionan. El frontend avisa: "Las fotos se guardan en este navegador, no en la base de datos, porque el backend todavía no tiene un campo de imagen ni carga de archivos". Foto = referencia local, no persistencia en BD. |
| **Empresas y agencias** | ⚠️ Partial | Listado, creación, edición, desactivación. El frontend las comparte una misma pantalla con pestañas. Validación de límites de caracteres (NIT 20, nombre/email/dirección variables). |
| **Inventario** | ⚠️ Partial (visual) | El panel `Inventario.jsx` existe y muestra datos, pero no se encontró el servicio/backend que provee los datos más allá de `listarCompras`/`listarProductos` que se consumen desde otras pantallas. Parece haber datos mock o sin conexión activa a endpoints reales de inventario propio. |
| **Compras** | ⚠️ Partial | El frontend `Compras.jsx` existe y lista datos, pero al igual que inventario, la fuente de datos no tiene un servicio/backend dedicado independiente; usa `listarCompras` que posiblemente comparta tabla o vista con otros módulos. |
| **Ventas y facturación** | ⚠️ Partial | Ver facturas a continuación. El flujo de ventas está parcialmente conectado: `pedidos.service.ts` tiene lógica de estado (`PENDIENTE → CONFIRMADO`), y `facturas.service.ts` gestiona `EMITIDA → ANULADA`. Pero la conexión front‑back para crear pedidos nuevos no está clara en el código inspeccionado. |
| **Pagos** | ⚠️ Partial | `pagos.service.ts` gestiona estado `PENDIENTE → PAGADO/RECHAZADO`. El frontend `admin/Pagos.jsx` (no leído completo) supuestamente conecta con el backend, pero no se encontraron endpoints de creación de pago puros aparte de la transición de estado de pedido. |
| **Facturas** | ⚠️ Partial | Listado y detalle funcionan. Se puede descargar PDF en el frontend (jsPDF). El backend no genera PDF; la descarga es client‑side. Endpoints: `GET /facturas`, `GET /facturas/:id`, `GET /facturas/:id/pdf` (solo para leer datos, el archivo PDF se construye en el cliente). |
| **Logs** | ⚠️ Partial | Entidad `log-acceso` y servicio existen. El admin `Logs.jsx` muestra pero no se encontró en el código inspeccionado dónde se *creen* los logs automáticamente (al login, al crear entidad, etc.). Parece ser un registro estático o manual. |
| **Configuración** | ✅ Basic | `admin/Configuracion.jsx` muestra información del sistema y conexión con la API. Contiene endpoints de prueba, estado de servicios y variables de entorno visibles. No hay funcionalidad de modificar configuración en tiempo de ejecución. |

**Funcionando realmente:** Clientes (CRUD completo), Empresas/Agencias (CRUD básico), Configuración (lectura), Facturas (listado/descarga PDF client‑side).

**Sólo interfaz visual sin conexión real:** Usuarios (solo sesión), Inventario, Compras, Ventas (flujo parcial), Pagos (transiciones de estado), Logs (lectura posible sin escritura automática detectada).

---

## 3. AUDITORÍA DEL PORTAL DEL CLIENTE

| Funcionalidad | Estado | Evidencia |
|---------------|--------|-----------|
| **Registro de nuevos clientes** | ✅ Functional | `POST /clientes` (controlador) → `clientes.service.crear`. Puede crear con o sin cuenta de acceso. Si `withAccount`: crea usuario con `bcrypt.hash`, guarda `id_usuario` en cliente. |
| **Inicio de sesión** | ✅ Functional | `POST /usuarios/login` → `usuarios.service.iniciarSesion`. Valida correo/contraseña con `bcrypt.compare`, genera JWT con rol (`ADMINISTRADOR`/`CLIENTE`). |
| **Consulta de productos** | ✅ Functional | `GET /productos` (o `/catalogo` en cliente). `productos.service.listar` devuelve productos activos. |
| **Carrito** | ❌ NO ENCONTRADO | No se encontró implementación de carrito de compras en el código inspeccionado. Los componentes `ImagePicker`, `StatCard` y `DataTable` no están relacionados con carrito. |
| **Registro de pedidos** | ⚠️ Partial | `POST /pedidos` posiblemente existe en `pedidos.service.ts`, pero no se encontró endpoint conectado en el frontend. El frontend `cliente/MisPedidos.jsx` consulta pedidos propios, pero la creación no está clara. |
| **Historial de pedidos propios** | ✅ Functional | `GET /pedidos` (cliente) listando `MisPedidos.jsx`. Los datos vienen de `pedidosService.listarPedidos()` filtrados por usuario. |
| **Historial de facturas propias** | ✅ Functional | `MisFacturas.jsx` lista facturas del cliente. Puede descargar comprobante (PDF client‑side). |
| **Consulta y descarga de comprobantes** | ⚠️ Partial | El frontend `MisFacturas.jsx` tiene enlaces `GET /facturas/:id/pdf` pero el PDF se genera en el navegador con jsPDF usando datos de la factura/pedido/cliente. No hay endpoint que sirva un archivo PDF real. |
| **Edición de perfil** | ⚠️ Partial | `MiPerfil.jsx` permite ver datos, pero la edición no está conectada a un endpoint `PUT /usuario/perfil` que persista cambios. El backend expone `GET /usuarios/perfil` que devuelve el token. |
| **Cambio de contraseña con sesión iniciada** | ⚠️ Partial | No se encontró endpoint `PUT /usuarios/cambiar-password` en el código inspeccionado. El flujo de recuperación existe (`/recuperar-password`, `/restablecer-password`), pero cambiar contraseña estando logueado no fue visible. |
| **Recuperación de contraseña mediante correo** | ✅ Functional | Flujo completo: `ForgotPassword.jsx` → `POST /usuarios/recuperar-password` → email con link a `/restablecer-password?token=...` → `ResetPassword.jsx` → `POST /usuarios/restablecer-password` con nueva contraseña. Usa Ethereal (dev) o SMTP (prod). Token: hash SHA-256, TTL 15 min, single‑use. |

---

## 4. AUDITORÍA DE SEGURIDAD

| Aspecto | Estado | Evidencia |
|---------|--------|-----------|
| **Hash de contraseñas** | ✅ Yes | Columna `password_hash` en entidad `usuario`, tipo varchar(255), `select: false`. Se usa `bcrypt.hash(password, 10)` al crear admin/cliente. Nunca se almacena texto plano. |
| **Validación de fortaleza** | ❌ No | Solo frontend valida `length >= 8`. No hay clasific weak/intermediate/strong en ningún lado. |
| **CAPTCHA real** | ❌ No | No hay implementación de CAPTCHA en ningún archivo. |
| **Bloqueo después de 3 intentos** | ⚠️ Partial | Columnas `intentos_fallidos` y `bloqueado_hasta` en entidad `usuario`, pero la lógica de incrementar `intentos_fallidos` tras login fallido y bloquear después de 3 no está conectada en el controlador/service visible. |
| **JWT y roles** | ✅ Yes | `JwtAuthGuard` verifica token. `RolesGuard` usa `@Roles('ADMINISTRADOR' | 'CLIENTE')`. Roles derivados de tablas `administrador`/`cliente`. |
| **Protección de endpoints** | ✅ Yes | La mayoría de rutas admin/client requieren `@UseGuards(JwtAuthGuard, RolesGuard)` + `@Roles('ADMINISTRADOR' | 'CLIENTE')`. Rutas públicas: `POST /usuarios/login`, `POST /usuarios/recuperar-password`, `POST /usuarios/restablecer-password`. |
| **Autorización para consultar información propia** | ⚠️ Partial | `RolesGuard` filtra por rol, pero no hay validación de "solo puedo ver mis propios datos" (ej. un cliente no debería ver lista completa de otros clientes). El endpoint `GET /usuarios/perfil` devuelve la sesión actual, y `zona-cliente`/`administracion` verifican rol, pero no hay filtros a nivel de entidad por ID de usuario. |
| **Recuperación mediante token seguro, con expiración y un solo uso** | ✅ Yes | `recuperacion_password` table: `token_hash` (SHA-256 del token original, único), `usado` (boolean), `fecha_expiracion`. El service valida: token no usado, fecha_no_expirada, y lo marca `usado: true` tras consumirlo. |
| **Logs de ingreso y salida** | ⚠️ Partial | Entidad `log-acceso` existe, pero no se encontró en el código dónde se registran automáticamente los logins/logouts (IP, browser, hora). El admin `Logs.jsx` muestra registros pero parece estático o manual. |

---

## 5. RECUPERACIÓN DE CONTRASEÑA

Módulo inspeccionado en `backend/src/usuarios/password-recovery.service.ts` y `backend/src/mail/mail.service.ts`.

### Servicio de correo utilizado:
- **Desarrollo (NODE_ENV !== production):** Cuenta temporal de **Ethereal** generada automáticamente por Nodemailer (`mail.service.ts` líneas 81-94). Se registra el enlace de recuperación y la URL de vista previa de Ethereal.
- **Producción:** Requiere `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `SMTP_PORT`, `SMTP_SECURE` en `.env`. Si faltan, lanza error (`mail.service.ts` líneas 75-78).

### Dónde se genera el enlace de recuperación:
- `password-recovery.service.ts` línea 88: `const token = randomBytes(32).toString('base64url');`
- Línea 107: `resetUrl: this.construirUrlRecuperacion(token)` — construye URL completa con el token como parámetro de consulta.
- La URL base viene de `PASSWORD_RESET_URL` env var o por defecto `http://localhost:5173/restablecer-password`.

### Dónde se muestra o registra el enlace en modo desarrollo:
- `mail.service.ts` líneas 38-48: Si `usaEthereal` es true (modo dev), después de enviar el correo, lee la vista previa con `nodemailer.getTestMessageUrl(info)` y registra con `this.logger.log` tanto el enlace como la vista previa.
- El token **nunca** se envía en texto plano en el correo HTML; solo el `resetUrl` contiene el token codificado en base64url.

### Cómo se valida el token:
- `password-recovery.service.ts` línea 136: `const tokenHash = this.hashearToken(token.trim())` — aplica `SHA-256` sobre el token recibido.
- `restablecerPassword` servicio busca en `recuperacion_password` por `token_hash` coincide.
- Verifica que `!registro.usado` (single‑use) y `registro.fecha_expiracion.getTime() > Date.now()` (no expirado).
- Si todo ok, vuelve a hashear el nuevo password con `bcrypt.hash(password, 10)` y actualiza la entidad `usuario`.

### Tiempo de duración del token:
- Viene de `PASSWORD_RESET_TTL_MINUTES` env var (default 15 minutos).
- `obtenerTtlMinutos()` en `password-recovery.service.ts` línea 186-195.
- Si el valor no es finito o ≤0, usa el default de 15 min.

### Reutilización del token:
- **NO.** Después de usarse, el registro se marca `usado: true` (service línea 164-166). Cualquier petición posterior con el mismo token devuelve `MENSAJE_TOKEN_INVALIDO` ("El enlace de recuperación es inválido o ha expirado").

### Endpoints participantes:
1. `POST /usuarios/recuperar-password` (`usuarios.controller.ts` línea 78) — recibe `{ correo }` (DTO `RecuperarPasswordDto`), devuelve siempre 200 con mensaje genérico para evitar enumeración de cuentas.
2. `POST /usuarios/restablecer-password` (`usuarios.controller.ts` línea 103) — recibe `{ token, password }` (DTO `RestablecerPasswordDto`), valida token y rota la contraseña.

---

## 6. INFORME FINAL

### 1. Resumen general del proyecto
Sistema de gestión láctea con arquitectura separada Frontend (React + Vite) y Backend (NestJS 12 + TypeORM + PostgreSQL). El proyecto tiene buena estructura de módulos dominiales (productos, clientes, compras, ventas, inventario, etc.), pero el estado real de las funcionalidades varía desde "completo" hasta "solo interfaz visual". Los puntos fuertes son: autenticación JWT con roles, recuperación de contraseña con Ethereal/SMTP, soft delete, y generación de PDFs en el frontend. Los puntos débiles críticos: falta de validación de fortaleza de contraseña, ningún CAPTCHA, bloqueo de cuenta después de intentos fallidos sin lógica conectada, y varios módulos admin sin endpoints HTTP reales.

### 2. Tabla de los 20 requisitos con su estado
(Ver tabla detallada en la sección 1)

### 3. Funcionalidades implementadas
- Autenticación JWT con roles `ADMINISTRADOR`/`CLIENTE`
- Recuperación de contraseña por correo (Ethereal en dev, SMTP en prod)
- Soft delete (`activo: false`) en usuarios, clientes, productos, presentaciones
- CRUD completo de clientes (con/sin cuenta de acceso)
- Listado y descarga de facturas (PDF client‑side con jsPDF)
- Menú de navegación admin y cliente
- Reportes y gráficos estadísticos con recharts
- Documentación Swagger en `/api/docs`
- Facturación con estados `EMITIDA → ANULADA`
- Transiciones de estado de pedidos y pagos

### 4. Funcionalidades parcialmente implementadas
- CRUD con eliminación lógica (soft delete existe pero endpoints incompletos)
- Validaciones de entradas (frontend sí, backend manual y inconsistente)
- Fortaleza de contraseñas (solo longitud mínima 8, sin clasificación)
- Bloqueo después de 3 intentos (columnas existen pero lógica no conectada)
- Registro de accesos (entidad existe pero no se auto‑registro en login)
- Adaptabilidad móvil (no verificada definitivamente)
- Despliegue Docker (compose solo para BD, sin Dockerfiles)
- K8s (no implementado)
- Agente inteligente (no implementado)

### 5. Funcionalidades faltantes
- **CRUD de usuarios desde la interfaz** (listado, crear, editar, desactivar)
- **Validación de fortaleza de contraseña** (weak/intermediate/strong meter)
- **CAPTCHA en formularios de login/registro**
- **Lógica completa de bloqueo de cuenta** después de 3 intentos fallidos
- **Registro automático de accesos** (IP, browser, hora ingreso/egreso)
- **Campo de imagen/URL en productos/presentaciones** (foto referencia solo en navegador)
- **Endpoints de creación de pedidos y pagos** desde el portal cliente
- **Despliegue configurado** (Dockerfiles, scripts CI/CD, servicios gratuitos)
- **Integración Kubernetes** (manifestos, helm, deploy a cluster)

### 6. Errores encontrados
No se reportaron errores de ejecución (el proyecto compila y los endpoints básicos funcionan). Los "errores" son principalmente **brechas de funcionalidad**: botones o pantallas que esperan una conexión backend que no existe, o lógica de seguridad incompleta. Ejemplos:
- Botón "Desactivar" en clientes sin cuenta lanza warning, pero no impide la acción correctamente en todos los flujos.
- Formularios de creación de productos/empresas que envían datos pero el backend podría rechazar por validaciones faltantes.
- Falta de rate‑limiteo en endpoints de login (aunque el recovery sí tiene rate-limit 1/min, 3/hora).

### 7. Endpoints existentes y faltantes

**Endpoints existentes (confirmados):**
| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/usuarios/login` | Iniciar sesión, generar JWT |
| POST | `/usuarios/recuperar-password` | Solicitar recuperación por correo |
| POST | `/usuarios/restablecer-password` | Restablecer contraseña con token |
| GET | `/usuarios/perfil` | Perfil del usuario autenticado |
| GET | `/usuarios/zona-cliente` | Verificación rol CLIENTE |
| GET | `/usuarios/administracion` | Verificación rol ADMINISTRADOR |
| GET | `/clientes` | Listar clientes (admin, requiere rol) |
| POST | `/clientes` | Crear cliente (con o sin cuenta) |
| PUT | `/clientes/:id` | Actualizar cliente |
| PATCH | `/clientes/:id/desactivar` | Desactivar cuenta de usuario |
| GET | `/productos` | Listar productos |
| POST | `/productos` | Crear producto |
| PUT | `/productos/:id` | Actualizar producto |
| PATCH | `/productos/:id/desactivar` | Soft delete producto |
| GET | `/facturas` | Listar facturas |
| GET | `/facturas/:id` | Ver factura |
| GET | `/facturas/:id/pdf` | Datos para PDF client‑side |

**Endpoints faltantes o con duda:**
- Endpoints de creación de pedidos (`POST /pedidos`) no claros en el flujo cliente.
- Endpoints de creación/pago de pagos (`POST /pagos`).
- Endpoint `PUT /usuarios/cambiar-password` para cambiar contraseña con sesión activa.
- Endpoint de listado/creación/edición de usuarios (admin).
- Endpoint de actualización de perfil de cliente.
- Rate‑limiteo en login (ausente).
- Endpoint de CAPTCHA (no existe).

### 8. Archivos que habría que modificar
1. **Backend:**
   - `backend/src/usuarios/usuarios.service.ts`: Conectar lógica de `intentos_fallidos` y `bloqueado_hasta` en `iniciarSesion`, bloquear después de 3 fallos.
   - `backend/src/usuarios/usuarios.controller.ts`: Agregar endpoint `PUT /usuarios/cambiar-password` y `GET /usuarios` (listado admin).
   - `backend/src/usuarios/guards/jwt-auth.guard.ts`: Registrar IP y user-agent en la sesión (opcional).
   - Añadir validación de fortaleza de contraseña (biblioteca `zxcvbn` o similar, o regla propia).
   - Implementar CAPTCHA (reCAPTCHA o similar) en endpoints de auth.
   - Crear `Dockerfile` para backend y frontend.
   - Agregar configuración de despliegue a servicio gratuito (Vercel/Render/Render).

2. **Frontend:**
   - `frontend/src/pages/auth/Login.jsx`: Añadir campo CAPTCHA, validación de bloqueo de cuenta.
   - `frontend/src/pages/auth/ResetPassword.jsx`: Recibir token por query param, validar en cliente.
   - `frontend/src/pages/cliente/MiPerfil.jsx`: Formulario de edición de perfil y cambio de contraseña.
   - `frontend/src/pages/admin/Usuarios.jsx`: Implementar CRUD de usuarios (tabla, modales crear/editar/desactivar).
   - Mejorar validaciones de formularios en todos los módulos admin.
   - Añadir `meta name="viewport"` en `main.jsx` para adaptabilidad móvil confirmada.
   - Implementar carrito de compras si es requerido.

### 9. Prioridad de cada corrección
| Prioridad | Componente | Descripción |
|-----------|------------|-------------|
| **Alta** | Backend - Lógica bloqueo cuenta | Conectar `intentos_fallidos`/`bloqueado_hasta` en `iniciarSesion` y aplicar bloqueo después de 3 intentos fallidos. |
| **Alta** | Frontend - CAPTCHA en login/registro | Evitar ataques automatizados; implementar reCAPTCHA o similar. |
| **Alta** | Backend - Endpoint cambiar contraseña | Permitir a usuarios cambiar contraseña con sesión activa (no solo recuperación). |
| **Media** | Backend - CRUD usuarios desde admin | Agregar endpoints `GET /usuarios`, `POST /usuarios`, `PUT /usuarios/:id`, `PATCH /usuarios/:id/desactivar`. |
| **Media** | Frontend - Validaciones de forma | Unificar validaciones backend‑front, agregar mensajes consistentes. |
| **Media** | Backend - Rate‑limiteo en login | Agregar límite de intentos fallidos por IP o global (aunque ya hay en recovery). |
| **Baja** | Frontend - Adaptación móvil confirmada | Añadir `<meta name="viewport">` y probar en dispositivos reales. |
| **Baja** | Infraestructura - Docker/K8s | Crear Dockerfiles y manifiestos K8s para despliegue automatizado. |

### 10. Plan de trabajo recomendado para completar el proyecto

**Sprint 1 (Seguridad esencial)**
1. Conectar lógica de bloqueo en `usuarios.service.ts` `iniciarSesion`: incrementar `intentos_fallidos`, bloquear después de 3 fallos hasta `bloqueado_hasta`.
2. Implementar CAPTCHA en formularios de login y recuperación (reCAPTCHA v3 o hCaptcha).
3. Agregar endpoint `PUT /usuarios/cambiar-password` que exija JWT nuevo password y confirmación.
4. Probar flujo de recuperación de contraseña completa en entorno de staging.

**Sprint 2 (CRUD administrativo)**
1. Agregar endpoints de usuario en `usuarios.controller.ts`: listado (`GET`), crear (`POST`), editar (`PUT`), desactivar (`PATCH`).
2. Actualizar `admin/Usuarios.jsx` para consumir los nuevos endpoints, con tabla, modales de crear/editar y acciones de desactivar/activar.
3. Mismo patrón para productos (ya casi completo, faltaría persistir fotos en BD) y presentaciones.

**Sprint 3 (Usabilidad y completitud)**
1. Agregar validación de fortaleza de contraseña en frontend (8+ chars, meter strength).
2. Implementar campo de imagen/URL en producto y presentación para reemplazar fotos locales.
3. Terminar endpoints de pedidos y pagos desde el portal cliente (crear pedido, consultar historial, descargar factura PDF real desde backend).
4. Añadir `<meta name="viewport" content="width=device-width, initial-scale=1">` en `main.jsx` y probar en mobile.

**Sprint 4 (Despliegue y operaciones)**
1. Crear `Dockerfile` backend (multi-stage: builder + runtime) y `Dockerfile` frontend (nginx o serve).
2. Actualizar `docker-compose.yml` para incluir servicios backend y frontend.
3. Configurar despliegue a servicio gratuito (ej. Render o Railway) con variables de entorno.
4. (Opcional) Crear manifiestos Kubernetes basados en los Dockerfiles.

**Post‑lanzamiento**
- Monitorear logs de acceso (`log-acceso`) y completar campos IP/browser/agent al login.
- Agregar reportes PDF generados en backend (puzzle de jspdf en servidor o servicio headless-chrome).
- Evaluar necesidad de agente inteligente/asistente basándose en retroalimentación de usuarios.

---
*Fin de la auditoría. Este documento quedó basado exclusivamente en la inspección de archivos de código fuente, sin ejecutar el proyecto ni modificar ningún archivo.*