
import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Param,
  Body,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';

import { ApiTags } from '@nestjs/swagger';

import { ClientesService } from './clientes.service.js';

import { JwtAuthGuard } from '../usuarios/guards/jwt-auth.guard.js';
import { RolesGuard } from '../usuarios/guards/roles.guard.js';
import { Roles } from '../usuarios/decorators/roles.decorator.js';

@ApiTags('clientes')
@Controller('clientes')
export class ClientesController {
  constructor(
    private readonly clientesService: ClientesService,
  ) {}

  // LISTAR CLIENTES
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  listar() {
    return this.clientesService.listar();
  }

  // BUSCAR CLIENTE POR CI
  @Get('buscar')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  buscarPorCi(
    @Query('ci') ci: string,
  ) {
    return this.clientesService.buscarPorCi(ci);
  }

  // BUSCAR CLIENTE POR ID
  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  buscarPorId(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.clientesService.buscarPorId(id);
  }

  // REGISTRAR CLIENTE CON O SIN CUENTA
  @Post()
  crear(
    @Body()
    datos: {
      nombre: string;
      apellido: string;
      correo?: string;
      password?: string;
      ci?: string | null;
      telefono?: string | null;
      direccion?: string | null;
    },
  ) {
    return this.clientesService.crear(datos);
  }

  // ACTUALIZAR CLIENTE
  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    datos: {
      nombre?: string;
      apellido?: string;
      ci?: string | null;
      telefono?: string | null;
      direccion?: string | null;
    },
  ) {
    return this.clientesService.actualizar(id, datos);
  }

  // DESACTIVAR CUENTA DEL CLIENTE
  @Patch(':id/desactivar')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  desactivar(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.clientesService.desactivar(id);
  }
}
