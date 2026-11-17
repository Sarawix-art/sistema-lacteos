# Spec 001 — Recuperación de contraseña por correo

## Objetivo

Permitir que un usuario activo solicite un enlace de recuperación por correo y
defina una nueva contraseña sin exponer si un correo está registrado.

## Historias de usuario

- **HU-01**: como usuario que olvidó su contraseña, quiero recibir un enlace en
  mi correo para restablecerla.
- **HU-02**: como usuario, quiero que el enlace expire y solo pueda usarse una
  vez para que nadie más lo reutilice.
- **HU-03**: como administrador, quiero que el sistema no revele qué correos
  existen y que limite los envíos para evitar abuso.

## Requisitos funcionales

### RF-01 — Solicitar recuperación

`POST /usuarios/recuperar-password`

- Body: `{ "correo": "usuario@dominio.com" }`.
- Respuesta **siempre** `200`:
  `{ "mensaje": "Si el correo está registrado, recibirás un enlace de recuperación en los próximos minutos." }`.
- Normaliza el correo con `trim().toLowerCase()`.
- Solo genera token si el usuario existe, está `activo` y tiene `password_hash`.
- Límite por usuario: una solicitud cada 60 segundos y máximo 3 por hora.
  Al superar el límite se responde igual, sin enviar correo ni crear token.
- Invalida los tokens pendientes anteriores del usuario.
- Token: 32 bytes aleatorios en base64url. Solo se persiste su hash SHA-256
  (hex) en `recuperacion_password.token_hash`.
- Expiración: `PASSWORD_RESET_TTL_MINUTES` (por defecto 15).
- Envía correo con enlace `${PASSWORD_RESET_URL}?token=<token>` y el token en
  texto plano para facilitar pruebas manuales.
- En desarrollo con Ethereal registra en el log la URL de vista previa del
  mensaje (`nodemailer.getTestMessageUrl`).

### RF-02 — Restablecer contraseña

`POST /usuarios/restablecer-password`

- Body: `{ "token": "<token>", "password": "<nueva>" }`.
- Valida en una transacción con bloqueo `pessimistic_write`:
  - token existente por hash,
  - `usado = false`,
  - `fecha_expiracion > now()`,
  - usuario existente y `activo`.
- Contraseña: mínimo 8 caracteres y máximo 72 bytes (límite de bcrypt).
- Actualiza `password_hash` (bcrypt, costo 10), `intentos_fallidos = 0` y
  `bloqueado_hasta = null`.
- Marca el token como usado e invalida cualquier otro token pendiente.
- Error único: `400 El enlace de recuperación es inválido o ha expirado`.

## Requisitos no funcionales / seguridad

- No revelar existencia de cuentas: mismo estado y mensaje en todos los casos
  de RF-01.
- No registrar tokens crudos en producción; solo en el fallback de desarrollo.
- El token nunca se devuelve en la respuesta HTTP.
- La recuperación no revoca JWT ya emitidos (fuera de alcance).

## Contrato API

### POST /usuarios/recuperar-password

| Campo    | Tipo   | Obligatorio | Validación        |
| -------- | ------ | ----------- | ----------------- |
| `correo` | string | sí          | email válido      |

Respuestas: `200` genérico, `400` body inválido.

### POST /usuarios/restablecer-password

| Campo      | Tipo   | Obligatorio | Validación                 |
| ---------- | ------ | ----------- | -------------------------- |
| `token`    | string | sí          | 32–128 caracteres          |
| `password` | string | sí          | 8–72 caracteres / 72 bytes |

Respuestas: `200 { mensaje: "Contraseña restablecida correctamente" }`,
`400` token inválido/expirado o body inválido.

## Modelo de datos

Tabla existente `recuperacion_password` (PostgreSQL):

```sql
CREATE TABLE recuperacion_password (
  id_recuperacion integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_usuario integer NOT NULL REFERENCES usuario(id_usuario) ON DELETE CASCADE,
  token_hash varchar(255) NOT NULL UNIQUE,
  fecha_creacion timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_expiracion timestamp NOT NULL,
  usado boolean NOT NULL DEFAULT false,
  CONSTRAINT recuperacion_password_check CHECK (fecha_expiracion > fecha_creacion)
);
CREATE INDEX idx_recuperacion_usuario ON recuperacion_password(id_usuario);
```

No hay migraciones en el repo: esta tabla debe existir en cada entorno.

## Variables de entorno

```env
PASSWORD_RESET_URL=http://localhost:5173/restablecer-password
PASSWORD_RESET_TTL_MINUTES=15
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM="Sistema Lacteos <no-reply@example.com>"
```

Sin `SMTP_HOST`, en desarrollo se usa una cuenta temporal de Ethereal.

## Criterios de aceptación

- [ ] Correo registrado y activo: responde 200 y envía un correo con enlace.
- [ ] Correo inexistente o usuario inactivo: responde 200 y no envía correo.
- [ ] Segundo intento dentro de 60 s o cuarto en una hora: responde 200 sin
      enviar ni crear token.
- [ ] Token válido: cambia la contraseña y permite login con la nueva.
- [ ] Token reutilizado, vencido o inexistente: responde 400.
- [ ] Login con la contraseña anterior falla después del cambio.
- [ ] La respuesta HTTP nunca incluye el token.
- [ ] Swagger en `/api/docs` documenta ambos endpoints y permite probarlos.

## Fuera de alcance

- Pantalla de frontend para solicitar/restablecer.
- Revocación de JWT activos.
- Rate limiting por IP.
- Endpoint GET para validar el token antes del formulario.
