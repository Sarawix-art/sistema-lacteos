
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Presentacion } from './entities/presentacion.entity.js';
import { Producto } from '../productos/entities/producto.entity.js';

@Injectable()
export class PresentacionesService {
  constructor(
    @InjectRepository(Presentacion)
    private readonly presentacionRepository: Repository<Presentacion>,

    @InjectRepository(Producto)
    private readonly productoRepository: Repository<Producto>,
  ) {}

  // LISTAR PRESENTACIONES ACTIVAS
  async listar() {
    return this.presentacionRepository.find({
      where: { activo: true },
      relations: { producto: true },
      order: { id_presentacion: 'ASC' },
    });
  }

  // BUSCAR PRESENTACION POR ID
  async buscarPorId(id: number) {
    const presentacion = await this.presentacionRepository.findOne({
      where: { id_presentacion: id, activo: true },
      relations: { producto: true },
    });

    if (!presentacion) {
      throw new NotFoundException(
        'Presentación no encontrada',
      );
    }

    return presentacion;
  }

  // CREAR PRESENTACION
  async crear(datos: {
    id_producto: number;
    nombre_presentacion: string;
    contenido: number;
    unidad_medida: string;
    precio_venta: number;
  }) {
    if (
      !datos.nombre_presentacion?.trim() ||
      !datos.unidad_medida?.trim()
    ) {
      throw new BadRequestException(
        'El nombre y la unidad de medida son obligatorios',
      );
    }

    if (
      !Number.isFinite(datos.contenido) ||
      datos.contenido <= 0 ||
      !Number.isFinite(datos.precio_venta) ||
      datos.precio_venta < 0
    ) {
      throw new BadRequestException(
        'El contenido debe ser mayor a cero y el precio no puede ser negativo',
      );
    }

    const producto = await this.productoRepository.findOne({
      where: {
        id_producto: datos.id_producto,
        activo: true,
      },
    });

    if (!producto) {
      throw new NotFoundException(
        'El producto no existe o está desactivado',
      );
    }

    const presentacion = this.presentacionRepository.create({
      ...datos,
      nombre_presentacion: datos.nombre_presentacion.trim(),
      unidad_medida: datos.unidad_medida.trim(),
    });

    try {
      return await this.presentacionRepository.save(presentacion);
    } catch (error: any) {
      if (error.code === '23505') {
        throw new ConflictException(
          'Ya existe esa presentación para el producto',
        );
      }

      throw error;
    }
  }

  // ACTUALIZAR PRESENTACION
  async actualizar(
    id: number,
    datos: Partial<{
      id_producto: number;
      nombre_presentacion: string;
      contenido: number;
      unidad_medida: string;
      precio_venta: number;
    }>,
  ) {
    const presentacion = await this.buscarPorId(id);

    if (datos.id_producto !== undefined) {
      const producto = await this.productoRepository.findOne({
        where: {
          id_producto: datos.id_producto,
          activo: true,
        },
      });

      if (!producto) {
        throw new NotFoundException(
          'El producto no existe o está desactivado',
        );
      }
    }

    if (datos.contenido !== undefined && datos.contenido <= 0) {
      throw new BadRequestException(
        'El contenido debe ser mayor a cero',
      );
    }

    if (datos.precio_venta !== undefined && datos.precio_venta < 0) {
      throw new BadRequestException(
        'El precio no puede ser negativo',
      );
    }

    Object.assign(presentacion, datos);

    try {
      return await this.presentacionRepository.save(presentacion);
    } catch (error: any) {
      if (error.code === '23505') {
        throw new ConflictException(
          'Ya existe esa presentación para el producto',
        );
      }

      throw error;
    }
  }

  // DESACTIVAR PRESENTACION
  async desactivar(id: number) {
    const presentacion = await this.buscarPorId(id);

    presentacion.activo = false;

    await this.presentacionRepository.save(presentacion);

    return {
      mensaje: 'Presentación desactivada correctamente',
      id_presentacion: id,
    };
  }
}

