
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ProductosController } from './productos.controller.js';
import { ProductosService } from './productos.service.js';
import { Producto } from './entities/producto.entity.js';
import { UsuariosModule } from '../usuarios/usuarios.module.js';
import { JwtAuthGuard } from '../usuarios/guards/jwt-auth.guard.js';
import { RolesGuard } from '../usuarios/guards/roles.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Producto]),
    UsuariosModule,
  ],
  controllers: [ProductosController],
  providers: [
    ProductosService,
    JwtAuthGuard,
    RolesGuard,
  ],
})
export class ProductosModule {}
