import {
  Body,
  Controller,
  Get,
  Post,
  Param,
  ParseIntPipe,
  Patch,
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

import { ComprasService } from './compras.service.js';
import { JwtAuthGuard } from '../usuarios/guards/jwt-auth.guard.js';
import { RolesGuard } from '../usuarios/guards/roles.guard.js';
import { Roles } from '../usuarios/decorators/roles.decorator.js';

@ApiTags('compras')
@ApiBearerAuth()
@Controller('compras')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMINISTRADOR')
export class ComprasController {
  constructor(private readonly comprasService: ComprasService) {}

  @Get()
  @ApiOperation({ summary: 'Listar las compras a proveedores' })
  @ApiOkResponse({ description: 'Listado de compras' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  listar() {
    return this.comprasService.listar();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar una compra por ID' })
  @ApiParam({ name: 'id', description: 'ID de la compra' })
  @ApiOkResponse({ description: 'Compra encontrada' })
  @ApiNotFoundResponse({ description: 'Compra no encontrada' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  buscarPorId(@Param('id', ParseIntPipe) id: number) {
    return this.comprasService.buscarPorId(id);
  }

  @Post()
  @ApiOperation({
    summary: 'Registrar una compra con sus detalles',
    description:
      'Crea la compra en estado PENDIENTE. Los detalles indican presentación, cantidad y costo unitario.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['id_empresa', 'detalles'],
      properties: {
        id_empresa: { type: 'integer', example: 1 },
        id_agencia: { type: 'integer', nullable: true, example: 1 },
        observaciones: { type: 'string', example: 'Compra mensual' },
        detalles: {
          type: 'array',
          items: {
            type: 'object',
            required: ['id_presentacion', 'cantidad', 'costo_unitario'],
            properties: {
              id_presentacion: { type: 'integer', example: 3 },
              cantidad: { type: 'number', example: 24 },
              costo_unitario: { type: 'number', example: 5.5 },
            },
          },
        },
      },
    },
  })
  @ApiOkResponse({ description: 'Compra creada' })
  @ApiBadRequestResponse({ description: 'Datos inválidos' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  crear(@Body() body: {
    id_empresa: number;
    id_agencia?: number | null;
    observaciones?: string;
    detalles: {
      id_presentacion: number;
      cantidad: number;
      costo_unitario: number;
    }[];
  }) {
    return this.comprasService.crear(body);
  }

  @Patch(':id/recibir')
  @ApiOperation({
    summary: 'Marcar una compra como recibida',
    description: 'Actualiza el stock del inventario al recibir la compra.',
  })
  @ApiParam({ name: 'id', description: 'ID de la compra' })
  @ApiOkResponse({ description: 'Compra recibida' })
  @ApiNotFoundResponse({ description: 'Compra no encontrada' })
  @ApiBadRequestResponse({ description: 'La compra no está pendiente' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  recibir(@Param('id', ParseIntPipe) id: number) {
    return this.comprasService.recibir(id);
  }

  @Patch(':id/anular')
  @ApiOperation({ summary: 'Anular una compra' })
  @ApiParam({ name: 'id', description: 'ID de la compra' })
  @ApiOkResponse({ description: 'Compra anulada' })
  @ApiNotFoundResponse({ description: 'Compra no encontrada' })
  @ApiBadRequestResponse({ description: 'La compra no se puede anular' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  anular(@Param('id', ParseIntPipe) id: number) {
    return this.comprasService.anular(id);
  }
}
