
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
} from 'typeorm';

import { Presentacion } from '../../presentaciones/entities/presentacion.entity.js';

@Entity('inventario')
export class Inventario {
  @PrimaryGeneratedColumn({
    name: 'id_inventario',
    type: 'integer',
  })
  id_inventario!: number;

  @Column({
    name: 'id_presentacion',
    type: 'integer',
    unique: true,
  })
  id_presentacion!: number;

  @OneToOne(() => Presentacion)
  @JoinColumn({ name: 'id_presentacion' })
  presentacion!: Presentacion;

  @Column({
    name: 'cantidad_actual',
    type: 'integer',
    default: 0,
  })
  cantidad_actual!: number;

  @Column({
    name: 'stock_minimo',
    type: 'integer',
    default: 0,
  })
  stock_minimo!: number;

  @Column({
    name: 'fecha_actualizacion',
    type: 'timestamp without time zone',
    default: () => 'CURRENT_TIMESTAMP',
  })
  fecha_actualizacion!: Date;
}
