import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module.js';

describe('Registro y seguridad (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;

  const sufijo = Date.now();
  const correo = `cliente.seguridad.${sufijo}@example.com`;
  const password = 'ClienteSeguro123!';
  const passwordNueva = 'ClienteNueva456!';

  let idUsuario: number | null = null;
  let idCliente: number | null = null;
  let token = '';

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

    const resultado =
      partes[2] === '+'
        ? Number(partes[1]) + Number(partes[3])
        : Number(partes[1]) - Number(partes[3]);

    return {
      captcha_id: respuesta.body.captcha_id as string,
      captcha_respuesta: String(resultado),
    };
  }

  function datosRegistro(captcha: {
    captcha_id: string;
    captcha_respuesta: string;
  }) {
    return {
      nombre: 'Laura',
      apellido: 'Mamani',
      correo,
      password,
      ci: `CI${sufijo}`,
      telefono: '71234567',
      direccion: 'Av. América #123',
      rol: 'ADMINISTRADOR',
      ...captcha,
    };
  }

  async function login(correoLogin: string, clave: string) {
    const captcha = await obtenerCaptcha();
    const respuesta = await request(app.getHttpServer())
      .post('/usuarios/login')
      .send({ correo: correoLogin, password: clave, ...captcha });
    return respuesta;
  }

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    dataSource = app.get(DataSource);
  });

  afterAll(async () => {
    if (idUsuario) {
      await dataSource.query('DELETE FROM log_acceso WHERE id_usuario = $1', [
        idUsuario,
      ]);
      await dataSource.query('DELETE FROM cliente WHERE id_usuario = $1', [
        idUsuario,
      ]);
      await dataSource.query('DELETE FROM usuario WHERE id_usuario = $1', [
        idUsuario,
      ]);
    }

    await app.close();
  });

  it(
    'registro público: rechaza CAPTCHA ausente y contraseña débil',
    async () => {
      const sinCaptcha = await request(app.getHttpServer())
        .get('/usuarios/captcha')
        .expect(200);
      expect(sinCaptcha.body.captcha_id).toBeTruthy();

      await request(app.getHttpServer())
        .post('/usuarios/registro')
        .send({ ...datosRegistro({ captcha_id: '', captcha_respuesta: '' }) })
        .expect(400);

      const captcha = await obtenerCaptcha();
      const debil = await request(app.getHttpServer())
        .post('/usuarios/registro')
        .send({
          ...datosRegistro(captcha),
          password: 'debil123',
        })
        .expect(400);

      expect(String(debil.body.message)).toContain('débil');
    },
    20000,
  );

  it(
    'registro público: crea usuario + cliente + rol CLIENTE sin permitir ADMINISTRADOR',
    async () => {
      const captcha = await obtenerCaptcha();
      const respuesta = await request(app.getHttpServer())
        .post('/usuarios/registro')
        .send(datosRegistro(captcha))
        .expect(201);

      expect(respuesta.body.usuario.rol).toBe('CLIENTE');
      expect(respuesta.body.usuario.correo).toBe(correo);
      expect(respuesta.body.cliente.ci).toBe(`CI${sufijo}`);
      expect(respuesta.body).not.toHaveProperty('password');
      expect(JSON.stringify(respuesta.body)).not.toContain('password_hash');
      expect(JSON.stringify(respuesta.body)).not.toContain(password);

      idUsuario = respuesta.body.usuario.id_usuario;
      idCliente = respuesta.body.cliente.id_cliente;

      const usuarios = await dataSource.query(
        'SELECT password_hash FROM usuario WHERE id_usuario = $1',
        [idUsuario],
      );
      expect(usuarios).toHaveLength(1);
      expect(usuarios[0].password_hash).toMatch(/^\$2[aby]\$12\$/);
      expect(usuarios[0].password_hash).not.toBe(password);

      const clientes = await dataSource.query(
        'SELECT id_cliente FROM cliente WHERE id_usuario = $1',
        [idUsuario],
      );
      expect(clientes).toHaveLength(1);
      expect(clientes[0].id_cliente).toBe(idCliente);

      const admins = await dataSource.query(
        'SELECT 1 FROM administrador WHERE id_usuario = $1',
        [idUsuario],
      );
      expect(admins).toHaveLength(0);

      // Duplicado de correo
      const captcha2 = await obtenerCaptcha();
      await request(app.getHttpServer())
        .post('/usuarios/registro')
        .send(datosRegistro(captcha2))
        .expect(409);
    },
    20000,
  );

  it(
    'login: exige CAPTCHA real, registra INGRESO y no devuelve hash',
    async () => {
      await request(app.getHttpServer())
        .post('/usuarios/login')
        .send({ correo, password })
        .expect(400);

      const captchaMalo = await obtenerCaptcha();
      await request(app.getHttpServer())
        .post('/usuarios/login')
        .send({
          correo,
          password,
          captcha_id: captchaMalo.captcha_id,
          captcha_respuesta: '99999',
        })
        .expect(400);

      // El desafío consumido no puede reutilizarse aunque la respuesta sea correcta.
      await request(app.getHttpServer())
        .post('/usuarios/login')
        .send({
          correo,
          password,
          captcha_id: captchaMalo.captcha_id,
          captcha_respuesta: captchaMalo.captcha_respuesta,
        })
        .expect(400);

      const respuesta = await login(correo, password);
      expect(respuesta.status).toBe(200);
      token = respuesta.body.access_token;
      expect(token).toBeTruthy();
      expect(respuesta.body.usuario.rol).toBe('CLIENTE');
      expect(JSON.stringify(respuesta.body)).not.toContain('password_hash');

      const logs = await dataSource.query(
        `SELECT id_usuario, ip, evento, browser, fecha_hora
         FROM log_acceso WHERE id_usuario = $1 AND evento = 'INGRESO'`,
        [idUsuario],
      );
      expect(logs.length).toBeGreaterThanOrEqual(1);
      expect(logs[0].ip).toBeTruthy();
      expect(logs[0].browser).toBeTruthy();
      expect(logs[0].fecha_hora).toBeTruthy();
    },
    20000,
  );

  it(
    'cambio de contraseña autenticado valida actual y fortaleza, y usa bcrypt 12',
    async () => {
      const hashAnterior = (
        await dataSource.query(
          'SELECT password_hash FROM usuario WHERE id_usuario = $1',
          [idUsuario],
        )
      )[0].password_hash;

      await request(app.getHttpServer())
        .patch('/usuarios/cambiar-password')
        .send({
          password_actual: 'Incorrecta123!',
          password_nueva: passwordNueva,
        })
        .expect(401);

      await request(app.getHttpServer())
        .patch('/usuarios/cambiar-password')
        .set('Authorization', `Bearer ${token}`)
        .send({
          password_actual: 'Incorrecta123!',
          password_nueva: passwordNueva,
        })
        .expect(400);

      await request(app.getHttpServer())
        .patch('/usuarios/cambiar-password')
        .set('Authorization', `Bearer ${token}`)
        .send({
          password_actual: password,
          password_nueva: 'sinextras123',
        })
        .expect(400);

      await request(app.getHttpServer())
        .patch('/usuarios/cambiar-password')
        .set('Authorization', `Bearer ${token}`)
        .send({
          password_actual: password,
          password_nueva: password,
        })
        .expect(400);

      const cambio = await request(app.getHttpServer())
        .patch('/usuarios/cambiar-password')
        .set('Authorization', `Bearer ${token}`)
        .send({
          password_actual: password,
          password_nueva: passwordNueva,
        })
        .expect(200);

      expect(cambio.body.mensaje).toBe(
        'Contraseña actualizada correctamente',
      );

      const hashNuevo = (
        await dataSource.query(
          'SELECT password_hash FROM usuario WHERE id_usuario = $1',
          [idUsuario],
        )
      )[0].password_hash;

      expect(hashNuevo).not.toBe(hashAnterior);
      expect(hashNuevo).toMatch(/^\$2[aby]\$12\$/);

      expect((await login(correo, password)).status).toBe(401);
      expect((await login(correo, passwordNueva)).status).toBe(200);

      const estado = (
        await dataSource.query(
          'SELECT intentos_fallidos, bloqueado_hasta FROM usuario WHERE id_usuario = $1',
          [idUsuario],
        )
      )[0];
      expect(estado.intentos_fallidos).toBe(0);
      expect(estado.bloqueado_hasta).toBeNull();
    },
    30000,
  );

  it(
    'bloqueo tras 3 intentos fallidos y bloqueo verificado en backend',
    async () => {
      expect((await login(correo, 'MalaClave123!')).status).toBe(401);
      expect((await login(correo, 'MalaClave123!')).status).toBe(401);
      expect((await login(correo, 'MalaClave123!')).status).toBe(423);

      // Incluso con la contraseña correcta, la cuenta sigue bloqueada.
      const bloqueado = await login(correo, passwordNueva);
      expect(bloqueado.status).toBe(423);
      expect(bloqueado.body.mensaje).toContain('bloqueada');

      const estado = (
        await dataSource.query(
          'SELECT intentos_fallidos, bloqueado_hasta FROM usuario WHERE id_usuario = $1',
          [idUsuario],
        )
      )[0];
      expect(estado.intentos_fallidos).toBe(3);
      expect(new Date(estado.bloqueado_hasta).getTime()).toBeGreaterThan(
        Date.now(),
      );

      const fallos = await dataSource.query(
        `SELECT COUNT(*)::int AS total FROM log_acceso
         WHERE id_usuario = $1 AND evento = 'FALLO_LOGIN'`,
        [idUsuario],
      );
      expect(fallos[0].total).toBeGreaterThanOrEqual(3);
    },
    30000,
  );

  it(
    'logout registra SALIDA en PostgreSQL',
    async () => {
      const respuesta = await request(app.getHttpServer())
        .post('/usuarios/logout')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(respuesta.body.mensaje).toBe('Sesión cerrada correctamente');

      const logs = await dataSource.query(
        `SELECT ip, browser, fecha_hora FROM log_acceso
         WHERE id_usuario = $1 AND evento = 'SALIDA'`,
        [idUsuario],
      );
      expect(logs).toHaveLength(1);
      expect(logs[0].ip).toBeTruthy();
      expect(logs[0].browser).toBeTruthy();
    },
    20000,
  );
});
