
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

@Entity('usuario')
export class Usuario {
  @PrimaryGeneratedColumn({
    name: 'id_usuario',
    type: 'integer',
  })
  id_usuario: number;

  @Column({
    type: 'varchar',
    length: 100,
  })
  nombre: string;

  @Column({
    type: 'varchar',
    length: 100,
  })
  apellido: string;

  @Column({
    type: 'varchar',
    length: 150,
    unique: true,
  })
  correo: string;

  @Column({
    name: 'password_hash',
    type: 'varchar',
    length: 255,
    select: false,
  })
  password_hash: string;

  @Column({
    type: 'boolean',
    default: true,
  })
  activo: boolean;

  @Column({
    type: 'integer',
    default: 0,
  })
  intentos_fallidos: number;

  @Column({
    type: 'timestamp',
    nullable: true,
  })
  bloqueado_hasta: Date | null;

  @Column({
    name: 'fecha_registro',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  fecha_registro: Date;
}
