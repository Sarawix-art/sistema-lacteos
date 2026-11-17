
import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';

import { ApiTags } from '@nestjs/swagger';

import { EmpresasService } from './empresas.service.js';
import { JwtAuthGuard } from '../usuarios/guards/jwt-auth.guard.js';
import { RolesGuard } from '../usuarios/guards/roles.guard.js';
import { Roles } from '../usuarios/decorators/roles.decorator.js';

@ApiTags('empresas')
@Controller('empresas')
export class EmpresasController {
  constructor(
    private readonly empresasService: EmpresasService,
  ) {}

  @Get()
  listar() {
    return this.empresasService.listar();
  }

  @Get(':id')
  buscarPorId(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.empresasService.buscarPorId(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  crear(
    @Body()
    datos: {
      nombre: string;
      nit?: string | null;
      telefono?: string | null;
      correo?: string | null;
      direccion?: string | null;
    },
  ) {
    return this.empresasService.crear(datos);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    datos: {
      nombre?: string;
      nit?: string | null;
      telefono?: string | null;
      correo?: string | null;
      direccion?: string | null;
    },
  ) {
    return this.empresasService.actualizar(id, datos);
  }

  @Patch(':id/desactivar')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  desactivar(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.empresasService.desactivar(id);
  }
}
