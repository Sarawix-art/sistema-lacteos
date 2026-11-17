
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

import { Producto } from '../../productos/entities/producto.entity.js';

@Entity('presentacion')
export class Presentacion {
  @PrimaryGeneratedColumn({
    name: 'id_presentacion',
    type: 'integer',
  })
  id_presentacion!: number;

  @Column({
    name: 'id_producto',
    type: 'integer',
  })
  id_producto!: number;

  @ManyToOne(() => Producto, { nullable: false })
  @JoinColumn({ name: 'id_producto' })
  producto!: Producto;

  @Column({
    type: 'varchar',
    length: 80,
  })
  nombre_presentacion!: string;

  @Column({
    type: 'numeric',
    precision: 10,
    scale: 2,
  })
  contenido!: number;

  @Column({
    type: 'varchar',
    length: 20,
  })
  unidad_medida!: string;

  @Column({
    type: 'numeric',
    precision: 10,
    scale: 2,
  })
  precio_venta!: number;

  @Column({
    type: 'boolean',
    default: true,
  })
  activo!: boolean;
}
