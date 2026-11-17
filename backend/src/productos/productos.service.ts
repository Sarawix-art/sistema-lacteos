
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Producto } from './entities/producto.entity.js';

@Injectable()
export class ProductosService {
  constructor(
    @InjectRepository(Producto)
    private readonly productoRepository: Repository<Producto>,
  ) {}

  // Listar productos activos
  async listar() {
    return this.productoRepository.find({
      where: { activo: true },
      order: { id_producto: 'ASC' },
    });
  }

  // Buscar producto por ID
  async buscarPorId(id: number) {
    const producto = await this.productoRepository.findOne({
      where: {
        id_producto: id,
        activo: true,
      },
    });

    if (!producto) {
      throw new NotFoundException(
        `No se encontró el producto con ID ${id}`,
      );
    }

    return producto;
  }

  // Registrar producto
  async crear(datos: {
    id_empresa: number;
    nombre: string;
    categoria: string;
    descripcion?: string | null;
  }) {
    if (
      !datos.nombre?.trim() ||
      !datos.categoria?.trim() ||
      !Number.isInteger(datos.id_empresa) ||
      datos.id_empresa <= 0
    ) {
      throw new BadRequestException(
        'Verifica el nombre, categoría e ID de empresa',
      );
    }

    const nuevoProducto = this.productoRepository.create({
      ...datos,
      nombre: datos.nombre.trim(),
      categoria: datos.categoria.trim(),
      activo: true,
    });

    return this.productoRepository.save(nuevoProducto);
  }

  // Actualizar producto
  async actualizar(
    id: number,
    datos: Partial<{
      id_empresa: number;
      nombre: string;
      categoria: string;
      descripcion: string | null;
    }>,
  ) {
    const producto = await this.buscarPorId(id);

    if (datos.nombre !== undefined) {
      if (!datos.nombre.trim()) {
        throw new BadRequestException(
          'El nombre no puede estar vacío',
        );
      }

      producto.nombre = datos.nombre.trim();
    }

    if (datos.categoria !== undefined) {
      if (!datos.categoria.trim()) {
        throw new BadRequestException(
          'La categoría no puede estar vacía',
        );
      }

      producto.categoria = datos.categoria.trim();
    }

    if (datos.id_empresa !== undefined) {
      if (
        !Number.isInteger(datos.id_empresa) ||
        datos.id_empresa <= 0
      ) {
        throw new BadRequestException(
          'El ID de empresa no es válido',
        );
      }

      producto.id_empresa = datos.id_empresa;
    }

    if (datos.descripcion !== undefined) {
      producto.descripcion = datos.descripcion;
    }

    return this.productoRepository.save(producto);
  }

  // Eliminación lógica
  async desactivar(id: number) {
    const producto = await this.buscarPorId(id);

    producto.activo = false;

    return this.productoRepository.save(producto);
  }
}
