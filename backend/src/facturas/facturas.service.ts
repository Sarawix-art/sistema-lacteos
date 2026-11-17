
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { DataSource } from 'typeorm';
import { randomUUID } from 'node:crypto';

import { Factura } from './entities/factura.entity.js';
import { Pedido } from '../pedidos/entities/pedido.entity.js';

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
}
