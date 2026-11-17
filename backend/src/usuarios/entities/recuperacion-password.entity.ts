import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('recuperacion_password')
export class RecuperacionPassword {
  @PrimaryGeneratedColumn({
    name: 'id_recuperacion',
    type: 'integer',
  })
  id_recuperacion!: number;

  @Column({
    name: 'id_usuario',
    type: 'integer',
  })
  id_usuario!: number;

  @Column({
    name: 'token_hash',
    type: 'varchar',
    length: 255,
    unique: true,
  })
  token_hash!: string;

  @Column({
    name: 'fecha_creacion',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  fecha_creacion!: Date;

  @Column({
    name: 'fecha_expiracion',
    type: 'timestamp',
  })
  fecha_expiracion!: Date;

  @Column({
    type: 'boolean',
    default: false,
  })
  usado!: boolean;
}
