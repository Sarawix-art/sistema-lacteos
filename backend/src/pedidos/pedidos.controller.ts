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

import { PedidosService } from './pedidos.service.js';

import { JwtAuthGuard } from '../usuarios/guards/jwt-auth.guard.js';
import { RolesGuard } from '../usuarios/guards/roles.guard.js';
import { Roles } from '../usuarios/decorators/roles.decorator.js';

@ApiTags('pedidos')
@Controller('pedidos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PedidosController {
  constructor(private readonly pedidosService: PedidosService) {}

  @Get()
  @Roles('ADMINISTRADOR')
  listar() {
    return this.pedidosService.listar();
  }

  @Get(':id')
  @Roles('ADMINISTRADOR')
  buscarPorId(@Param('id', ParseIntPipe) id: number) {
    return this.pedidosService.buscarPorId(id);
  }

  @Post()
  @Roles('ADMINISTRADOR')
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
  confirmar(@Param('id', ParseIntPipe) id: number) {
    return this.pedidosService.confirmar(id);
  }

  @Patch(':id/cancelar')
  @Roles('ADMINISTRADOR')
  cancelar(@Param('id', ParseIntPipe) id: number) {
    return this.pedidosService.cancelar(id);
  }
}
