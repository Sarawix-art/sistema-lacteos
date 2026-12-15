
import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  ParseIntPipe,
  Req,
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

import { FacturasService } from './facturas.service.js';

import { JwtAuthGuard } from '../usuarios/guards/jwt-auth.guard.js';
import { RolesGuard } from '../usuarios/guards/roles.guard.js';
import { Roles } from '../usuarios/decorators/roles.decorator.js';

@ApiTags('facturas')
@ApiBearerAuth()
@Controller('facturas')
@UseGuards(JwtAuthGuard, RolesGuard)
export class FacturasController {
  constructor(
    private readonly facturasService: FacturasService,
  ) {}

  @Get()
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Listar todas las facturas (ADMINISTRADOR)' })
  @ApiOkResponse({ description: 'Listado de facturas' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  listar() {
    return this.facturasService.listar();
  }

  // FACTURAS DEL CLIENTE AUTENTICADO
  @Get('mis-facturas')
  @Roles('CLIENTE')
  @ApiOperation({
    summary: 'Listar las facturas del cliente autenticado',
    description:
      'Relaciona CLIENTE -> PEDIDO -> FACTURA usando el usuario del token JWT. Devuelve solo comprobantes propios con pedido, detalles y pago.',
  })
  @ApiOkResponse({
    description: 'Facturas propias con pedido, detalle y pago',
  })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es CLIENTE' })
  misFacturas(@Req() request: any) {
    return this.facturasService.misFacturas(request.user?.sub);
  }

  // DETALLE DE UNA FACTURA PROPIA
  @Get('mis-facturas/:id')
  @Roles('CLIENTE')
  @ApiOperation({
    summary: 'Consultar una factura propia por ID',
    description:
      'Solo devuelve la factura si su pedido pertenece al cliente autenticado.',
  })
  @ApiParam({ name: 'id', description: 'ID de la factura' })
  @ApiOkResponse({ description: 'Factura propia encontrada' })
  @ApiNotFoundResponse({
    description: 'La factura no existe o no pertenece al cliente',
  })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es CLIENTE' })
  buscarMiFactura(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: any,
  ) {
    return this.facturasService.buscarMiaPorId(id, request.user?.sub);
  }

  @Get(':id')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Consultar una factura por ID (ADMINISTRADOR)' })
  @ApiParam({ name: 'id', description: 'ID de la factura' })
  @ApiOkResponse({ description: 'Factura encontrada' })
  @ApiNotFoundResponse({ description: 'Factura no encontrada' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  buscarPorId(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.facturasService.buscarPorId(id);
  }

  @Post()
  @Roles('ADMINISTRADOR')
  @ApiOperation({
    summary: 'Emitir una factura para un pedido (ADMINISTRADOR)',
    description:
      'Genera el número de factura y la emite en estado EMITIDA a partir de un pedido confirmado.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['id_pedido', 'razon_social'],
      properties: {
        id_pedido: { type: 'integer', example: 12 },
        nit_cliente: { type: 'string', example: '9876543' },
        razon_social: { type: 'string', example: 'María Quispe' },
      },
    },
  })
  @ApiOkResponse({ description: 'Factura emitida' })
  @ApiBadRequestResponse({ description: 'El pedido no permite emitir factura' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  emitir(
    @Body()
    datos: {
      id_pedido: number;
      nit_cliente?: string;
      razon_social: string;
    },
  ) {
    return this.facturasService.emitir(datos);
  }

  @Patch(':id/anular')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Anular una factura (EMITIDA -> ANULADA)' })
  @ApiParam({ name: 'id', description: 'ID de la factura' })
  @ApiOkResponse({ description: 'Factura anulada' })
  @ApiNotFoundResponse({ description: 'Factura no encontrada' })
  @ApiBadRequestResponse({ description: 'La factura no se puede anular' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  anular(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.facturasService.anular(id);
  }
}
