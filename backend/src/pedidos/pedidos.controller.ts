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

import { PedidosService } from './pedidos.service.js';

import { JwtAuthGuard } from '../usuarios/guards/jwt-auth.guard.js';
import { RolesGuard } from '../usuarios/guards/roles.guard.js';
import { Roles } from '../usuarios/decorators/roles.decorator.js';

@ApiTags('pedidos')
@ApiBearerAuth()
@Controller('pedidos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PedidosController {
  constructor(private readonly pedidosService: PedidosService) {}

  @Get()
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Listar todos los pedidos (ADMINISTRADOR)' })
  @ApiOkResponse({ description: 'Listado de pedidos con detalles' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  listar() {
    return this.pedidosService.listar();
  }

  // HISTORIAL DE PEDIDOS DEL CLIENTE AUTENTICADO
  @Get('mis-pedidos')
  @Roles('CLIENTE')
  @ApiOperation({
    summary: 'Listar los pedidos del cliente autenticado',
    description:
      'Devuelve solo los pedidos vinculados al cliente del token JWT, con sus detalles, presentación/producto, factura y pago.',
  })
  @ApiOkResponse({
    description: 'Pedidos propios con detalle enriquecido',
  })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es CLIENTE' })
  misPedidos(@Req() request: any) {
    return this.pedidosService.misPedidos(request.user?.sub);
  }

  // DETALLE DE UN PEDIDO PROPIO
  @Get('mis-pedidos/:id')
  @Roles('CLIENTE')
  @ApiOperation({
    summary: 'Consultar un pedido propio por ID',
    description:
      'Verifica que el pedido pertenezca al cliente autenticado antes de devolverlo.',
  })
  @ApiParam({ name: 'id', description: 'ID del pedido' })
  @ApiOkResponse({ description: 'Pedido propio encontrado' })
  @ApiNotFoundResponse({
    description: 'El pedido no existe o no pertenece al cliente',
  })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es CLIENTE' })
  buscarMiPedido(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: any,
  ) {
    return this.pedidosService.buscarMioPorId(id, request.user?.sub);
  }

  @Get(':id')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Consultar un pedido por ID (ADMINISTRADOR)' })
  @ApiParam({ name: 'id', description: 'ID del pedido' })
  @ApiOkResponse({ description: 'Pedido encontrado' })
  @ApiNotFoundResponse({ description: 'Pedido no encontrado' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  buscarPorId(@Param('id', ParseIntPipe) id: number) {
    return this.pedidosService.buscarPorId(id);
  }

  @Post()
  @Roles('ADMINISTRADOR')
  @ApiOperation({
    summary: 'Registrar un pedido a nombre de un cliente (ADMINISTRADOR)',
    description:
      'Crea el pedido en estado PENDIENTE y descuenta stock. El detalle indica presentación y cantidad.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['id_cliente', 'detalles'],
      properties: {
        id_cliente: { type: 'integer', example: 7 },
        observaciones: { type: 'string', example: 'Entregar por la tarde' },
        detalles: {
          type: 'array',
          items: {
            type: 'object',
            required: ['id_presentacion', 'cantidad'],
            properties: {
              id_presentacion: { type: 'integer', example: 3 },
              cantidad: { type: 'number', example: 2 },
            },
          },
        },
      },
    },
  })
  @ApiOkResponse({ description: 'Pedido creado' })
  @ApiBadRequestResponse({ description: 'Datos inválidos o stock insuficiente' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  crear(
    @Body()
    datos: {
      id_cliente: number;
      observaciones?: string;
      detalles: {
        id_presentacion: number;
        cantidad: number;
      }[];
    },
  ) {
    return this.pedidosService.crear(datos);
  }

  @Patch(':id/confirmar')
  @Roles('ADMINISTRADOR')
  @ApiOperation({
    summary: 'Confirmar un pedido (PENDIENTE -> CONFIRMADO)',
  })
  @ApiParam({ name: 'id', description: 'ID del pedido' })
  @ApiOkResponse({ description: 'Pedido confirmado' })
  @ApiNotFoundResponse({ description: 'Pedido no encontrado' })
  @ApiBadRequestResponse({ description: 'Transición de estado no permitida' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  confirmar(@Param('id', ParseIntPipe) id: number) {
    return this.pedidosService.confirmar(id);
  }

  @Patch(':id/cancelar')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Cancelar un pedido' })
  @ApiParam({ name: 'id', description: 'ID del pedido' })
  @ApiOkResponse({ description: 'Pedido cancelado' })
  @ApiNotFoundResponse({ description: 'Pedido no encontrado' })
  @ApiBadRequestResponse({ description: 'El pedido no se puede cancelar' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  cancelar(@Param('id', ParseIntPipe) id: number) {
    return this.pedidosService.cancelar(id);
  }
}
