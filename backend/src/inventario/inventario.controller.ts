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

import { ApiTags } from '@nestjs/swagger';

import { InventarioService } from './inventario.service.js';

import { JwtAuthGuard } from '../usuarios/guards/jwt-auth.guard.js';
import { RolesGuard } from '../usuarios/guards/roles.guard.js';
import { Roles } from '../usuarios/decorators/roles.decorator.js';

@ApiTags('inventario')
@Controller('inventario')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMINISTRADOR')
export class InventarioController {
  constructor(
    private readonly inventarioService: InventarioService,
  ) {}

  @Get()
  findAll() {
    return this.inventarioService.findAll();
  }

  @Get('stock-bajo')
  listarStockBajo() {
    return this.inventarioService.listarStockBajo();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.inventarioService.findOne(id);
  }

  @Post()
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

