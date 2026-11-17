
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Agencia } from './entities/agencia.entity.js';
import { AgenciasController } from './agencias.controller.js';
import { AgenciasService } from './agencias.service.js';
import { UsuariosModule } from '../usuarios/usuarios.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Agencia]),
    UsuariosModule,
  ],
  controllers: [AgenciasController],
  providers: [AgenciasService],
})
export class AgenciasModule {}
