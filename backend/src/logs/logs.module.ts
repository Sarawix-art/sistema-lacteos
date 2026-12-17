
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { LogsController } from './logs.controller.js';
import { LogsService } from './logs.service.js';
import { LogAcceso } from './entities/log-acceso.entity.js';
import { Usuario } from '../usuarios/entities/usuario.entity.js';

import { UsuariosModule } from '../usuarios/usuarios.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([LogAcceso, Usuario]),
    UsuariosModule,
  ],
  controllers: [LogsController],
  providers: [LogsService],
  exports: [LogsService],
})
export class LogsModule {}

