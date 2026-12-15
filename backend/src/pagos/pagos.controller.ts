
import {
  Controller,
  Get,
  Post,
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

import { PagosService } from './pagos.service.js';

import { JwtAuthGuard } from '../usuarios/guards/jwt-auth.guard.js';
import { RolesGuard } from '../usuarios/guards/roles.guard.js';
import { Roles } from '../usuarios/decorators/roles.decorator.js';

@ApiTags('pagos')
@ApiBearerAuth()
@Controller('pagos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PagosController {
  constructor(
    private readonly pagosService: PagosService,
  ) {}

  @Get()
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Listar los pagos registrados' })
  @ApiOkResponse({ description: 'Listado de pagos' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  listar() {
    return this.pagosService.listar();
  }

  @Get(':id')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Consultar un pago por ID' })
  @ApiParam({ name: 'id', description: 'ID del pago' })
  @ApiOkResponse({ description: 'Pago encontrado' })
  @ApiNotFoundResponse({ description: 'Pago no encontrado' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  buscarPorId(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.pagosService.buscarPorId(id);
  }

  @Post()
  @Roles('ADMINISTRADOR')
  @ApiOperation({
    summary: 'Registrar un pago para un pedido',
    description: 'Crea el pago en estado PENDIENTE con el método indicado.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['id_pedido', 'metodo_pago'],
      properties: {
        id_pedido: { type: 'integer', example: 12 },
        metodo_pago: {
          type: 'string',
          enum: ['EFECTIVO', 'TRANSFERENCIA', 'TARJETA', 'OTRO'],
          example: 'EFECTIVO',
        },
      },
    },
  })
  @ApiOkResponse({ description: 'Pago registrado' })
  @ApiBadRequestResponse({ description: 'Datos inválidos' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  registrar(
    @Body()
    datos: {
      id_pedido: number;
      metodo_pago:
        | 'EFECTIVO'
        | 'TRANSFERENCIA'
        | 'TARJETA'
        | 'OTRO';
    },
  ) {
    return this.pagosService.registrar(datos);
  }

  @Patch(':id/confirmar')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Confirmar un pago (PENDIENTE -> PAGADO)' })
  @ApiParam({ name: 'id', description: 'ID del pago' })
  @ApiOkResponse({ description: 'Pago confirmado' })
  @ApiNotFoundResponse({ description: 'Pago no encontrado' })
  @ApiBadRequestResponse({ description: 'Transición de estado no permitida' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  confirmar(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.pagosService.confirmar(id);
  }

  @Patch(':id/rechazar')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Rechazar un pago (PENDIENTE -> RECHAZADO)' })
  @ApiParam({ name: 'id', description: 'ID del pago' })
  @ApiOkResponse({ description: 'Pago rechazado' })
  @ApiNotFoundResponse({ description: 'Pago no encontrado' })
  @ApiBadRequestResponse({ description: 'Transición de estado no permitida' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  rechazar(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.pagosService.rechazar(id);
  }
}
