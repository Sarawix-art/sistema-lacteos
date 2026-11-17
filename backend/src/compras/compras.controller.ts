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

import { ApiTags } from '@nestjs/swagger';

import { ComprasService } from './compras.service.js';
import { JwtAuthGuard } from '../usuarios/guards/jwt-auth.guard.js';
import { RolesGuard } from '../usuarios/guards/roles.guard.js';
import { Roles } from '../usuarios/decorators/roles.decorator.js';

@ApiTags('compras')
@Controller('compras')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMINISTRADOR')
export class ComprasController {
  constructor(private readonly comprasService: ComprasService) {}

  @Get()
  listar() {
    return this.comprasService.listar();
  }

  @Get(':id')
  buscarPorId(@Param('id', ParseIntPipe) id: number) {
    return this.comprasService.buscarPorId(id);
  }

  @Post()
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
  recibir(@Param('id', ParseIntPipe) id: number) {
    return this.comprasService.recibir(id);
  }

  @Patch(':id/anular')
  anular(@Param('id', ParseIntPipe) id: number) {
    return this.comprasService.anular(id);
  }
}
