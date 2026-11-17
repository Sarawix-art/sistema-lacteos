
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { DetalleCompra } from './detalle-compra.entity.js';

@Entity('compra')
export class Compra {
  @PrimaryGeneratedColumn({ name: 'id_compra', type: 'integer' })
  id_compra!: number;

  @Column({ name: 'id_empresa', type: 'integer' })
  id_empresa!: number;

  @Column({ name: 'id_agencia', type: 'integer', nullable: true })
  id_agencia!: number | null;

  @Column({
    name: 'fecha_compra',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  fecha_compra!: Date;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  total!: string;

  @Column({ type: 'varchar', length: 20, default: 'PENDIENTE' })
  estado!: string;

  @Column({ type: 'text', nullable: true })
  observaciones!: string | null;

  @OneToMany(() => DetalleCompra, detalle => detalle.compra)
  detalles!: Relation<DetalleCompra[]>;
}
