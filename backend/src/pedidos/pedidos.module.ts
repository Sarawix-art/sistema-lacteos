
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PedidosController } from './pedidos.controller.js';
import { PedidosService } from './pedidos.service.js';

import { Pedido } from './entities/pedido.entity.js';
import { DetallePedido } from './entities/detalle-pedido.entity.js';

import { Inventario } from '../inventario/entities/inventario.entity.js';
import { Presentacion } from '../presentaciones/entities/presentacion.entity.js';
import { Cliente } from '../clientes/entities/cliente.entity.js';
import { Factura } from '../facturas/entities/factura.entity.js';
import { Pago } from '../pagos/entities/pago.entity.js';

import { UsuariosModule } from '../usuarios/usuarios.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Pedido,
      DetallePedido,
      Inventario,
      Presentacion,
      Cliente,
      Factura,
      Pago,
    ]),
    UsuariosModule,
  ],
  controllers: [PedidosController],
  providers: [PedidosService],
  exports: [PedidosService],
})
export class PedidosModule {}

