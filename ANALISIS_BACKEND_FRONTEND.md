# Análisis del backend para el frontend

**Proyecto:** Sistema Web para la Gestión de Inventario, Ventas y Distribución de Productos Lácteos
**Fecha del análisis:** 17/11/2026
**Alcance:** lectura del código existente en `backend/src`. No se modificó ningún archivo del backend.

---

## 1. Resumen general

- Backend NestJS 12, ESM, TypeORM + PostgreSQL.
- Sin prefijo global: las rutas cuelgan de la raíz (`/productos`, `/pedidos`, ...).
- Autenticación propia con JWT (`Authorization: Bearer <token>`), sin Passport.
- Roles reales del JWT: `ADMINISTRADOR`, `CLIENTE`. También puede existir `SIN_ROL`, pero el login lo rechaza.
- Los cuerpos y respuestas usan `snake_case` y los mensajes están en español.
- No hay CORS habilitado en el backend ni proxy en Vite. El frontend usará un proxy de Vite (`/api` → `http://localhost:3000`), sin tocar el backend.
- No existen endpoints de estadísticas, reportes, PDF ni CRUD de usuarios.
- `synchronize: false`; el esquema se administra fuera del repositorio.

---

## 2. Módulos encontrados

| Módulo | Controlador | Prefijo | Estado real |
|---|---|---|---|
| app | `AppController` | `/` | Solo mensaje de bienvenida |
| health | `DatabaseController` | `/api` | `GET /api/health/db` |
| usuarios | `UsuariosController` | `/usuarios` | Login, recuperación, perfil y rutas de rol |
| productos | `ProductosController` | `/productos` | CRUD parcial (sin hard delete) |
| presentaciones | `PresentacionesController` | `/presentaciones` | CRUD parcial |
| clientes | `ClientesController` | `/clientes` | Listado, búsqueda, alta, edición, baja lógica de cuenta |
| empresas | `EmpresasController` | `/empresas` | Listado, alta, edición, baja lógica |
| agencias | `AgenciasController` | `/agencias` | Listado, alta, edición, baja lógica |
| inventario | `InventarioController` | `/inventario` | Listado, stock bajo, alta, ajustes |
| compras | `ComprasController` | `/compras` | Listado, alta, recepción, anulación |
| pedidos | `PedidosController` | `/pedidos` | Listado, alta, confirmación, cancelación |
| pagos | `PagosController` | `/pagos` | Listado, registro, confirmación, rechazo |
| facturas | `FacturasController` | `/facturas` | Listado, emisión, anulación |
| logs | `LogsController` | `/logs` | Listado y detalle |
| mail | `MailModule` | — | Servicio interno, sin endpoints |

---

## 3. Endpoints reales

### 3.1. Autenticación — `/usuarios`

| Método | Ruta | Rol | Cuerpo / notas |
|---|---|---|---|
| POST | `/usuarios/login` | Público | `{ correo, password }` → `{ mensaje, access_token, usuario: { id_usuario, nombre, apellido, correo, rol } }` |
| POST | `/usuarios/recuperar-password` | Público | `{ correo }` → siempre 200 con mensaje genérico |
| POST | `/usuarios/restablecer-password` | Público | `{ token, password }` (password mínimo 8, máximo 72) |
| GET | `/usuarios/perfil` | Autenticado | Devuelve el payload del JWT: `sub`, `correo`, `rol`, `iat`, `exp` |
| GET | `/usuarios/zona-cliente` | CLIENTE | Solo comprueba acceso |
| GET | `/usuarios/administracion` | ADMINISTRADOR | Solo comprueba acceso |

**No existe** endpoint para listar usuarios, crear usuarios administradores, editar usuarios, cambiar roles ni activar/desactivar usuarios. `crearAdministradorInicial` existe en el servicio pero **no está expuesto** por ningún controlador.

### 3.2. Productos — `/productos`

| Método | Ruta | Rol | Cuerpo |
|---|---|---|---|
| GET | `/productos` | Público | Devuelve solo activos, ordenados por `id_producto` |
| GET | `/productos/:id` | Público | Solo activos |
| POST | `/productos` | ADMINISTRADOR | `{ id_empresa, nombre, categoria, descripcion? }` |
| PUT | `/productos/:id` | ADMINISTRADOR | Todos los campos anteriores opcionales |
| PATCH | `/productos/:id/desactivar` | ADMINISTRADOR | Baja lógica (`activo = false`) |

Entidad: `id_producto`, `id_empresa`, `nombre`, `categoria`, `descripcion`, `activo`, `fecha_registro`.

### 3.3. Presentaciones — `/presentaciones`

| Método | Ruta | Rol | Cuerpo |
|---|---|---|---|
| GET | `/presentaciones` | Público | Incluye `producto`, solo activas |
| GET | `/presentaciones/:id` | Público | Incluye `producto` |
| POST | `/presentaciones` | ADMINISTRADOR | `{ id_producto, nombre_presentacion, contenido, unidad_medida, precio_venta }` |
| PUT | `/presentaciones/:id` | ADMINISTRADOR | Campos opcionales |
| PATCH | `/presentaciones/:id/desactivar` | ADMINISTRADOR | Baja lógica |

Entidad: `id_presentacion`, `id_producto`, `producto`, `nombre_presentacion`, `contenido`, `unidad_medida`, `precio_venta`, `activo`.

### 3.4. Clientes — `/clientes`

| Método | Ruta | Rol | Cuerpo / notas |
|---|---|---|---|
| GET | `/clientes` | ADMINISTRADOR | Lista completa, sin paginación en backend |
| GET | `/clientes/buscar?ci=...` | ADMINISTRADOR | Búsqueda exacta por CI |
| GET | `/clientes/:id` | ADMINISTRADOR | Detalle |
| POST | `/clientes` | **Público** | `{ nombre, apellido, correo?, password?, ci?, telefono?, direccion? }` |
| PUT | `/clientes/:id` | ADMINISTRADOR | `{ nombre?, apellido?, ci?, telefono?, direccion? }` |
| PATCH | `/clientes/:id/desactivar` | ADMINISTRADOR | Desactiva el **usuario** asociado; falla si el cliente no tiene cuenta |

Entidad: `id_cliente`, `id_usuario` (nullable y único), `nombre`, `apellido`, `ci`, `telefono`, `direccion`.
No expone correo, estado activo ni fecha de registro del cliente. La relación con `usuario` no se devuelve.

### 3.5. Empresas — `/empresas`

| Método | Ruta | Rol | Cuerpo |
|---|---|---|---|
| GET | `/empresas` | Público | Solo activas |
| GET | `/empresas/:id` | Público | Solo activas |
| POST | `/empresas` | ADMINISTRADOR | `{ nombre, nit?, telefono?, correo?, direccion? }` |
| PUT | `/empresas/:id` | ADMINISTRADOR | Campos opcionales |
| PATCH | `/empresas/:id/desactivar` | ADMINISTRADOR | Baja lógica |

Entidad: `id_empresa`, `nombre`, `nit`, `telefono`, `correo`, `direccion`, `activo`, `fecha_registro`.

### 3.6. Agencias — `/agencias`

| Método | Ruta | Rol | Cuerpo |
|---|---|---|---|
| GET | `/agencias` | Público | Solo activas |
| GET | `/agencias/:id` | Público | Solo activas |
| POST | `/agencias` | ADMINISTRADOR | `{ nombre, nit?, telefono?, correo?, direccion? }` |
| PUT | `/agencias/:id` | ADMINISTRADOR | Campos opcionales |
| PATCH | `/agencias/:id/desactivar` | ADMINISTRADOR | Baja lógica |

Entidad: `id_agencia`, `nombre`, `nit`, `telefono`, `correo`, `direccion`, `activo`, `fecha_registro`.

### 3.7. Inventario — `/inventario`

| Método | Ruta | Rol | Cuerpo |
|---|---|---|---|
| GET | `/inventario` | ADMINISTRADOR | Incluye `presentacion.producto` |
| GET | `/inventario/stock-bajo` | ADMINISTRADOR | Filtra `cantidad_actual <= stock_minimo` |
| GET | `/inventario/:id` | ADMINISTRADOR | Incluye `presentacion.producto` |
| POST | `/inventario` | ADMINISTRADOR | `{ id_presentacion, cantidad_actual?, stock_minimo? }` (una fila por presentación) |
| PATCH | `/inventario/:id/cantidad` | ADMINISTRADOR | `{ cantidad_actual }` entero ≥ 0 |
| PATCH | `/inventario/:id/stock-minimo` | ADMINISTRADOR | `{ stock_minimo }` entero ≥ 0 |

Entidad: `id_inventario`, `id_presentacion`, `presentacion`, `cantidad_actual`, `stock_minimo`, `fecha_actualizacion`.
No hay eliminación de inventario.

### 3.8. Compras — `/compras`

Todo el controlador exige `ADMINISTRADOR`.

| Método | Ruta | Cuerpo / notas |
|---|---|---|
| GET | `/compras` | Incluye `detalles[].presentacion.producto` |
| GET | `/compras/:id` | Detalle completo |
| POST | `/compras` | `{ id_empresa, id_agencia?, observaciones?, detalles: [{ id_presentacion, cantidad, costo_unitario }] }` |
| PATCH | `/compras/:id/recibir` | Solo desde `PENDIENTE`; suma al inventario |
| PATCH | `/compras/:id/anular` | Solo desde `PENDIENTE` |

Entidad compra: `id_compra`, `id_empresa`, `id_agencia`, `fecha_compra`, `total`, `estado`, `observaciones`, `detalles`.
Detalle: `id_detalle_compra`, `id_compra`, `id_presentacion`, `presentacion`, `cantidad`, `costo_unitario`, `subtotal`.
Estados reales: `PENDIENTE`, `RECIBIDA`, `ANULADA`.

### 3.9. Pedidos — `/pedidos`

Todo el controlador exige `ADMINISTRADOR` (incluido `GET`). El rol `CLIENTE` **no puede** listar ni consultar pedidos.

| Método | Ruta | Cuerpo / notas |
|---|---|---|
| GET | `/pedidos` | Devuelve pedidos con `detalles`, pero sin relaciones de cliente/producto |
| GET | `/pedidos/:id` | Pedido + detalles |
| POST | `/pedidos` | `{ id_cliente, observaciones?, detalles: [{ id_presentacion, cantidad }] }` |
| PATCH | `/pedidos/:id/confirmar` | Solo `PENDIENTE`; valida y descuenta inventario |
| PATCH | `/pedidos/:id/cancelar` | Solo `PENDIENTE` |

Entidad pedido: `id_pedido`, `id_cliente`, `fecha_pedido`, `total`, `estado`, `observaciones`, `detalles`.
Detalle: `id_detalle_pedido`, `id_pedido`, `id_presentacion`, `cantidad`, `precio_unitario`, `subtotal`.
Estados reales: `PENDIENTE`, `CONFIRMADO`, `CANCELADO`. La facturación también acepta `ENTREGADO`, pero ningún endpoint establece ese estado.

### 3.10. Pagos — `/pagos`

Todo el controlador exige `ADMINISTRADOR`.

| Método | Ruta | Cuerpo / notas |
|---|---|---|
| GET | `/pagos` | Lista |
| GET | `/pagos/:id` | Detalle |
| POST | `/pagos` | `{ id_pedido, metodo_pago }`; solo pedidos `CONFIRMADO`; un pago por pedido |
| PATCH | `/pagos/:id/confirmar` | Solo `PENDIENTE` → `PAGADO` |
| PATCH | `/pagos/:id/rechazar` | Solo `PENDIENTE` → `RECHAZADO` |

Métodos permitidos: `EFECTIVO`, `TRANSFERENCIA`, `TARJETA`, `OTRO`.
Estados: `PENDIENTE`, `PAGADO`, `RECHAZADO`.

### 3.11. Facturas — `/facturas`

Todo el controlador exige `ADMINISTRADOR`.

| Método | Ruta | Cuerpo / notas |
|---|---|---|
| GET | `/facturas` | Lista |
| GET | `/facturas/:id` | Detalle |
| POST | `/facturas` | `{ id_pedido, nit_cliente?, razon_social }`; exige pedido `CONFIRMADO`/`ENTREGADO`, pago `PAGADO` y sin factura previa |
| PATCH | `/facturas/:id/anular` | Pasa a `ANULADA` |

Entidad: `id_factura`, `id_pedido`, `numero_factura`, `fecha_emision`, `nit_cliente`, `razon_social`, `monto_total`, `estado`.
Estados: `EMITIDA`, `ANULADA`.
No incluye líneas de detalle ni datos del cliente; el frontend los obtiene cruzando `id_pedido`.

### 3.12. Logs — `/logs`

Todo el controlador exige `ADMINISTRADOR`.

| Método | Ruta | Notas |
|---|---|---|
| GET | `/logs` | Lista ordenada por `fecha_hora` DESC |
| GET | `/logs/:id` | Detalle |

Entidad: `id_log`, `id_usuario`, `ip`, `evento`, `browser`, `fecha_hora`.
Eventos: `INGRESO`, `SALIDA`, `FALLO_LOGIN`. No incluye nombre de usuario.
`LogsService.registrar` no es invocado por el login ni por ningún controlador, por lo que la tabla puede estar vacía.

### 3.13. Utilidades

| Método | Ruta | Notas |
|---|---|---|
| GET | `/` | Mensaje de bienvenida |
| GET | `/api/health/db` | Comprueba conexión con PostgreSQL |

---

## 4. Relaciones entre entidades

```
empresa 1 ─── N producto
producto 1 ─── N presentacion
presentacion 1 ─── 1 inventario
presentacion 1 ─── N detalle_pedido
presentacion 1 ─── N detalle_compra
usuario 1 ─── 0..1 cliente
cliente 1 ─── N pedido
pedido 1 ─── N detalle_pedido
pedido 1 ─── 1 pago
pedido 1 ─── 1 factura
compra 1 ─── N detalle_compra
empresa 1 ─── N compra
agencia 0..1 ─── N compra
usuario 1 ─── N log_acceso
usuario 1 ─── N recuperacion_password
```

---

## 5. Reglas de negocio relevantes para la interfaz

1. **Pedido**: al crearse queda `PENDIENTE` y toma los precios de `presentacion.precio_venta`; el cliente no envía precios.
2. **Confirmar pedido**: descuenta inventario y exige stock suficiente. Si no existe fila de inventario para una presentación, falla.
3. **Cancelar pedido**: solo `PENDIENTE`.
4. **Pago**: solo para pedidos `CONFIRMADO`, uno por pedido, y queda `PENDIENTE` hasta confirmarlo.
5. **Factura**: exige pedido `CONFIRMADO` o `ENTREGADO`, pago en estado `PAGADO` y que no exista factura previa.
6. **Compra**: al recibirse incrementa inventario; solo `PENDIENTE` puede recibirse o anularse.
7. **Baja lógica**: productos, presentaciones, empresas y agencias usan `PATCH :id/desactivar`. Clientes desactiva el usuario asociado.
8. **ListView**: las listas de productos, presentaciones, empresas y agencias solo devuelven activos, por lo que el frontend no puede mostrar inactivos.

---

## 6. Roles y permisos

| Recurso | Público | CLIENTE | ADMINISTRADOR |
|---|---|---|---|
| Login / recuperación / restablecimiento | Sí | — | — |
| Perfil JWT | — | Sí | Sí |
| Productos / presentaciones / empresas / agencias (lectura) | Sí | Sí | Sí |
| Altas y ediciones de catálogos | — | — | Sí |
| Clientes | Alta pública | — | Listado, edición, baja |
| Inventario | — | — | Sí |
| Compras | — | — | Sí |
| Pedidos | — | — | Sí |
| Pagos | — | — | Sí |
| Facturas | — | — | Sí |
| Logs | — | — | Sí |

El frontend protege rutas por rol, pero el backend es la autoridad final.

---

## 7. Funcionalidades del pedido que NO tienen soporte actual en el backend

Estas funciones se mostrarán como **no disponibles** o se resolverán solo del lado del cliente, sin inventar endpoints:

1. **CRUD de usuarios**: no hay `GET/POST/PUT/PATCH` de usuarios, ni asignación de roles, ni activación/desactivación.
2. **Panel del cliente con datos propios**: no existen endpoints para que un `CLIENTE` consulte sus pedidos, sus facturas, su cliente asociado ni edite su perfil. `GET /pedidos` y `GET /facturas` son exclusivos del administrador.
3. **Estadísticas y reportes**: no hay endpoints agregados. El frontend puede calcularlos cruzando los listados existentes (pedidos, compras, clientes, facturas, productos, presentaciones, inventario, pagos).
4. **PDF de facturas**: no hay generación ni almacenamiento de PDF. Se implementará generación descargable en el navegador con `jsPDF` y vista imprimible, a partir de los datos reales de factura + pedido + cliente + presentaciones.
5. **Paginación, búsqueda y filtros del servidor**: no existen parámetros de consulta. Todo se filtra y pagina en el cliente.
6. **Historial de pedidos por cliente**: se puede mostrar solo al administrador cruzando `GET /pedidos` con `id_cliente`; un cliente no puede consultarlo.
7. **Datos de contacto del cliente con cuenta**: `GET /clientes` no devuelve el correo del usuario asociado. No se puede mostrar sin un endpoint adicional.
8. **Nombre de usuario en logs**: `GET /logs` solo devuelve `id_usuario`; no hay endpoint para resolver el nombre.
9. **Estado activo/inactivo de clientes**: no se devuelve `activo`; solo se infiere si `id_usuario` es nulo.
10. **Estado de cuenta de usuario (bloqueo, intentos fallidos)**: no expuesto.
11. **Cambio de contraseña autenticado**: no existe; sí existe el flujo de recuperación por correo.
12. **Configuración editable desde la interfaz**: no existe endpoint; la configuración vive en `.env` del backend.

---

## 8. Propuestas compatibles (sin modificar el backend ahora)

- Proxy `/api` en Vite para evitar CORS.
- Cálculo de dashboard y reportes en el cliente a partir de listados reales, indicando la fuente y sin cifras ficticias.
- PDF de factura generado en el navegador desde datos reales.
- Filtros, búsqueda y paginación en cliente.
- Panel del cliente con estados informativos claros y acceso al flujo real de recuperación de contraseña.

### Endpoints que se recomendaría agregar al backend en una fase posterior

- `GET /clientes/mi-perfil` (rol CLIENTE)
- `GET /pedidos/mis-pedidos` (rol CLIENTE)
- `GET /facturas/mis-facturas` (rol CLIENTE)
- `PATCH /clientes/mi-perfil` (rol CLIENTE, campos permitidos)
- CRUD administrativo de usuarios y roles
- `GET /reportes/...` o parámetros de fecha/estado en los listados
- `GET /logs` con datos del usuario
- Endpoint de cambio de contraseña autenticado

Cualquiera de estos cambios requiere autorización expresa antes de tocar el backend.

---

## 9. Formularios y campos que usará el frontend

### Login
`correo`, `password`.

### Recuperación
`correo`.

### Restablecimiento
`token` (desde la URL), `password`, confirmación local.

### Producto
`id_empresa` (select), `nombre`, `categoria`, `descripcion`.

### Presentación
`id_producto` (select), `nombre_presentacion`, `contenido`, `unidad_medida`, `precio_venta`.

### Cliente
Alta: `nombre`, `apellido`, `ci`, `telefono`, `direccion`, y opcionalmente `correo` + `password` (juntos).
Edición: `nombre`, `apellido`, `ci`, `telefono`, `direccion`.

### Empresa / Agencia
`nombre`, `nit`, `telefono`, `correo`, `direccion`.

### Inventario
Alta: `id_presentacion` (select), `cantidad_actual`, `stock_minimo`.
Ajustes: `cantidad_actual` o `stock_minimo`.

### Compra
`id_empresa` (select), `id_agencia` (select opcional), `observaciones`, líneas `{ id_presentacion, cantidad, costo_unitario }`.

### Pedido
`id_cliente` (búsqueda/selección), `observaciones`, líneas `{ id_presentacion, cantidad }`. El precio y total se calculan en backend.

### Pago
`id_pedido`, `metodo_pago`.

### Factura
`id_pedido`, `nit_cliente`, `razon_social`.

### Logs / filtros
`evento`, `id_usuario`, `ip`, `browser`, rango de fechas.

---

## 10. Conclusión

El backend cubre el ciclo operativo completo (catálogo → compras → inventario → pedidos → pagos → facturas) para el rol administrador. El frontend puede implementar todos esos módulos con datos reales. Las carencias se concentran en usuarios, panel del cliente, reportes del servidor y PDF; se resolverán en el cliente cuando sea seguro y se documentarán como limitaciones cuando no lo sea.
