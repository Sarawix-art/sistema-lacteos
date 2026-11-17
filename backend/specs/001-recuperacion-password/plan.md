# Plan técnico — Recuperación de contraseña

## Decisiones

- **Sin DDL nuevo**: se reutiliza la tabla existente `recuperacion_password`
  (identity `ALWAYS`, unique `token_hash`, FK con `ON DELETE CASCADE`).
- **Token opaco**: 32 bytes `randomBytes` en base64url; en base solo SHA-256.
- **Correo**: Nodemailer. SMTP real si existe `SMTP_HOST`; en desarrollo se
  crea una cuenta Ethereal automáticamente y se registra la URL de vista previa.
- **Sin ValidationPipe global**: los `@Body()` existentes usan tipos inline y
  `whitelist` podría vaciarlos. Los DTO nuevos se validan con un pipe local.
- **Swagger**: `@nestjs/swagger` 12, UI en `/api/docs`, tags en todos los
  controladores y DTOs completos para login/recuperación.
- **Rate limit sin dependencias**: consultas sobre `recuperacion_password`.

## Archivos

### Nuevos

- `src/usuarios/entities/recuperacion-password.entity.ts`
- `src/usuarios/dto/login.dto.ts`
- `src/usuarios/dto/recuperar-password.dto.ts`
- `src/usuarios/dto/restablecer-password.dto.ts`
- `src/usuarios/password-recovery.service.ts`
- `src/mail/mail.module.ts`
- `src/mail/mail.service.ts`
- `test/password-reset.e2e-spec.ts`
- `src/usuarios/password-recovery.service.spec.ts`
- `.env.example`

### Modificados

- `src/usuarios/usuarios.module.ts`
- `src/usuarios/usuarios.controller.ts`
- `src/main.ts`
- `src/*/*.controller.ts` (`@ApiTags` y decoradores de documentación)
- `package.json`, `package-lock.json`
- `AGENTS.md`

## Flujo de solicitud

1. Validar y normalizar el correo.
2. Buscar usuario activo. Si no existe, devolver el mensaje genérico.
3. Verificar ventana de rate limit; si falla, devolver el mensaje genérico.
4. Marcar tokens pendientes como usados.
5. Generar token, calcular hash y expiración.
6. Guardar fila; enviar correo.
7. Si el envío falla: registrar el error, marcar el token como usado y devolver
   igualmente el mensaje genérico.

## Flujo de restablecimiento

1. Calcular hash SHA-256 del token recibido.
2. Calcular hash bcrypt de la nueva contraseña (fuera de la transacción).
3. En transacción: buscar token con lock, validar estado/fechas, buscar usuario.
4. Actualizar `password_hash`, `intentos_fallidos`, `bloqueado_hasta`.
5. Marcar token actual y los restantes como usados.
6. Devolver mensaje de éxito.

## Riesgos

- Ethereal depende de red y la cuenta es efímera.
- La tabla debe existir en cada entorno (documentada en `spec.md`).
- El rate limit es por usuario; no protege contra correos distintos desde una IP.
- `npm test` ya falla en los specs scaffold; solo se ejecutarán los nuevos.
