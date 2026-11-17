
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

@Entity('detalle_pedido')
export class DetallePedido {
  @PrimaryGeneratedColumn({
    name: 'id_detalle_pedido',
    type: 'integer',
  })
  id_detalle_pedido!: number;

  @Column({
    name: 'id_pedido',
    type: 'integer',
  })
  id_pedido!: number;

  @Column({
    name: 'id_presentacion',
    type: 'integer',
  })
  id_presentacion!: number;

  @Column({
    type: 'integer',
  })
  cantidad!: number;

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
  })
  precio_unitario!: number;

  @Column({
    type: 'numeric',
    insert: false,
    update: false,
    nullable: true,
  })
  subtotal!: number;
}
