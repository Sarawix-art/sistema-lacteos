
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, In } from 'typeorm';

import { Pedido } from './entities/pedido.entity.js';
import { DetallePedido } from './entities/detalle-pedido.entity.js';
import { Cliente } from '../clientes/entities/cliente.entity.js';
import { Presentacion } from '../presentaciones/entities/presentacion.entity.js';
import { Inventario } from '../inventario/entities/inventario.entity.js';

type DetalleEntrada = {
  id_presentacion: number;
  cantidad: number;
};

@Injectable()
export class PedidosService {
  constructor(
    @InjectRepository(Pedido)
    private readonly pedidoRepository: Repository<Pedido>,

    @InjectRepository(DetallePedido)
    private readonly detalleRepository: Repository<DetallePedido>,

    private readonly dataSource: DataSource,
  ) {}

  async listar() {
    const pedidos = await this.pedidoRepository.find({
      order: { id_pedido: 'DESC' },
    });

    if (pedidos.length === 0) {
      return [];
    }

    const detalles = await this.detalleRepository.find({
      where: {
        id_pedido: In(pedidos.map(p => p.id_pedido)),
      },
    });

    return pedidos.map(pedido => ({
      ...pedido,
      detalles: detalles.filter(
        detalle => detalle.id_pedido === pedido.id_pedido,
      ),
    }));
  }

  async buscarPorId(id: number) {
    const pedido = await this.pedidoRepository.findOne({
      where: { id_pedido: id },
    });

    if (!pedido) {
      throw new NotFoundException('Pedido no encontrado');
    }

    const detalles = await this.detalleRepository.find({
      where: { id_pedido: id },
    });

    return {
      ...pedido,
      detalles,
    };
  }

  async crear(datos: {
    id_cliente: number;
    observaciones?: string;
    detalles: DetalleEntrada[];
  }) {
    if (
      !Number.isInteger(datos.id_cliente) ||
      datos.id_cliente <= 0
    ) {
      throw new BadRequestException('El ID del cliente no es válido');
    }

    if (!Array.isArray(datos.detalles) || datos.detalles.length === 0) {
      throw new BadRequestException(
        'Debe registrar al menos un detalle',
      );
    }

    return this.dataSource.transaction(async manager => {
      const cliente = await manager.findOne(Cliente, {
        where: { id_cliente: datos.id_cliente },
      });

      if (!cliente) {
        throw new NotFoundException('El cliente no existe');
      }

      const detallesValidados: {
        id_presentacion: number;
        cantidad: number;
        precio_unitario: number;
      }[] = [];

      let totalCentavos = 0;

      for (const detalle of datos.detalles) {
        if (
          !Number.isInteger(detalle.id_presentacion) ||
          detalle.id_presentacion <= 0 ||
          !Number.isInteger(detalle.cantidad) ||
          detalle.cantidad <= 0
        ) {
          throw new BadRequestException(
            'Los datos de los detalles no son válidos',
          );
        }

        const presentacion = await manager.findOne(Presentacion, {
          where: {
            id_presentacion: detalle.id_presentacion,
            activo: true,
          },
        });

        if (!presentacion) {
          throw new BadRequestException(
            `La presentación ${detalle.id_presentacion} no existe o está inactiva`,
          );
        }

        const precio = Number(presentacion.precio_venta);

        if (!Number.isFinite(precio) || precio <= 0) {
          throw new BadRequestException(
            `La presentación ${detalle.id_presentacion} no tiene un precio de venta válido`,
          );
        }

        const precioRedondeado = Number(precio.toFixed(2));
        const precioCentavos = Math.round(precioRedondeado * 100);

        totalCentavos += detalle.cantidad * precioCentavos;

        detallesValidados.push({
          id_presentacion: detalle.id_presentacion,
          cantidad: detalle.cantidad,
          precio_unitario: precioRedondeado,
        });
      }

      const pedido = new Pedido();

      pedido.id_cliente = datos.id_cliente;
      pedido.total = Number((totalCentavos / 100).toFixed(2));
      pedido.estado = 'PENDIENTE';
      pedido.observaciones = datos.observaciones ?? null;

      const pedidoGuardado = await manager.save(Pedido, pedido);

      const nuevosDetalles = detallesValidados.map(detalle => {
        const nuevoDetalle = new DetallePedido();

        nuevoDetalle.id_pedido = pedidoGuardado.id_pedido;
        nuevoDetalle.id_presentacion = detalle.id_presentacion;
        nuevoDetalle.cantidad = detalle.cantidad;
        nuevoDetalle.precio_unitario = detalle.precio_unitario;

        return nuevoDetalle;
      });

      await manager.save(DetallePedido, nuevosDetalles);

      const detallesGuardados = await manager.find(DetallePedido, {
        where: { id_pedido: pedidoGuardado.id_pedido },
      });

      return {
        ...pedidoGuardado,
        detalles: detallesGuardados,
      };
    });
  }

  async confirmar(id: number) {
    return this.dataSource.transaction(async manager => {
      const pedido = await manager.findOne(Pedido, {
        where: { id_pedido: id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!pedido) {
        throw new NotFoundException('Pedido no encontrado');
      }

      if (pedido.estado !== 'PENDIENTE') {
        throw new ConflictException(
          'Solo se pueden confirmar pedidos pendientes',
        );
      }

      const detalles = await manager.find(DetallePedido, {
        where: { id_pedido: id },
      });

      if (detalles.length === 0) {
        throw new BadRequestException(
          'El pedido no tiene detalles registrados',
        );
      }

      const cantidades = new Map<number, number>();

      for (const detalle of detalles) {
        const anterior = cantidades.get(detalle.id_presentacion) ?? 0;

        cantidades.set(
          detalle.id_presentacion,
          anterior + detalle.cantidad,
        );
      }

      for (const [idPresentacion, cantidadSolicitada] of cantidades) {
        const inventario = await manager.findOne(Inventario, {
          where: { id_presentacion: idPresentacion },
          lock: { mode: 'pessimistic_write' },
        });

        if (!inventario) {
          throw new BadRequestException(
            `No existe inventario para la presentación ${idPresentacion}`,
          );
        }

        if (inventario.cantidad_actual < cantidadSolicitada) {
          throw new BadRequestException(
            `Stock insuficiente para la presentación ${idPresentacion}. Disponible: ${inventario.cantidad_actual}`,
          );
        }

        inventario.cantidad_actual -= cantidadSolicitada;
        inventario.fecha_actualizacion = new Date();

        await manager.save(Inventario, inventario);
      }

      pedido.estado = 'CONFIRMADO';

      const pedidoActualizado = await manager.save(Pedido, pedido);

      return {
        ...pedidoActualizado,
        detalles,
      };
    });
  }

  async cancelar(id: number) {
    return this.dataSource.transaction(async manager => {
      const pedido = await manager.findOne(Pedido, {
        where: { id_pedido: id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!pedido) {
        throw new NotFoundException('Pedido no encontrado');
      }

      if (pedido.estado !== 'PENDIENTE') {
        throw new ConflictException(
          'Solo se pueden cancelar pedidos pendientes',
        );
      }

      pedido.estado = 'CANCELADO';

      return manager.save(Pedido, pedido);
    });
  }
}
