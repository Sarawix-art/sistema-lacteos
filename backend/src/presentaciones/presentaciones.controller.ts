
import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Param,
  Body,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';

import { ApiTags } from '@nestjs/swagger';

import { PresentacionesService } from './presentaciones.service.js';

import { JwtAuthGuard } from '../usuarios/guards/jwt-auth.guard.js';
import { RolesGuard } from '../usuarios/guards/roles.guard.js';
import { Roles } from '../usuarios/decorators/roles.decorator.js';

@ApiTags('presentaciones')
@Controller('presentaciones')
export class PresentacionesController {
  constructor(
    private readonly presentacionesService: PresentacionesService,
  ) {}

  // LISTAR PRESENTACIONES
  @Get()
  listar() {
    return this.presentacionesService.listar();
  }

  // BUSCAR PRESENTACION
  @Get(':id')
  buscarPorId(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.presentacionesService.buscarPorId(id);
  }

  // CREAR PRESENTACION: ADMINISTRADOR
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  crear(
    @Body()
    datos: {
      id_producto: number;
      nombre_presentacion: string;
      contenido: number;
      unidad_medida: string;
      precio_venta: number;
    },
  ) {
    return this.presentacionesService.crear(datos);
  }

  // ACTUALIZAR PRESENTACION: ADMINISTRADOR
  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    datos: Partial<{
      id_producto: number;
      nombre_presentacion: string;
      contenido: number;
      unidad_medida: string;
      precio_venta: number;
    }>,
  ) {
    return this.presentacionesService.actualizar(id, datos);
  }

  // DESACTIVAR PRESENTACION: ADMINISTRADOR
  @Patch(':id/desactivar')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  desactivar(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.presentacionesService.desactivar(id);
  }
}

