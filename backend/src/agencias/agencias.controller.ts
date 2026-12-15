
import {
  Controller,
  Get,
  Post,
  Put,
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

import { AgenciasService } from './agencias.service.js';
import { JwtAuthGuard } from '../usuarios/guards/jwt-auth.guard.js';
import { RolesGuard } from '../usuarios/guards/roles.guard.js';
import { Roles } from '../usuarios/decorators/roles.decorator.js';

@ApiTags('agencias')
@Controller('agencias')
export class AgenciasController {
  constructor(private readonly agenciasService: AgenciasService) {}

  @Get()
  @ApiOperation({ summary: 'Listar las agencias activas' })
  @ApiOkResponse({ description: 'Listado de agencias' })
  listar() {
    return this.agenciasService.listar();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar una agencia por ID' })
  @ApiParam({ name: 'id', description: 'ID de la agencia' })
  @ApiOkResponse({ description: 'Agencia encontrada' })
  @ApiNotFoundResponse({ description: 'Agencia no encontrada' })
  buscarPorId(@Param('id', ParseIntPipe) id: number) {
    return this.agenciasService.buscarPorId(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Registrar una agencia (ADMINISTRADOR)' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['nombre'],
      properties: {
        nombre: { type: 'string', example: 'Agencia Central' },
        direccion: { type: 'string', nullable: true, example: 'Av. América #123' },
        telefono: { type: 'string', nullable: true, example: '71234567' },
        id_empresa: { type: 'integer', nullable: true, example: 1 },
      },
    },
  })
  @ApiOkResponse({ description: 'Agencia creada' })
  @ApiBadRequestResponse({ description: 'Datos inválidos' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  crear(@Body() datos: any) {
    return this.agenciasService.crear(datos);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar una agencia (ADMINISTRADOR)' })
  @ApiParam({ name: 'id', description: 'ID de la agencia' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        nombre: { type: 'string', example: 'Agencia Central' },
        direccion: { type: 'string', nullable: true },
        telefono: { type: 'string', nullable: true },
        id_empresa: { type: 'integer', nullable: true },
      },
    },
  })
  @ApiOkResponse({ description: 'Agencia actualizada' })
  @ApiNotFoundResponse({ description: 'Agencia no encontrada' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() datos: any,
  ) {
    return this.agenciasService.actualizar(id, datos);
  }

  @Patch(':id/desactivar')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Desactivar una agencia (ADMINISTRADOR)' })
  @ApiParam({ name: 'id', description: 'ID de la agencia' })
  @ApiOkResponse({ description: 'Agencia desactivada' })
  @ApiNotFoundResponse({ description: 'Agencia no encontrada' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  desactivar(@Param('id', ParseIntPipe) id: number) {
    return this.agenciasService.desactivar(id);
  }
}
