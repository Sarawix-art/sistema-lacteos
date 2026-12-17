
import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { LogsService } from './logs.service.js';

import { JwtAuthGuard } from '../usuarios/guards/jwt-auth.guard.js';
import { RolesGuard } from '../usuarios/guards/roles.guard.js';
import { Roles } from '../usuarios/decorators/roles.decorator.js';

@ApiTags('logs')
@ApiBearerAuth()
@Controller('logs')
@UseGuards(JwtAuthGuard, RolesGuard)
export class LogsController {
  constructor(
    private readonly logsService: LogsService,
  ) {}

  @Get()
  @Roles('ADMINISTRADOR')
  @ApiOperation({
    summary: 'Listar los registros de acceso',
    description:
      'Devuelve los eventos INGRESO, SALIDA y FALLO_LOGIN guardados en PostgreSQL, con los datos públicos del usuario asociado.',
  })
  @ApiOkResponse({ description: 'Listado de logs de acceso' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  listar() {
    return this.logsService.listar();
  }

  @Get(':id')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Consultar un registro de acceso por ID' })
  @ApiParam({ name: 'id', description: 'ID del registro de acceso' })
  @ApiOkResponse({ description: 'Registro de acceso encontrado' })
  @ApiNotFoundResponse({ description: 'Registro de acceso no encontrado' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  buscarPorId(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.logsService.buscarPorId(id);
  }
}

