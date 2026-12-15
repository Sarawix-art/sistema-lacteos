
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
  @ApiOperation({ summary: 'Listar las empresas activas' })
  @ApiOkResponse({ description: 'Listado de empresas' })
  listar() {
    return this.empresasService.listar();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar una empresa por ID' })
  @ApiParam({ name: 'id', description: 'ID de la empresa' })
  @ApiOkResponse({ description: 'Empresa encontrada' })
  @ApiNotFoundResponse({ description: 'Empresa no encontrada' })
  buscarPorId(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.empresasService.buscarPorId(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Registrar una empresa proveedora (ADMINISTRADOR)' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['nombre'],
      properties: {
        nombre: { type: 'string', example: 'Lácteos del Valle' },
        nit: { type: 'string', nullable: true, example: '123456789' },
        telefono: { type: 'string', nullable: true, example: '71234567' },
        correo: { type: 'string', nullable: true, example: 'contacto@example.com' },
        direccion: { type: 'string', nullable: true, example: 'Av. Industrial #45' },
      },
    },
  })
  @ApiOkResponse({ description: 'Empresa creada' })
  @ApiBadRequestResponse({ description: 'Datos inválidos' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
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
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar una empresa (ADMINISTRADOR)' })
  @ApiParam({ name: 'id', description: 'ID de la empresa' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        nombre: { type: 'string', example: 'Lácteos del Valle' },
        nit: { type: 'string', nullable: true },
        telefono: { type: 'string', nullable: true },
        correo: { type: 'string', nullable: true },
        direccion: { type: 'string', nullable: true },
      },
    },
  })
  @ApiOkResponse({ description: 'Empresa actualizada' })
  @ApiNotFoundResponse({ description: 'Empresa no encontrada' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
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
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Desactivar una empresa (ADMINISTRADOR)' })
  @ApiParam({ name: 'id', description: 'ID de la empresa' })
  @ApiOkResponse({ description: 'Empresa desactivada' })
  @ApiNotFoundResponse({ description: 'Empresa no encontrada' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  desactivar(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.empresasService.desactivar(id);
  }
}
