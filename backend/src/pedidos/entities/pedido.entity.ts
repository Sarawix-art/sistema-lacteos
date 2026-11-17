
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

@Entity('pedido')
export class Pedido {
  @PrimaryGeneratedColumn({
    name: 'id_pedido',
    type: 'integer',
  })
  id_pedido!: number;

  @Column({
    name: 'id_cliente',
    type: 'integer',
  })
  id_cliente!: number;

  @Column({
    name: 'fecha_pedido',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  fecha_pedido!: Date;

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    default: 0,
  })
  total!: number;

  @Column({
    type: 'varchar',
    length: 20,
    default: 'PENDIENTE',
  })
  estado!: string;

  @Column({
    type: 'text',
    nullable: true,
  })
  observaciones!: string | null;
}
