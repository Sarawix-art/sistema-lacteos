

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PresentacionesController } from './presentaciones.controller.js';
import { PresentacionesService } from './presentaciones.service.js';

import { Presentacion } from './entities/presentacion.entity.js';
import { Producto } from '../productos/entities/producto.entity.js';

import { UsuariosModule } from '../usuarios/usuarios.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Presentacion, Producto]),
    UsuariosModule,
  ],
  controllers: [PresentacionesController],
  providers: [PresentacionesService],
})
export class PresentacionesModule {}
