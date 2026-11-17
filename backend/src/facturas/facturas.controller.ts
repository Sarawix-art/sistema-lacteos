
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

import { FacturasService } from './facturas.service.js';

import { JwtAuthGuard } from '../usuarios/guards/jwt-auth.guard.js';
import { RolesGuard } from '../usuarios/guards/roles.guard.js';
import { Roles } from '../usuarios/decorators/roles.decorator.js';

@ApiTags('facturas')
@Controller('facturas')
@UseGuards(JwtAuthGuard, RolesGuard)
export class FacturasController {
  constructor(
    private readonly facturasService: FacturasService,
  ) {}

  @Get()
  @Roles('ADMINISTRADOR')
  listar() {
    return this.facturasService.listar();
  }

  @Get(':id')
  @Roles('ADMINISTRADOR')
  buscarPorId(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.facturasService.buscarPorId(id);
  }

  @Post()
  @Roles('ADMINISTRADOR')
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
  anular(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.facturasService.anular(id);
  }
}
