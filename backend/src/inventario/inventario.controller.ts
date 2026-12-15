import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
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

import { InventarioService } from './inventario.service.js';

import { JwtAuthGuard } from '../usuarios/guards/jwt-auth.guard.js';
import { RolesGuard } from '../usuarios/guards/roles.guard.js';
import { Roles } from '../usuarios/decorators/roles.decorator.js';

@ApiTags('inventario')
@ApiBearerAuth()
@Controller('inventario')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMINISTRADOR')
export class InventarioController {
  constructor(
    private readonly inventarioService: InventarioService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Listar el inventario por presentación' })
  @ApiOkResponse({ description: 'Listado de inventario' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  findAll() {
    return this.inventarioService.findAll();
  }

  @Get('stock-bajo')
  @ApiOperation({ summary: 'Listar los registros con stock bajo' })
  @ApiOkResponse({ description: 'Registros por debajo del stock mínimo' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  listarStockBajo() {
    return this.inventarioService.listarStockBajo();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar un registro de inventario por ID' })
  @ApiParam({ name: 'id', description: 'ID del registro de inventario' })
  @ApiOkResponse({ description: 'Registro encontrado' })
  @ApiNotFoundResponse({ description: 'Registro no encontrado' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.inventarioService.findOne(id);
  }

  @Post()
  @ApiOperation({
    summary: 'Registrar inventario para una presentación',
    description:
      'Crea el registro de stock de una presentación con cantidad actual y stock mínimo.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['id_presentacion'],
      properties: {
        id_presentacion: { type: 'integer', example: 3 },
        cantidad_actual: { type: 'number', example: 100 },
        stock_minimo: { type: 'number', example: 10 },
      },
    },
  })
  @ApiOkResponse({ description: 'Registro de inventario creado' })
  @ApiBadRequestResponse({ description: 'Datos inválidos' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  crear(
    @Body()
    datos: {
      id_presentacion: number;
      cantidad_actual?: number;
      stock_minimo?: number;
    },
  ) {
    return this.inventarioService.crear(datos);
  }

  @Patch(':id/cantidad')
  @ApiOperation({ summary: 'Actualizar la cantidad actual del inventario' })
  @ApiParam({ name: 'id', description: 'ID del registro de inventario' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['cantidad_actual'],
      properties: {
        cantidad_actual: { type: 'number', example: 120 },
      },
    },
  })
  @ApiOkResponse({ description: 'Cantidad actualizada' })
  @ApiBadRequestResponse({ description: 'cantidad_actual debe ser numérico' })
  @ApiNotFoundResponse({ description: 'Registro no encontrado' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  updateStock(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { cantidad_actual: number },
  ) {
    if (typeof body?.cantidad_actual !== 'number') {
      throw new BadRequestException(
        'Debes enviar cantidad_actual como número',
      );
    }

    return this.inventarioService.updateStock(
      id,
      body.cantidad_actual,
    );
  }

  @Patch(':id/stock-minimo')
  @ApiOperation({ summary: 'Actualizar el stock mínimo de una presentación' })
  @ApiParam({ name: 'id', description: 'ID del registro de inventario' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['stock_minimo'],
      properties: {
        stock_minimo: { type: 'number', example: 15 },
      },
    },
  })
  @ApiOkResponse({ description: 'Stock mínimo actualizado' })
  @ApiBadRequestResponse({ description: 'stock_minimo debe ser numérico' })
  @ApiNotFoundResponse({ description: 'Registro no encontrado' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  actualizarStockMinimo(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { stock_minimo: number },
  ) {
    if (typeof body?.stock_minimo !== 'number') {
      throw new BadRequestException(
        'Debes enviar stock_minimo como número',
      );
    }

    return this.inventarioService.actualizarStockMinimo(
      id,
      body.stock_minimo,
    );
  }
}

