
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

@Entity('cliente')
export class Cliente {
  @PrimaryGeneratedColumn({
    name: 'id_cliente',
    type: 'integer',
  })
  id_cliente!: number;

  @Column({
    name: 'id_usuario',
    type: 'integer',
    nullable: true,
    unique: true,
  })
  id_usuario!: number | null;

  @Column({
    type: 'varchar',
    length: 100,
  })
  nombre!: string;

  @Column({
    type: 'varchar',
    length: 100,
  })
  apellido!: string;

  @Column({
    type: 'varchar',
    length: 20,
    nullable: true,
    unique: true,
  })
  ci!: string | null;

  @Column({
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  telefono!: string | null;

  @Column({
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  direccion!: string | null;
}
