
import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';

import { ApiTags } from '@nestjs/swagger';

import { ProductosService } from './productos.service.js';
import { JwtAuthGuard } from '../usuarios/guards/jwt-auth.guard.js';
import { RolesGuard } from '../usuarios/guards/roles.guard.js';
import { Roles } from '../usuarios/decorators/roles.decorator.js';

@ApiTags('productos')
@Controller('productos')
export class ProductosController {
  constructor(
    private readonly productosService: ProductosService,
  ) {}

  // LISTAR PRODUCTOS
  @Get()
  listar() {
    return this.productosService.listar();
  }

  // BUSCAR PRODUCTO POR ID
  @Get(':id')
  buscarPorId(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.productosService.buscarPorId(id);
  }

  // CREAR PRODUCTO
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  crear(
    @Body()
    datos: {
      id_empresa: number;
      nombre: string;
      categoria: string;
      descripcion?: string | null;
    },
  ) {
    return this.productosService.crear(datos);
  }

  // ACTUALIZAR PRODUCTO
  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    datos: {
      id_empresa?: number;
      nombre?: string;
      categoria?: string;
      descripcion?: string | null;
    },
  ) {
    return this.productosService.actualizar(id, datos);
  }

  // DESACTIVAR PRODUCTO
  @Patch(':id/desactivar')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  desactivar(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.productosService.desactivar(id);
  }
}
