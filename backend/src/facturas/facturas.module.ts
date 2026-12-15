
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { FacturasController } from './facturas.controller.js';
import { FacturasService } from './facturas.service.js';

import { Factura } from './entities/factura.entity.js';
import { Pedido } from '../pedidos/entities/pedido.entity.js';
import { DetallePedido } from '../pedidos/entities/detalle-pedido.entity.js';
import { Cliente } from '../clientes/entities/cliente.entity.js';
import { Presentacion } from '../presentaciones/entities/presentacion.entity.js';
import { Pago } from '../pagos/entities/pago.entity.js';

import { UsuariosModule } from '../usuarios/usuarios.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Factura,
      Pedido,
      DetallePedido,
      Cliente,
      Presentacion,
      Pago,
    ]),
    UsuariosModule,
  ],
  controllers: [FacturasController],
  providers: [FacturasService],
  exports: [FacturasService],
})
export class FacturasModule {}
