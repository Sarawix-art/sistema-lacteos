
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { Pago } from './entities/pago.entity.js';
import { Pedido } from '../pedidos/entities/pedido.entity.js';

type MetodoPago =
  | 'EFECTIVO'
  | 'TRANSFERENCIA'
  | 'TARJETA'
  | 'OTRO';

@Injectable()
export class PagosService {
  constructor(
    @InjectRepository(Pago)
    private readonly pagoRepository: Repository<Pago>,

    private readonly dataSource: DataSource,
  ) {}

  async listar() {
    return this.pagoRepository.find({
      order: { id_pago: 'DESC' },
    });
  }

  async buscarPorId(id: number) {
    const pago = await this.pagoRepository.findOne({
      where: { id_pago: id },
    });

    if (!pago) {
      throw new NotFoundException('Pago no encontrado');
    }

    return pago;
  }

  async registrar(datos: {
    id_pedido: number;
    metodo_pago: MetodoPago;
  }) {
    if (
      !Number.isInteger(datos.id_pedido) ||
      datos.id_pedido <= 0
    ) {
      throw new BadRequestException(
        'El ID del pedido no es válido',
      );
    }

    const metodosPermitidos: MetodoPago[] = [
      'EFECTIVO',
      'TRANSFERENCIA',
      'TARJETA',
      'OTRO',
    ];

    if (!metodosPermitidos.includes(datos.metodo_pago)) {
      throw new BadRequestException(
        'El método de pago no es válido',
      );
    }

    return this.dataSource.transaction(async manager => {
      const pedido = await manager.findOne(Pedido, {
        where: { id_pedido: datos.id_pedido },
        lock: { mode: 'pessimistic_write' },
      });

      if (!pedido) {
        throw new NotFoundException('El pedido no existe');
      }

      if (pedido.estado !== 'CONFIRMADO') {
        throw new ConflictException(
          'Solo se pueden registrar pagos de pedidos confirmados',
        );
      }

      const pagoExistente = await manager.findOne(Pago, {
        where: { id_pedido: datos.id_pedido },
      });

      if (pagoExistente) {
        throw new ConflictException(
          'Este pedido ya tiene un pago registrado',
        );
      }

      if (Number(pedido.total) <= 0) {
        throw new BadRequestException(
          'El total del pedido debe ser mayor a cero',
        );
      }

      const pago = new Pago();

      pago.id_pedido = datos.id_pedido;
      pago.monto = Number(pedido.total).toFixed(2);
      pago.metodo_pago = datos.metodo_pago;
      pago.estado = 'PENDIENTE';
      pago.fecha_pago = null;

      return manager.save(Pago, pago);
    });
  }

  async confirmar(id: number) {
    return this.dataSource.transaction(async manager => {
      const pago = await manager.findOne(Pago, {
        where: { id_pago: id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!pago) {
        throw new NotFoundException('Pago no encontrado');
      }

      if (pago.estado !== 'PENDIENTE') {
        throw new ConflictException(
          'Solo se pueden confirmar pagos pendientes',
        );
      }

      pago.estado = 'PAGADO';
      pago.fecha_pago = new Date();

      return manager.save(Pago, pago);
    });
  }

  async rechazar(id: number) {
    return this.dataSource.transaction(async manager => {
      const pago = await manager.findOne(Pago, {
        where: { id_pago: id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!pago) {
        throw new NotFoundException('Pago no encontrado');
      }

      if (pago.estado !== 'PENDIENTE') {
        throw new ConflictException(
          'Solo se pueden rechazar pagos pendientes',
        );
      }

      pago.estado = 'RECHAZADO';
      pago.fecha_pago = null;

      return manager.save(Pago, pago);
    });
  }
}
