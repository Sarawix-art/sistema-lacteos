
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PagosController } from './pagos.controller.js';
import { PagosService } from './pagos.service.js';

import { Pago } from './entities/pago.entity.js';
import { Pedido } from '../pedidos/entities/pedido.entity.js';
import { UsuariosModule } from '../usuarios/usuarios.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Pago,
      Pedido,
    ]),
    UsuariosModule,
  ],
  controllers: [PagosController],
  providers: [PagosService],
  exports: [PagosService],
})
export class PagosModule {}
