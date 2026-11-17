
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

@Entity('pago')
export class Pago {
  @PrimaryGeneratedColumn({
    name: 'id_pago',
    type: 'integer',
  })
  id_pago!: number;

  @Column({
    name: 'id_pedido',
    type: 'integer',
    unique: true,
  })
  id_pedido!: number;

  @Column({
    type: 'timestamp',
    nullable: true,
  })
  fecha_pago!: Date | null;

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
  })
  monto!: string;

  @Column({
    type: 'varchar',
    length: 30,
  })
  metodo_pago!: string;

  @Column({
    type: 'varchar',
    length: 20,
    default: 'PENDIENTE',
  })
  estado!: string;
}
