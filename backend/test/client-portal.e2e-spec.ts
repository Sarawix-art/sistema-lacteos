import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module.js';

type RegistroRespuesta = {
  usuario: { id_usuario: number };
  cliente: { id_cliente: number };
};

describe('Portal del cliente: pedidos y facturas propias (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;

  const sufijo = Date.now();
  const correoA = `portal.a.${sufijo}@example.com`;
  const correoB = `portal.b.${sufijo}@example.com`;
  const password = 'PortalSeguro123!';

  let idUsuarioA: number | null = null;
  let idClienteA: number | null = null;
  let idUsuarioB: number | null = null;
  let idClienteB: number | null = null;

  let tokenA = '';
  let tokenB = '';

  let idPedidoA: number | null = null;
  let idPedidoB: number | null = null;
  let idFacturaA: number | null = null;
  let idFacturaB: number | null = null;
  let idPresentacion: number | null = null;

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

  function datosRegistro(
    nombre: string,
    correo: string,
    ci: string,
    captcha: { captcha_id: string; captcha_respuesta: string },
  ) {
    return {
      nombre,
      apellido: 'Portal',
      correo,
      password,
      ci,
      telefono: '71234567',
      direccion: 'Av. Portal #123',
      ...captcha,
    };
  }

  async function registrar(
    nombre: string,
    correo: string,
    ci: string,
  ): Promise<RegistroRespuesta> {
    const captcha = await obtenerCaptcha();
    const respuesta = await request(app.getHttpServer())
      .post('/usuarios/registro')
      .send(datosRegistro(nombre, correo, ci, captcha))
      .expect(201);
    return respuesta.body as RegistroRespuesta;
  }

  async function login(correo: string) {
    const captcha = await obtenerCaptcha();
    return request(app.getHttpServer())
      .post('/usuarios/login')
      .send({ correo, password, ...captcha });
  }

  async function crearPedidoConFactura(
    idCliente: number,
    total: string,
    codigo: string,
  ) {
    const [pedido] = await dataSource.query(
      `INSERT INTO pedido (id_cliente, total, estado, observaciones)
       VALUES ($1, $2, 'CONFIRMADO', $3)
       RETURNING id_pedido`,
      [idCliente, total, `Pedido de prueba ${codigo}`],
    );

    await dataSource.query(
      `INSERT INTO pago (id_pedido, fecha_pago, monto, metodo_pago, estado)
       VALUES ($1, NOW(), $2, 'EFECTIVO', 'PAGADO')`,
      [pedido.id_pedido, total],
    );

    const [factura] = await dataSource.query(
      `INSERT INTO factura
         (id_pedido, numero_factura, nit_cliente, razon_social, monto_total, estado)
       VALUES ($1, $2, $3, $4, $5, 'EMITIDA')
       RETURNING id_factura`,
      [
        pedido.id_pedido,
        `FAC-TEST-${sufijo}-${codigo}`,
        `NIT-${codigo}`,
        `Cliente ${codigo}`,
        total,
      ],
    );

    if (idPresentacion) {
      // `subtotal` es una columna generada: no debe incluirse en el INSERT.
      await dataSource.query(
        `INSERT INTO detalle_pedido
           (id_pedido, id_presentacion, cantidad, precio_unitario)
         VALUES ($1, $2, 2, 10.50)`,
        [pedido.id_pedido, idPresentacion],
      );
    }

    return {
      idPedido: pedido.id_pedido as number,
      idFactura: factura.id_factura as number,
    };
  }

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    dataSource = app.get(DataSource);

    const registroA = await registrar(
      'Cliente',
      correoA,
      `CI${sufijo}A`,
    );
    const registroB = await registrar(
      'Cliente',
      correoB,
      `CI${sufijo}B`,
    );

    idUsuarioA = registroA.usuario.id_usuario;
    idClienteA = registroA.cliente.id_cliente;
    idUsuarioB = registroB.usuario.id_usuario;
    idClienteB = registroB.cliente.id_cliente;

    const loginA = await login(correoA);
    expect(loginA.status).toBe(200);
    tokenA = loginA.body.access_token as string;

    const loginB = await login(correoB);
    expect(loginB.status).toBe(200);
    tokenB = loginB.body.access_token as string;

    const presentaciones = await dataSource.query(
      `SELECT id_presentacion
       FROM presentacion
       WHERE activo = true
       ORDER BY id_presentacion
       LIMIT 1`,
    );
    idPresentacion =
      presentaciones.length > 0
        ? (presentaciones[0].id_presentacion as number)
        : null;

    const datosA = await crearPedidoConFactura(idClienteA!, '21.00', 'A');
    const datosB = await crearPedidoConFactura(idClienteB!, '42.00', 'B');

    idPedidoA = datosA.idPedido;
    idFacturaA = datosA.idFactura;
    idPedidoB = datosB.idPedido;
    idFacturaB = datosB.idFactura;
  }, 60000);

  afterAll(async () => {
    const idsClientes = [idClienteA, idClienteB].filter(
      (id): id is number => typeof id === 'number',
    );

    if (idsClientes.length > 0) {
      // Limpia también pedidos huérfanos si beforeAll falló a mitad de ruta.
      const pedidosDeClientes = `SELECT id_pedido FROM pedido WHERE id_cliente = ANY($1)`;

      await dataSource.query(
        `DELETE FROM factura WHERE id_pedido IN (${pedidosDeClientes})`,
        [idsClientes],
      );
      await dataSource.query(
        `DELETE FROM pago WHERE id_pedido IN (${pedidosDeClientes})`,
        [idsClientes],
      );
      await dataSource.query(
        `DELETE FROM detalle_pedido WHERE id_pedido IN (${pedidosDeClientes})`,
        [idsClientes],
      );
      await dataSource.query(
        'DELETE FROM pedido WHERE id_cliente = ANY($1)',
        [idsClientes],
      );
    }

    for (const idUsuario of [idUsuarioA, idUsuarioB]) {
      if (!idUsuario) continue;
      await dataSource.query(
        'DELETE FROM log_acceso WHERE id_usuario = $1',
        [idUsuario],
      );
      await dataSource.query(
        'DELETE FROM cliente WHERE id_usuario = $1',
        [idUsuario],
      );
      await dataSource.query(
        'DELETE FROM usuario WHERE id_usuario = $1',
        [idUsuario],
      );
    }

    await app.close();
  });

  it('exige autenticación y rol CLIENTE en los endpoints propios', async () => {
    await request(app.getHttpServer())
      .get('/pedidos/mis-pedidos')
      .expect(401);

    await request(app.getHttpServer())
      .get('/facturas/mis-facturas')
      .expect(401);

    // Las rutas administrativas siguen cerradas para un CLIENTE.
    await request(app.getHttpServer())
      .get('/pedidos')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/facturas')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(403);
  });

  it('GET /pedidos/mis-pedidos devuelve solo los pedidos del cliente autenticado', async () => {
    const respuesta = await request(app.getHttpServer())
      .get('/pedidos/mis-pedidos')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    expect(Array.isArray(respuesta.body)).toBe(true);
    expect(respuesta.body).toHaveLength(1);

    const pedido = respuesta.body[0];
    expect(pedido.id_pedido).toBe(idPedidoA);
    expect(pedido.id_cliente).toBe(idClienteA);
    expect(pedido.total).toBe(21);
    expect(pedido.factura?.id_factura).toBe(idFacturaA);
    expect(pedido.pago?.estado).toBe('PAGADO');

    if (idPresentacion) {
      expect(pedido.detalles).toHaveLength(1);
      expect(pedido.detalles[0].producto).toBeTruthy();
      expect(pedido.detalles[0].presentacion).toBeTruthy();
      expect(pedido.detalles[0].subtotal).toBe(21);
    }

    const ids = respuesta.body.map(
      (item: { id_pedido: number }) => item.id_pedido,
    );
    expect(ids).not.toContain(idPedidoB);
  }, 20000);

  it('GET /pedidos/mis-pedidos/:id bloquea pedidos ajenos con 404', async () => {
    const propio = await request(app.getHttpServer())
      .get(`/pedidos/mis-pedidos/${idPedidoA}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    expect(propio.body.id_pedido).toBe(idPedidoA);

    await request(app.getHttpServer())
      .get(`/pedidos/mis-pedidos/${idPedidoB}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(404);

    // El cliente B tampoco puede ver el pedido de A.
    await request(app.getHttpServer())
      .get(`/pedidos/mis-pedidos/${idPedidoA}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);
  }, 20000);

  it('GET /facturas/mis-facturas relaciona CLIENTE -> PEDIDO -> FACTURA sin filtrar datos ajenos', async () => {
    const respuesta = await request(app.getHttpServer())
      .get('/facturas/mis-facturas')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    expect(Array.isArray(respuesta.body)).toBe(true);
    expect(respuesta.body).toHaveLength(1);

    const factura = respuesta.body[0];
    expect(factura.id_factura).toBe(idFacturaA);
    expect(factura.id_pedido).toBe(idPedidoA);
    expect(factura.monto_total).toBe(21);
    expect(factura.cliente.id_cliente).toBe(idClienteA);
    expect(factura.pedido.id_cliente).toBe(idClienteA);
    expect(factura.pago?.estado).toBe('PAGADO');
    expect(JSON.stringify(respuesta.body)).not.toContain('FAC-TEST-' + sufijo + '-B');

    const ids = respuesta.body.map(
      (item: { id_factura: number }) => item.id_factura,
    );
    expect(ids).not.toContain(idFacturaB);
  }, 20000);

  it('GET /facturas/mis-facturas/:id solo permite comprobantes propios', async () => {
    const propia = await request(app.getHttpServer())
      .get(`/facturas/mis-facturas/${idFacturaA}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    expect(propia.body.id_factura).toBe(idFacturaA);

    await request(app.getHttpServer())
      .get(`/facturas/mis-facturas/${idFacturaB}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(404);

    await request(app.getHttpServer())
      .get(`/facturas/mis-facturas/${idFacturaA}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);
  }, 20000);

  it('el cliente B solo ve su propio pedido y su propia factura', async () => {
    const pedidos = await request(app.getHttpServer())
      .get('/pedidos/mis-pedidos')
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(200);

    expect(pedidos.body).toHaveLength(1);
    expect(pedidos.body[0].id_pedido).toBe(idPedidoB);

    const facturas = await request(app.getHttpServer())
      .get('/facturas/mis-facturas')
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(200);

    expect(facturas.body).toHaveLength(1);
    expect(facturas.body[0].id_factura).toBe(idFacturaB);
    expect(facturas.body[0].cliente.id_cliente).toBe(idClienteB);
  }, 20000);
});
