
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

import { ApiTags } from '@nestjs/swagger';

import { PagosService } from './pagos.service.js';

import { JwtAuthGuard } from '../usuarios/guards/jwt-auth.guard.js';
import { RolesGuard } from '../usuarios/guards/roles.guard.js';
import { Roles } from '../usuarios/decorators/roles.decorator.js';

@ApiTags('pagos')
@Controller('pagos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PagosController {
  constructor(
    private readonly pagosService: PagosService,
  ) {}

  @Get()
  @Roles('ADMINISTRADOR')
  listar() {
    return this.pagosService.listar();
  }

  @Get(':id')
  @Roles('ADMINISTRADOR')
  buscarPorId(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.pagosService.buscarPorId(id);
  }

  @Post()
  @Roles('ADMINISTRADOR')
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
  confirmar(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.pagosService.confirmar(id);
  }

  @Patch(':id/rechazar')
  @Roles('ADMINISTRADOR')
  rechazar(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.pagosService.rechazar(id);
  }
}
