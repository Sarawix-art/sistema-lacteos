
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Compra } from './entities/compra.entity.js';
import { DetalleCompra } from './entities/detalle-compra.entity.js';
import { Presentacion } from '../presentaciones/entities/presentacion.entity.js';
import { Inventario } from '../inventario/entities/inventario.entity.js';

type DetalleValidado = {
  id_presentacion: number;
  cantidad: number;
  costo_unitario: number;
};

@Injectable()
export class ComprasService {
  constructor(
    @InjectRepository(Compra)
    private readonly compraRepository: Repository<Compra>,

    @InjectRepository(DetalleCompra)
    private readonly detalleRepository: Repository<DetalleCompra>,

    @InjectRepository(Presentacion)
    private readonly presentacionRepository: Repository<Presentacion>,

    private readonly dataSource: DataSource,
  ) {}

  async listar() {
    return this.compraRepository.find({
      relations: {
        detalles: {
          presentacion: {
            producto: true,
          },
        },
      },
      order: { id_compra: 'DESC' },
    });
  }

  async buscarPorId(id: number) {
    const compra = await this.compraRepository.findOne({
      where: { id_compra: id },
      relations: {
        detalles: {
          presentacion: {
            producto: true,
          },
        },
      },
    });

    if (!compra) {
      throw new NotFoundException('Compra no encontrada');
    }

    return compra;
  }

  async crear(datos: {
    id_empresa: number;
    id_agencia?: number | null;
    observaciones?: string;
    detalles: DetalleValidado[];
  }) {
    if (!Number.isInteger(datos.id_empresa) || datos.id_empresa <= 0) {
      throw new BadRequestException('El ID de empresa no es válido');
    }

    if (
      datos.id_agencia !== undefined &&
      datos.id_agencia !== null &&
      (!Number.isInteger(datos.id_agencia) || datos.id_agencia <= 0)
    ) {
      throw new BadRequestException('El ID de agencia no es válido');
    }

    if (!Array.isArray(datos.detalles) || datos.detalles.length === 0) {
      throw new BadRequestException('Debe registrar al menos un detalle');
    }

    const detallesValidados: DetalleValidado[] = [];

    for (const detalle of datos.detalles) {
      if (
        !Number.isInteger(detalle.id_presentacion) ||
        detalle.id_presentacion <= 0 ||
        !Number.isInteger(detalle.cantidad) ||
        detalle.cantidad <= 0 ||
        typeof detalle.costo_unitario !== 'number' ||
        !Number.isFinite(detalle.costo_unitario) ||
        detalle.costo_unitario < 0
      ) {
        throw new BadRequestException(
          'Los datos de los detalles no son válidos',
        );
      }

      const presentacion = await this.presentacionRepository.findOne({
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

      detallesValidados.push({
        id_presentacion: detalle.id_presentacion,
        cantidad: detalle.cantidad,
        costo_unitario: detalle.costo_unitario,
      });
    }

    const total = detallesValidados.reduce(
      (suma, detalle) =>
        suma + detalle.cantidad * detalle.costo_unitario,
      0,
    );

    return this.dataSource.transaction(async manager => {
      const compra = new Compra();
      compra.id_empresa = datos.id_empresa;
      compra.id_agencia = datos.id_agencia ?? null;
      compra.total = total.toFixed(2);
      compra.estado = 'PENDIENTE';
      compra.observaciones = datos.observaciones ?? null;

      const compraGuardada = await manager.save(Compra, compra);

      const detalles = detallesValidados.map(detalle => {
        const nuevoDetalle = new DetalleCompra();
        nuevoDetalle.id_compra = compraGuardada.id_compra;
        nuevoDetalle.id_presentacion = detalle.id_presentacion;
        nuevoDetalle.cantidad = detalle.cantidad;
        nuevoDetalle.costo_unitario =
          detalle.costo_unitario.toFixed(2);

        return nuevoDetalle;
      });

      await manager.save(DetalleCompra, detalles);

      return manager.findOne(Compra, {
        where: { id_compra: compraGuardada.id_compra },
        relations: {
          detalles: {
            presentacion: {
              producto: true,
            },
          },
        },
      });
    });
  }

  async recibir(id: number) {
    return this.dataSource.transaction(async manager => {
      const compra = await manager.findOne(Compra, {
        where: { id_compra: id },
        relations: { detalles: true },
      });

      if (!compra) {
        throw new NotFoundException('Compra no encontrada');
      }

      if (compra.estado !== 'PENDIENTE') {
        throw new ConflictException(
          'Solo se pueden recibir compras pendientes',
        );
      }

      for (const detalle of compra.detalles) {
        let inventario = await manager.findOne(Inventario, {
          where: { id_presentacion: detalle.id_presentacion },
          lock: { mode: 'pessimistic_write' },
        });

        if (!inventario) {
          inventario = new Inventario();
          inventario.id_presentacion = detalle.id_presentacion;
          inventario.cantidad_actual = 0;
          inventario.stock_minimo = 0;
        }

        inventario.cantidad_actual += detalle.cantidad;
        inventario.fecha_actualizacion = new Date();

        await manager.save(Inventario, inventario);
      }

      compra.estado = 'RECIBIDA';

      return manager.save(Compra, compra);
    });
  }

  async anular(id: number) {
    const compra = await this.buscarPorId(id);

    if (compra.estado !== 'PENDIENTE') {
      throw new ConflictException(
        'Solo se pueden anular compras pendientes',
      );
    }

    compra.estado = 'ANULADA';

    return this.compraRepository.save(compra);
  }
}
