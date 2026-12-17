
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

@Entity('log_acceso')
export class LogAcceso {
  @PrimaryGeneratedColumn({
    name: 'id_log',
    type: 'integer',
  })
  id_log!: number;

  @Column({
    name: 'id_usuario',
    type: 'integer',
    nullable: true,
  })
  id_usuario!: number | null;

  @Column({
    type: 'varchar',
    length: 45,
    nullable: true,
  })
  ip!: string | null;

  @Column({
    type: 'varchar',
    length: 20,
  })
  evento!: string;

  @Column({
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  browser!: string | null;

  @Column({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  fecha_hora!: Date;
}
