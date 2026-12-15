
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

import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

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
  @ApiOperation({ summary: 'Listar las presentaciones activas' })
  @ApiOkResponse({ description: 'Listado de presentaciones' })
  listar() {
    return this.presentacionesService.listar();
  }

  // BUSCAR PRESENTACION
  @Get(':id')
  @ApiOperation({ summary: 'Consultar una presentación por ID' })
  @ApiParam({ name: 'id', description: 'ID de la presentación' })
  @ApiOkResponse({ description: 'Presentación encontrada' })
  @ApiNotFoundResponse({ description: 'Presentación no encontrada' })
  buscarPorId(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.presentacionesService.buscarPorId(id);
  }

  // CREAR PRESENTACION: ADMINISTRADOR
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Registrar una presentación (ADMINISTRADOR)' })
  @ApiBody({
    schema: {
      type: 'object',
      required: [
        'id_producto',
        'nombre_presentacion',
        'contenido',
        'unidad_medida',
        'precio_venta',
      ],
      properties: {
        id_producto: { type: 'integer', example: 1 },
        nombre_presentacion: { type: 'string', example: 'Bolsa 1 L' },
        contenido: { type: 'number', example: 1 },
        unidad_medida: { type: 'string', example: 'L' },
        precio_venta: { type: 'number', example: 7.5 },
      },
    },
  })
  @ApiOkResponse({ description: 'Presentación creada' })
  @ApiBadRequestResponse({ description: 'Datos inválidos' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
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
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar una presentación (ADMINISTRADOR)' })
  @ApiParam({ name: 'id', description: 'ID de la presentación' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        id_producto: { type: 'integer', example: 1 },
        nombre_presentacion: { type: 'string', example: 'Bolsa 1 L' },
        contenido: { type: 'number', example: 1 },
        unidad_medida: { type: 'string', example: 'L' },
        precio_venta: { type: 'number', example: 8 },
      },
    },
  })
  @ApiOkResponse({ description: 'Presentación actualizada' })
  @ApiNotFoundResponse({ description: 'Presentación no encontrada' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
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
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Desactivar una presentación (ADMINISTRADOR)' })
  @ApiParam({ name: 'id', description: 'ID de la presentación' })
  @ApiOkResponse({ description: 'Presentación desactivada' })
  @ApiNotFoundResponse({ description: 'Presentación no encontrada' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  desactivar(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.presentacionesService.desactivar(id);
  }
}

