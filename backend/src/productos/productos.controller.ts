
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

import { ProductosService } from './productos.service.js';
import { JwtAuthGuard } from '../usuarios/guards/jwt-auth.guard.js';
import { RolesGuard } from '../usuarios/guards/roles.guard.js';
import { Roles } from '../usuarios/decorators/roles.decorator.js';

@ApiTags('productos')
@Controller('productos')
export class ProductosController {
  constructor(
    private readonly productosService: ProductosService,
  ) {}

  // LISTAR PRODUCTOS
  @Get()
  @ApiOperation({ summary: 'Listar los productos activos' })
  @ApiOkResponse({ description: 'Listado de productos' })
  listar() {
    return this.productosService.listar();
  }

  // BUSCAR PRODUCTO POR ID
  @Get(':id')
  @ApiOperation({ summary: 'Consultar un producto por ID' })
  @ApiParam({ name: 'id', description: 'ID del producto' })
  @ApiOkResponse({ description: 'Producto encontrado' })
  @ApiNotFoundResponse({ description: 'Producto no encontrado' })
  buscarPorId(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.productosService.buscarPorId(id);
  }

  // CREAR PRODUCTO
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Registrar un producto (ADMINISTRADOR)' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['id_empresa', 'nombre', 'categoria'],
      properties: {
        id_empresa: { type: 'integer', example: 1 },
        nombre: { type: 'string', example: 'Leche entera' },
        categoria: { type: 'string', example: 'Leche' },
        descripcion: { type: 'string', nullable: true, example: 'Leche entera de vaca' },
      },
    },
  })
  @ApiOkResponse({ description: 'Producto creado' })
  @ApiBadRequestResponse({ description: 'Datos inválidos' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  crear(
    @Body()
    datos: {
      id_empresa: number;
      nombre: string;
      categoria: string;
      descripcion?: string | null;
    },
  ) {
    return this.productosService.crear(datos);
  }

  // ACTUALIZAR PRODUCTO
  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar un producto (ADMINISTRADOR)' })
  @ApiParam({ name: 'id', description: 'ID del producto' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        id_empresa: { type: 'integer', example: 1 },
        nombre: { type: 'string', example: 'Leche entera' },
        categoria: { type: 'string', example: 'Leche' },
        descripcion: { type: 'string', nullable: true },
      },
    },
  })
  @ApiOkResponse({ description: 'Producto actualizado' })
  @ApiNotFoundResponse({ description: 'Producto no encontrado' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    datos: {
      id_empresa?: number;
      nombre?: string;
      categoria?: string;
      descripcion?: string | null;
    },
  ) {
    return this.productosService.actualizar(id, datos);
  }

  // DESACTIVAR PRODUCTO
  @Patch(':id/desactivar')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Desactivar un producto (ADMINISTRADOR)' })
  @ApiParam({ name: 'id', description: 'ID del producto' })
  @ApiOkResponse({ description: 'Producto desactivado' })
  @ApiNotFoundResponse({ description: 'Producto no encontrado' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es ADMINISTRADOR' })
  desactivar(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.productosService.desactivar(id);
  }
}
