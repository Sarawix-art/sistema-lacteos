
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Inventario } from './entities/inventario.entity.js';
import { InventarioController } from './inventario.controller.js';
import { InventarioService } from './inventario.service.js';

import { Presentacion } from '../presentaciones/entities/presentacion.entity.js';
import { UsuariosModule } from '../usuarios/usuarios.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Inventario, Presentacion]),
    UsuariosModule,
  ],
  controllers: [InventarioController],
  providers: [InventarioService],
})
export class InventarioModule {}
