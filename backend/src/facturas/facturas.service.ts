
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';

import { DataSource, In } from 'typeorm';
import { randomUUID } from 'node:crypto';

import { Factura } from './entities/factura.entity.js';
import { Pedido } from '../pedidos/entities/pedido.entity.js';
import { DetallePedido } from '../pedidos/entities/detalle-pedido.entity.js';
import { Cliente } from '../clientes/entities/cliente.entity.js';
import { Presentacion } from '../presentaciones/entities/presentacion.entity.js';
import { Pago } from '../pagos/entities/pago.entity.js';

@Injectable()
export class FacturasService {
  constructor(
    private readonly dataSource: DataSource,
  ) {}

  // LISTAR FACTURAS
  async listar() {
    return this.dataSource.getRepository(Factura).find({
      order: { id_factura: 'DESC' },
    });
  }

  // BUSCAR FACTURA POR ID
  async buscarPorId(id: number) {
    const factura = await this.dataSource
      .getRepository(Factura)
      .findOne({
        where: { id_factura: id },
      });

    if (!factura) {
      throw new NotFoundException(
        'Factura no encontrada',
      );
    }

    return factura;
  }

  // FACTURAS DEL CLIENTE AUTENTICADO (CLIENTE -> PEDIDO -> FACTURA)
  async misFacturas(idUsuario: number) {
    const cliente = await this.obtenerClienteAutenticado(idUsuario);

    const facturas = await this.dataSource
      .getRepository(Factura)
      .createQueryBuilder('factura')
      .innerJoin(
        Pedido,
        'pedido',
        'pedido.id_pedido = factura.id_pedido',
      )
      .where('pedido.id_cliente = :idCliente', {
        idCliente: cliente.id_cliente,
      })
      .orderBy('factura.id_factura', 'DESC')
      .getMany();

    return this.construirFacturas(facturas, cliente);
  }

  // DETALLE DE UNA FACTURA PROPIA
  async buscarMiaPorId(id: number, idUsuario: number) {
    const cliente = await this.obtenerClienteAutenticado(idUsuario);

    const factura = await this.dataSource.getRepository(Factura).findOne({
      where: { id_factura: id },
    });

    if (!factura) {
      throw new NotFoundException('Factura no encontrada');
    }

    const pedido = await this.dataSource.getRepository(Pedido).findOne({
      where: {
        id_pedido: factura.id_pedido,
        id_cliente: cliente.id_cliente,
      },
    });

    if (!pedido) {
      // No se revela si la factura existe pero pertenece a otro cliente.
      throw new NotFoundException('Factura no encontrada');
    }

    const [resultado] = await this.construirFacturas([factura], cliente);

    return resultado;
  }

  // EMITIR FACTURA
  async emitir(datos: {
    id_pedido: number;
    nit_cliente?: string;
    razon_social: string;
  }) {
    if (
      !Number.isInteger(datos.id_pedido) ||
      datos.id_pedido <= 0
    ) {
      throw new BadRequestException(
        'El ID del pedido no es válido',
      );
    }

    if (
      !datos.razon_social ||
      !datos.razon_social.trim()
    ) {
      throw new BadRequestException(
        'La razón social es obligatoria',
      );
    }

    return this.dataSource.transaction(async manager => {
      const pedido = await manager.findOne(Pedido, {
        where: { id_pedido: datos.id_pedido },
        lock: { mode: 'pessimistic_write' },
      });

      if (!pedido) {
        throw new NotFoundException(
          'El pedido no existe',
        );
      }

      if (
        pedido.estado !== 'CONFIRMADO' &&
        pedido.estado !== 'ENTREGADO'
      ) {
        throw new ConflictException(
          'Solo se pueden facturar pedidos confirmados o entregados',
        );
      }

      const facturaExistente = await manager.findOne(
        Factura,
        {
          where: { id_pedido: datos.id_pedido },
        },
      );

      if (facturaExistente) {
        throw new ConflictException(
          'Este pedido ya tiene una factura',
        );
      }

      const pagos = await manager.query(
        `SELECT estado
         FROM pago
         WHERE id_pedido = $1`,
        [datos.id_pedido],
      );

      if (
        pagos.length === 0 ||
        pagos[0].estado !== 'PAGADO'
      ) {
        throw new ConflictException(
          'El pedido debe tener un pago confirmado para emitir la factura',
        );
      }

      if (Number(pedido.total) <= 0) {
        throw new BadRequestException(
          'El total del pedido debe ser mayor a cero',
        );
      }

      const factura = manager.create(Factura, {
        id_pedido: datos.id_pedido,
        numero_factura:
          `FAC-${randomUUID().slice(0, 8).toUpperCase()}`,
        fecha_emision: new Date(),
        nit_cliente: datos.nit_cliente?.trim() || null,
        razon_social: datos.razon_social.trim(),
        monto_total: Number(pedido.total).toFixed(2),
        estado: 'EMITIDA',
      });

      return manager.save(Factura, factura);
    });
  }

  // ANULAR FACTURA
  async anular(id: number) {
    return this.dataSource.transaction(async manager => {
      const factura = await manager.findOne(Factura, {
        where: { id_factura: id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!factura) {
        throw new NotFoundException(
          'Factura no encontrada',
        );
      }

      if (factura.estado === 'ANULADA') {
        throw new ConflictException(
          'La factura ya está anulada',
        );
      }

      factura.estado = 'ANULADA';

      return manager.save(Factura, factura);
    });
  }

  // Resuelve el cliente vinculado al usuario autenticado (JWT).
  private async obtenerClienteAutenticado(idUsuario: number) {
    if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
      throw new UnauthorizedException('Token inválido');
    }

    const cliente = await this.dataSource.getRepository(Cliente).findOne({
      where: { id_usuario: idUsuario },
    });

    if (!cliente) {
      throw new NotFoundException(
        'No existe un cliente asociado a este usuario',
      );
    }

    return cliente;
  }

  // Enriquece facturas con pedido, detalles y pago para el portal del cliente.
  private async construirFacturas(facturas: Factura[], cliente: Cliente) {
    if (facturas.length === 0) return [];

    const idsPedidos = facturas.map(factura => factura.id_pedido);

    const pedidos = await this.dataSource.getRepository(Pedido).find({
      where: { id_pedido: In(idsPedidos) },
    });

    const detalles = await this.dataSource
      .getRepository(DetallePedido)
      .find({
        where: { id_pedido: In(idsPedidos) },
      });

    const idsPresentaciones = [
      ...new Set(detalles.map(detalle => detalle.id_presentacion)),
    ];

    const presentaciones =
      idsPresentaciones.length > 0
        ? await this.dataSource.getRepository(Presentacion).find({
            where: { id_presentacion: In(idsPresentaciones) },
            relations: { producto: true },
          })
        : [];

    const pagos = await this.dataSource.getRepository(Pago).find({
      where: { id_pedido: In(idsPedidos) },
    });

    const pedidoPorId = new Map(
      pedidos.map(pedido => [pedido.id_pedido, pedido]),
    );

    const presentacionPorId = new Map(
      presentaciones.map(presentacion => [
        presentacion.id_presentacion,
        presentacion,
      ]),
    );

    const pagoPorPedido = new Map(
      pagos.map(pago => [pago.id_pedido, pago]),
    );

    return facturas.map(factura => {
      const pedido = pedidoPorId.get(factura.id_pedido) ?? null;
      const pago = pagoPorPedido.get(factura.id_pedido) ?? null;

      return {
        ...factura,
        monto_total: Number(factura.monto_total),
        cliente: {
          id_cliente: cliente.id_cliente,
          nombre: cliente.nombre,
          apellido: cliente.apellido,
          ci: cliente.ci,
          telefono: cliente.telefono,
          direccion: cliente.direccion,
        },
        pedido: pedido
          ? {
              ...pedido,
              total: Number(pedido.total),
              detalles: detalles
                .filter(
                  detalle => detalle.id_pedido === pedido.id_pedido,
                )
                .map(detalle => {
                  const presentacion = presentacionPorId.get(
                    detalle.id_presentacion,
                  );
                  const cantidad = Number(detalle.cantidad);
                  const precioUnitario = Number(
                    detalle.precio_unitario,
                  );

                  return {
                    ...detalle,
                    cantidad,
                    precio_unitario: precioUnitario,
                    subtotal: Number(
                      (cantidad * precioUnitario).toFixed(2),
                    ),
                    producto:
                      presentacion?.producto?.nombre ?? 'Producto',
                    presentacion:
                      presentacion?.nombre_presentacion ??
                      `Presentación #${detalle.id_presentacion}`,
                    contenido: presentacion
                      ? Number(presentacion.contenido)
                      : null,
                    unidad: presentacion?.unidad_medida ?? null,
                  };
                }),
            }
          : null,
        pago: pago ? { ...pago, monto: Number(pago.monto) } : null,
      };
    });
  }
}
