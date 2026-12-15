import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module.js';

describe('Usuarios y perfil (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;

  const sufijo = Date.now();
  const correo = `cliente.perfil.${sufijo}@example.com`;
  const password = 'PerfilSeguro123!';
  const ci = `PERFIL${sufijo}`;
  const ciConflicto = `CONF${sufijo}`;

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

  async function login(clave: string) {
    const captcha = await obtenerCaptcha();
    return request(app.getHttpServer())
      .post('/usuarios/login')
      .send({ correo, password: clave, ...captcha });
  }

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    dataSource = app.get(DataSource);

    const captcha = await obtenerCaptcha();
    const registro = await request(app.getHttpServer())
      .post('/usuarios/registro')
      .send({
        nombre: 'Rosa',
        apellido: 'Choque',
        correo,
        password,
        ci,
        telefono: '76543210',
        direccion: 'Calle Perfil #45',
        ...captcha,
      })
      .expect(201);

    idUsuario = registro.body.usuario.id_usuario;
    idCliente = registro.body.cliente.id_cliente;

    const inicio = await login(password);
    expect(inicio.status).toBe(200);
    token = inicio.body.access_token as string;
  }, 60000);

  afterAll(async () => {
    await dataSource.query('DELETE FROM cliente WHERE ci = $1', [
      ciConflicto,
    ]);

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

  it('GET /clientes/mi-perfil exige CLIENTE y devuelve sus propios datos', async () => {
    await request(app.getHttpServer())
      .get('/clientes/mi-perfil')
      .expect(401);

    const respuesta = await request(app.getHttpServer())
      .get('/clientes/mi-perfil')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(respuesta.body.rol).toBe('CLIENTE');
    expect(respuesta.body.cliente.id_cliente).toBe(idCliente);
    expect(respuesta.body.cliente.nombre).toBe('Rosa');
    expect(respuesta.body.cliente.apellido).toBe('Choque');
    expect(respuesta.body.cliente.ci).toBe(ci);
    expect(respuesta.body.usuario.id_usuario).toBe(idUsuario);
    expect(respuesta.body.usuario.correo).toBe(correo);
    expect(JSON.stringify(respuesta.body)).not.toContain('password');
    expect(JSON.stringify(respuesta.body)).not.toContain('password_hash');
  }, 20000);

  it('PATCH /clientes/mi-perfil actualiza solo los campos permitidos y sincroniza el usuario', async () => {
    const actualizacion = await request(app.getHttpServer())
      .patch('/clientes/mi-perfil')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nombre: 'Rosalía',
        apellido: 'Choque Mamani',
        telefono: '70001122',
        direccion: 'Av. Perfil #999',
      })
      .expect(200);

    expect(actualizacion.body.mensaje).toBe(
      'Perfil actualizado correctamente',
    );
    expect(actualizacion.body.cliente.nombre).toBe('Rosalía');
    expect(actualizacion.body.cliente.telefono).toBe('70001122');
    expect(actualizacion.body.cliente.direccion).toBe('Av. Perfil #999');
    expect(actualizacion.body.usuario.nombre).toBe('Rosalía');
    expect(actualizacion.body.usuario.apellido).toBe('Choque Mamani');

    const enBase = await dataSource.query(
      `SELECT c.nombre, c.apellido, c.telefono, c.direccion,
              u.nombre AS u_nombre, u.apellido AS u_apellido
       FROM cliente c INNER JOIN usuario u ON u.id_usuario = c.id_usuario
       WHERE c.id_cliente = $1`,
      [idCliente],
    );

    expect(enBase).toHaveLength(1);
    expect(enBase[0].nombre).toBe('Rosalía');
    expect(enBase[0].u_nombre).toBe('Rosalía');
    expect(enBase[0].u_apellido).toBe('Choque Mamani');
    expect(enBase[0].telefono).toBe('70001122');

    const perfil = await request(app.getHttpServer())
      .get('/clientes/mi-perfil')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(perfil.body.cliente.nombre).toBe('Rosalía');
    expect(perfil.body.usuario.nombre).toBe('Rosalía');
  }, 20000);

  it('PATCH /clientes/mi-perfil rechaza rol, correo y contraseña sin modificar la base', async () => {
    const antes = await dataSource.query(
      `SELECT c.nombre, c.apellido, u.correo, u.password_hash
       FROM cliente c INNER JOIN usuario u ON u.id_usuario = c.id_usuario
       WHERE c.id_cliente = $1`,
      [idCliente],
    );

    const intentos = [
      { rol: 'ADMINISTRADOR' },
      { correo: `otro.${sufijo}@example.com` },
      { password: 'OtraClave123!' },
      { id_cliente: 1 },
      { activo: false },
    ];

    for (const intento of intentos) {
      await request(app.getHttpServer())
        .patch('/clientes/mi-perfil')
        .set('Authorization', `Bearer ${token}`)
        .send(intento)
        .expect(400);
    }

    await request(app.getHttpServer())
      .patch('/clientes/mi-perfil')
      .set('Authorization', `Bearer ${token}`)
      .send({})
      .expect(400);

    const despues = await dataSource.query(
      `SELECT c.nombre, c.apellido, u.correo, u.password_hash
       FROM cliente c INNER JOIN usuario u ON u.id_usuario = c.id_usuario
       WHERE c.id_cliente = $1`,
      [idCliente],
    );

    expect(despues[0]).toEqual(antes[0]);

    const admins = await dataSource.query(
      'SELECT 1 FROM administrador WHERE id_usuario = $1',
      [idUsuario],
    );
    expect(admins).toHaveLength(0);

    // El correo y la contraseña originales siguen funcionando.
    expect((await login(password)).status).toBe(200);
  }, 30000);

  it('PATCH /clientes/mi-perfil rechaza un CI ya registrado por otro cliente', async () => {
    await dataSource.query(
      `INSERT INTO cliente (id_usuario, nombre, apellido, ci)
       VALUES (NULL, 'Cliente', 'Conflicto', $1)`,
      [ciConflicto],
    );

    const respuesta = await request(app.getHttpServer())
      .patch('/clientes/mi-perfil')
      .set('Authorization', `Bearer ${token}`)
      .send({ ci: ciConflicto })
      .expect(409);

    expect(String(respuesta.body.message)).toContain('CI');

    const enBase = await dataSource.query(
      'SELECT ci FROM cliente WHERE id_cliente = $1',
      [idCliente],
    );
    expect(enBase[0].ci).toBe(ci);
  }, 20000);

  it('POST /clientes queda restringido a ADMINISTRADOR', async () => {
    await request(app.getHttpServer())
      .post('/clientes')
      .send({ nombre: 'Sin', apellido: 'Token' })
      .expect(401);

    await request(app.getHttpServer())
      .post('/clientes')
      .set('Authorization', `Bearer ${token}`)
      .send({ nombre: 'Sin', apellido: 'Permiso' })
      .expect(403);
  }, 20000);
});
