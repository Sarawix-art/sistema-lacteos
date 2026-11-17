
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

@Entity('factura')
export class Factura {
  @PrimaryGeneratedColumn({
    name: 'id_factura',
    type: 'integer',
  })
  id_factura!: number;

  @Column({
    name: 'id_pedido',
    type: 'integer',
    unique: true,
  })
  id_pedido!: number;

  @Column({
    name: 'numero_factura',
    type: 'varchar',
    length: 30,
    unique: true,
  })
  numero_factura!: string;

  @Column({
    name: 'fecha_emision',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  fecha_emision!: Date;

  @Column({
    name: 'nit_cliente',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  nit_cliente!: string | null;

  @Column({
    name: 'razon_social',
    type: 'varchar',
    length: 150,
  })
  razon_social!: string;

  @Column({
    name: 'monto_total',
    type: 'numeric',
    precision: 12,
    scale: 2,
  })
  monto_total!: string;

  @Column({
    type: 'varchar',
    length: 20,
    default: 'EMITIDA',
  })
  estado!: string;
}
