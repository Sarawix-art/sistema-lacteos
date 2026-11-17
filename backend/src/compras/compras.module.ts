import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Compra } from './entities/compra.entity.js';
import { DetalleCompra } from './entities/detalle-compra.entity.js';
import { Presentacion } from '../presentaciones/entities/presentacion.entity.js';
import { Inventario } from '../inventario/entities/inventario.entity.js';

import { ComprasController } from './compras.controller.js';
import { ComprasService } from './compras.service.js';

import { UsuariosModule } from '../usuarios/usuarios.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Compra,
      DetalleCompra,
      Presentacion,
      Inventario,
    ]),
    UsuariosModule,
  ],
  controllers: [ComprasController],
  providers: [ComprasService],
})
export class ComprasModule {}
