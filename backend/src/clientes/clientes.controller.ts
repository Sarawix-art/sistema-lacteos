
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
  Req,
  UseGuards,
} from '@nestjs/common';

import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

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
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar los clientes activos (ADMINISTRADOR)' })
  @ApiOkResponse({ description: 'Listado de clientes' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  listar() {
    return this.clientesService.listar();
  }

  // BUSCAR CLIENTE POR CI
  @Get('buscar')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Buscar un cliente por CI (ADMINISTRADOR)' })
  @ApiQuery({ name: 'ci', required: true, description: 'CI del cliente' })
  @ApiOkResponse({ description: 'Cliente encontrado' })
  @ApiNotFoundResponse({ description: 'Cliente no encontrado' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  buscarPorCi(
    @Query('ci') ci: string,
  ) {
    return this.clientesService.buscarPorCi(ci);
  }

  // PERFIL DEL CLIENTE AUTENTICADO
  @Get('mi-perfil')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CLIENTE')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Obtener el perfil del cliente autenticado',
    description:
      'Resuelve el cliente a partir del usuario del token JWT. Devuelve sus datos de cliente y de cuenta sin exponer la contraseña.',
  })
  @ApiOkResponse({
    description: 'Perfil del cliente autenticado',
    schema: {
      example: {
        rol: 'CLIENTE',
        cliente: {
          id_cliente: 7,
          nombre: 'María',
          apellido: 'Quispe',
          ci: '9876543',
          telefono: '71234567',
          direccion: 'Av. América #123',
        },
        usuario: {
          id_usuario: 9,
          nombre: 'María',
          apellido: 'Quispe',
          correo: 'maria.quispe@example.com',
          activo: true,
          fecha_registro: '2026-01-15T10:30:00.000Z',
        },
      },
    },
  })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es CLIENTE' })
  @ApiNotFoundResponse({
    description: 'El usuario no tiene un cliente asociado',
  })
  obtenerMiPerfil(@Req() request: any) {
    return this.clientesService.obtenerMiPerfil(request.user?.sub);
  }

  // ACTUALIZAR EL PERFIL PROPIO
  @Patch('mi-perfil')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CLIENTE')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Actualizar el perfil del cliente autenticado',
    description:
      'Permite modificar nombre, apellido, CI, teléfono y dirección. Rechaza cambios de correo, contraseña, rol o cualquier campo interno.',
  })
  @ApiOkResponse({
    description: 'Perfil actualizado',
  })
  @ApiBadRequestResponse({
    description:
      'Datos inválidos o intento de modificar campos no permitidos (rol, correo, contraseña, etc.)',
  })
  @ApiConflictResponse({
    description: 'CI ya registrado por otro cliente',
  })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es CLIENTE' })
  @ApiNotFoundResponse({
    description: 'El usuario no tiene un cliente asociado',
  })
  actualizarMiPerfil(
    @Req() request: any,
    @Body()
    datos: {
      nombre?: string;
      apellido?: string;
      ci?: string | null;
      telefono?: string | null;
      direccion?: string | null;
    },
  ) {
    return this.clientesService.actualizarMiPerfil(
      request.user?.sub,
      datos,
    );
  }

  // BUSCAR CLIENTE POR ID
  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consultar un cliente por ID (ADMINISTRADOR)' })
  @ApiParam({ name: 'id', description: 'ID del cliente' })
  @ApiOkResponse({ description: 'Cliente encontrado' })
  @ApiNotFoundResponse({ description: 'Cliente no encontrado' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  buscarPorId(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.clientesService.buscarPorId(id);
  }

  // REGISTRAR CLIENTE CON O SIN CUENTA
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Registrar un cliente desde el panel administrativo',
    description:
      'Crea el cliente y, si se envían correo y contraseña, su cuenta de usuario. Ruta exclusiva de ADMINISTRADOR.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['nombre', 'apellido'],
      properties: {
        nombre: { type: 'string', example: 'María' },
        apellido: { type: 'string', example: 'Quispe' },
        correo: {
          type: 'string',
          nullable: true,
          example: 'maria.quispe@example.com',
          description: 'Opcional; si se envía con password, crea la cuenta.',
        },
        password: {
          type: 'string',
          nullable: true,
          example: 'ClienteSeguro123!',
          description: 'Opcional; debe cumplir la política de contraseñas.',
        },
        ci: { type: 'string', nullable: true, example: '9876543' },
        telefono: { type: 'string', nullable: true, example: '71234567' },
        direccion: { type: 'string', nullable: true, example: 'Av. América #123' },
      },
    },
  })
  @ApiOkResponse({ description: 'Cliente creado' })
  @ApiBadRequestResponse({ description: 'Datos inválidos' })
  @ApiConflictResponse({ description: 'Correo o CI ya registrado' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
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
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar un cliente (ADMINISTRADOR)' })
  @ApiParam({ name: 'id', description: 'ID del cliente' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        nombre: { type: 'string', example: 'María' },
        apellido: { type: 'string', example: 'Quispe' },
        ci: { type: 'string', nullable: true },
        telefono: { type: 'string', nullable: true },
        direccion: { type: 'string', nullable: true },
      },
    },
  })
  @ApiOkResponse({ description: 'Cliente actualizado' })
  @ApiNotFoundResponse({ description: 'Cliente no encontrado' })
  @ApiConflictResponse({ description: 'CI ya registrado' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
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
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Desactivar la cuenta y el cliente (ADMINISTRADOR)',
  })
  @ApiParam({ name: 'id', description: 'ID del cliente' })
  @ApiOkResponse({ description: 'Cliente desactivado' })
  @ApiNotFoundResponse({ description: 'Cliente no encontrado' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  desactivar(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.clientesService.desactivar(id);
  }
}
