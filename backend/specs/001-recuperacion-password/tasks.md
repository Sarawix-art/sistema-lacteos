# Tareas — Recuperación de contraseña

Estado: completadas (verificado con `npm run lint`, `npm run build`,
`npx vitest run src/usuarios/password-recovery.service.spec.ts`,
`npm run test:e2e` y prueba manual en Swagger con Chrome DevTools).

- [x] **T1** Spec, plan y tareas SDD (`specs/001-recuperacion-password/`).
- [x] **T2** Instalar `@nestjs/swagger` y `nodemailer`.
- [x] **T3** Entidad `RecuperacionPassword` y DTOs de login/recuperación.
- [x] **T4** `MailModule`/`MailService` con SMTP + Ethereal de desarrollo.
- [x] **T5** `PasswordRecoveryService` (token, rate limit, reset transaccional).
- [x] **T6** Endpoints `POST /usuarios/recuperar-password` y
      `POST /usuarios/restablecer-password`.
- [x] **T7** Swagger: bootstrap, tags, bearer auth y documentación de DTOs.
- [x] **T8** Tests unitarios y e2e del flujo.
- [x] **T9** Verificación manual con Chrome DevTools sobre `/api/docs`.
- [x] **T10** `.env.example`, `AGENTS.md` y limpieza de datos de prueba.

## Mapa requisitos → tareas

| Requisito | Tareas         |
| --------- | -------------- |
| RF-01     | T3, T4, T5, T6  |
| RF-02     | T3, T5, T6     |
| Swagger   | T7             |
| Pruebas   | T8, T9         |

## Notas de la implementación

- Los tres `POST` de `usuarios` (`login`, `recuperar-password`,
  `restablecer-password`) devuelven `200` explícito (`@HttpCode(HttpStatus.OK)`);
  antes `login` respondía `201`.
- No se creó la tabla: `recuperacion_password` ya existía en Postgres; su DDL
  quedó documentado en `spec.md` para otros entornos.
