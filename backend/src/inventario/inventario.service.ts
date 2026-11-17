
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Inventario } from './entities/inventario.entity.js';
import { Presentacion } from '../presentaciones/entities/presentacion.entity.js';

@Injectable()
export class InventarioService {
  constructor(
    @InjectRepository(Inventario)
    private readonly inventarioRepository: Repository<Inventario>,

    @InjectRepository(Presentacion)
    private readonly presentacionRepository: Repository<Presentacion>,
  ) {}

  // LISTAR INVENTARIO
  async findAll() {
    return this.inventarioRepository.find({
      relations: { presentacion: { producto: true } },
      order: { id_inventario: 'ASC' },
    });
  }

  // BUSCAR POR ID
  async findOne(id: number) {
    const inventario = await this.inventarioRepository.findOne({
      where: { id_inventario: id },
      relations: { presentacion: { producto: true } },
    });

    if (!inventario) {
      throw new NotFoundException(
        `No se encontró el inventario con ID ${id}`,
      );
    }

    return inventario;
  }

  // REGISTRAR INVENTARIO
  async crear(datos: {
    id_presentacion: number;
    cantidad_actual?: number;
    stock_minimo?: number;
  }) {
    const cantidad = datos.cantidad_actual ?? 0;
    const minimo = datos.stock_minimo ?? 0;

    if (
      !Number.isInteger(cantidad) ||
      !Number.isInteger(minimo) ||
      cantidad < 0 ||
      minimo < 0
    ) {
      throw new BadRequestException(
        'Las cantidades deben ser números enteros mayores o iguales a cero',
      );
    }

    const presentacion = await this.presentacionRepository.findOne({
      where: {
        id_presentacion: datos.id_presentacion,
        activo: true,
      },
    });

    if (!presentacion) {
      throw new NotFoundException(
        'La presentación no existe o está desactivada',
      );
    }

    const existente = await this.inventarioRepository.findOne({
      where: { id_presentacion: datos.id_presentacion },
    });

    if (existente) {
      throw new ConflictException(
        'Esta presentación ya tiene un registro de inventario',
      );
    }

    const inventario = this.inventarioRepository.create({
      id_presentacion: datos.id_presentacion,
      cantidad_actual: cantidad,
      stock_minimo: minimo,
    });

    return this.inventarioRepository.save(inventario);
  }

  // ACTUALIZAR CANTIDAD
  async updateStock(id: number, cantidad_actual: number) {
    if (
      !Number.isInteger(cantidad_actual) ||
      cantidad_actual < 0
    ) {
      throw new BadRequestException(
        'La cantidad debe ser un entero mayor o igual a cero',
      );
    }

    const inventario = await this.findOne(id);

    inventario.cantidad_actual = cantidad_actual;
    inventario.fecha_actualizacion = new Date();

    return this.inventarioRepository.save(inventario);
  }

  // ACTUALIZAR STOCK MINIMO
  async actualizarStockMinimo(id: number, stock_minimo: number) {
    if (
      !Number.isInteger(stock_minimo) ||
      stock_minimo < 0
    ) {
      throw new BadRequestException(
        'El stock mínimo debe ser un entero mayor o igual a cero',
      );
    }

    const inventario = await this.findOne(id);

    inventario.stock_minimo = stock_minimo;
    inventario.fecha_actualizacion = new Date();

    return this.inventarioRepository.save(inventario);
  }

  // LISTAR PRODUCTOS CON STOCK BAJO
  async listarStockBajo() {
    const inventarios = await this.findAll();

    return inventarios.filter(
      (item) => item.cantidad_actual <= item.stock_minimo,
    );
  }
}
