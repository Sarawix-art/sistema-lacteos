import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module.js';
import { MailService } from '../src/mail/mail.service.js';

const MENSAJE_GENERICO =
  'Si el correo está registrado, recibirás un enlace de recuperación en los próximos minutos.';

describe('Recuperación de contraseña (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let idUsuario: number;

  const correo = `reset.e2e.${Date.now()}@example.com`;
  const passwordOriginal = 'ClaveOriginal123!';
  const passwordNueva = 'ClaveNueva456!';

  async function obtenerCaptcha() {
    const respuesta = await request(app.getHttpServer())
      .get('/usuarios/captcha')
      .expect(200);
    const base64 = String(respuesta.body.imagen).split(',')[1];
    const svg = Buffer.from(base64, 'base64').toString('utf8');
    const coincidencia = svg.match(/<text[^>]*>([^<]+)<\/text>/);
    const expresion = coincidencia?.[1] ?? '';
    const partes = expresion.match(/^(\d+)\s*([+-])\s*(\d+)/);

    if (!partes) {
      throw new Error('No se pudo interpretar el CAPTCHA de prueba');
    }

    const respuestaCaptcha =
      partes[2] === '+'
        ? Number(partes[1]) + Number(partes[3])
        : Number(partes[1]) - Number(partes[3]);

    return {
      captcha_id: respuesta.body.captcha_id as string,
      captcha_respuesta: String(respuestaCaptcha),
    };
  }

  async function loginConCaptcha(correoLogin: string, password: string) {
    const captcha = await obtenerCaptcha();
    return request(app.getHttpServer())
      .post('/usuarios/login')
      .send({ correo: correoLogin, password, ...captcha });
  }

  const correosEnviados: { correo: string; resetUrl: string }[] = [];

  const mailServiceFalso = {
    sendPasswordResetEmail: vi.fn(
      async (datos: { correo: string; resetUrl: string }) => {
        correosEnviados.push({
          correo: datos.correo,
          resetUrl: datos.resetUrl,
        });
      },
    ),
  };

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(MailService)
      .useValue(mailServiceFalso)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    dataSource = app.get(DataSource);

    const passwordHash = await bcrypt.hash(passwordOriginal, 10);

    const usuarios = await dataSource.query(
      `INSERT INTO usuario (nombre, apellido, correo, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id_usuario`,
      ['Prueba', 'Recuperación', correo, passwordHash],
    );

    idUsuario = usuarios[0].id_usuario;

    await dataSource.query(
      `INSERT INTO cliente (id_usuario, nombre, apellido)
       VALUES ($1, $2, $3)`,
      [idUsuario, 'Prueba', 'Recuperación'],
    );
  });

  afterAll(async () => {
    if (idUsuario) {
      await dataSource.query('DELETE FROM cliente WHERE id_usuario = $1', [
        idUsuario,
      ]);
      await dataSource.query('DELETE FROM usuario WHERE id_usuario = $1', [
        idUsuario,
      ]);
    }

    await app.close();
  });

  it('responde 200 sin enviar correo cuando el correo no existe', async () => {
    const respuesta = await request(app.getHttpServer())
      .post('/usuarios/recuperar-password')
      .send({ correo: 'no-existe@example.com' })
      .expect(200);

    expect(respuesta.body.mensaje).toBe(MENSAJE_GENERICO);
    expect(correosEnviados).toHaveLength(0);
  });

  it('envía el correo con el enlace y guarda el token hasheado', async () => {
    const respuesta = await request(app.getHttpServer())
      .post('/usuarios/recuperar-password')
      .send({ correo })
      .expect(200);

    expect(respuesta.body.mensaje).toBe(MENSAJE_GENERICO);
    expect(correosEnviados).toHaveLength(1);
    expect(correosEnviados[0].correo).toBe(correo);

    const token = new URL(correosEnviados[0].resetUrl).searchParams.get(
      'token',
    );
    expect(token).toBeTruthy();

    const registros = await dataSource.query(
      `SELECT token_hash, usado FROM recuperacion_password
       WHERE id_usuario = $1 ORDER BY id_recuperacion DESC LIMIT 1`,
      [idUsuario],
    );

    expect(registros).toHaveLength(1);
    expect(registros[0].token_hash).toMatch(/^[a-f0-9]{64}$/);
    expect(registros[0].token_hash).not.toBe(token);
    expect(registros[0].usado).toBe(false);
  });

  it('no envía un segundo correo dentro del mismo minuto', async () => {
    await request(app.getHttpServer())
      .post('/usuarios/recuperar-password')
      .send({ correo })
      .expect(200);

    expect(correosEnviados).toHaveLength(1);
  });

  it('rechaza un token inexistente', async () => {
    const respuesta = await request(app.getHttpServer())
      .post('/usuarios/restablecer-password')
      .send({
        token: 'a'.repeat(43),
        password: passwordNueva,
      })
      .expect(400);

    expect(respuesta.body.message).toBe(
      'El enlace de recuperación es inválido o ha expirado',
    );
  });

  it('restablece la contraseña y permite iniciar sesión con la nueva', async () => {
    const token = new URL(correosEnviados[0].resetUrl).searchParams.get(
      'token',
    );

    const respuesta = await request(app.getHttpServer())
      .post('/usuarios/restablecer-password')
      .send({ token, password: passwordNueva })
      .expect(200);

    expect(respuesta.body.mensaje).toBe(
      'Contraseña restablecida correctamente',
    );

    const loginNuevo = await loginConCaptcha(correo, passwordNueva);
    expect(loginNuevo.status).toBe(200);
    expect(loginNuevo.body.access_token).toBeTruthy();
    expect(loginNuevo.body.usuario.rol).toBe('CLIENTE');

    const loginAnterior = await loginConCaptcha(correo, passwordOriginal);
    expect(loginAnterior.status).toBe(401);
  });

  it('no permite reutilizar el token', async () => {
    const token = new URL(correosEnviados[0].resetUrl).searchParams.get(
      'token',
    );

    const respuesta = await request(app.getHttpServer())
      .post('/usuarios/restablecer-password')
      .send({ token, password: 'OtraClave789!' })
      .expect(400);

    expect(respuesta.body.message).toBe(
      'El enlace de recuperación es inválido o ha expirado',
    );
  });

  it('rechaza contraseñas demasiado cortas', async () => {
    await request(app.getHttpServer())
      .post('/usuarios/restablecer-password')
      .send({ token: 'a'.repeat(43), password: 'corta' })
      .expect(400);
  });

  it('rechaza contraseñas débiles sin carácter especial', async () => {
    await request(app.getHttpServer())
      .post('/usuarios/restablecer-password')
      .send({ token: 'a'.repeat(43), password: 'SinEspecial123' })
      .expect(400);
  });
});
