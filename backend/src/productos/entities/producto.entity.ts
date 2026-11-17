
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

@Entity('producto')
export class Producto {
  @PrimaryGeneratedColumn({
    name: 'id_producto',
    type: 'integer',
  })
  id_producto!: number;

  @Column({
    name: 'id_empresa',
    type: 'integer',
  })
  id_empresa!: number;

  @Column({
    type: 'varchar',
    length: 120,
  })
  nombre!: string;

  @Column({
    type: 'varchar',
    length: 60,
  })
  categoria!: string;

  @Column({
    type: 'text',
    nullable: true,
  })
  descripcion!: string | null;

  @Column({
    type: 'boolean',
    default: true,
  })
  activo!: boolean;

  @Column({
    name: 'fecha_registro',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  fecha_registro!: Date;
}
