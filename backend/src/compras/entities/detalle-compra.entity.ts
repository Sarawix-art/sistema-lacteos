
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { Compra } from './compra.entity.js';
import { Presentacion } from '../../presentaciones/entities/presentacion.entity.js';

@Entity('detalle_compra')
export class DetalleCompra {
  @PrimaryGeneratedColumn({
    name: 'id_detalle_compra',
    type: 'integer',
  })
  id_detalle_compra!: number;

  @Column({ name: 'id_compra', type: 'integer' })
  id_compra!: number;

  @ManyToOne(() => Compra, compra => compra.detalles)
  @JoinColumn({ name: 'id_compra' })
  compra!: Relation<Compra>;

  @Column({ name: 'id_presentacion', type: 'integer' })
  id_presentacion!: number;

  @ManyToOne(() => Presentacion)
  @JoinColumn({ name: 'id_presentacion' })
  presentacion!: Presentacion;

  @Column({ type: 'integer' })
  cantidad!: number;

  @Column({
    name: 'costo_unitario',
    type: 'numeric',
    precision: 10,
    scale: 2,
  })
  costo_unitario!: string;

  @Column({
    type: 'numeric',
    precision: 10,
    scale: 2,
    insert: false,
    update: false,
  })
  subtotal!: string;
}
