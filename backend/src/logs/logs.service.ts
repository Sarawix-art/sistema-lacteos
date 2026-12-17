
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { LogAcceso } from './entities/log-acceso.entity.js';
import { Usuario } from '../usuarios/entities/usuario.entity.js';

type EventoLog = 'INGRESO' | 'SALIDA' | 'FALLO_LOGIN';

@Injectable()
export class LogsService {
  constructor(
    @InjectRepository(LogAcceso)
    private readonly logRepository: Repository<LogAcceso>,

    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
  ) {}

  async registrar(datos: {
    id_usuario?: number | null;
    ip?: string | null;
    evento: EventoLog;
    browser?: string | null;
  }) {
    const eventosPermitidos: EventoLog[] = [
      'INGRESO',
      'SALIDA',
      'FALLO_LOGIN',
    ];

    if (!eventosPermitidos.includes(datos.evento)) {
      throw new Error('El evento de acceso no es válido');
    }

    const log = this.logRepository.create({
      id_usuario: datos.id_usuario ?? null,
      ip: datos.ip ?? null,
      evento: datos.evento,
      browser: datos.browser ?? null,
    });

    return this.logRepository.save(log);
  }

  async listar() {
    const logs = await this.logRepository.find({
      order: {
        fecha_hora: 'DESC',
      },
    });

    return this.enriquecerConUsuario(logs);
  }

  async buscarPorId(id: number) {
    const log = await this.logRepository.findOne({
      where: { id_log: id },
    });

    if (!log) {
      throw new NotFoundException(
        'Registro de acceso no encontrado',
      );
    }

    const [enriquecido] = await this.enriquecerConUsuario([log]);

    return enriquecido;
  }

  // Agrega los datos públicos del usuario sin alterar la tabla log_acceso.
  private async enriquecerConUsuario(logs: LogAcceso[]) {
    const idsUsuarios = [
      ...new Set(
        logs
          .map((log) => log.id_usuario)
          .filter((id): id is number => typeof id === 'number'),
      ),
    ];

    const usuarios =
      idsUsuarios.length > 0
        ? await this.usuarioRepository.find({
            where: { id_usuario: In(idsUsuarios) },
          })
        : [];

    const usuarioPorId = new Map(
      usuarios.map((usuario) => [usuario.id_usuario, usuario]),
    );

    return logs.map((log) => {
      const usuario =
        log.id_usuario !== null
          ? usuarioPorId.get(log.id_usuario) ?? null
          : null;

      return {
        ...log,
        usuario: usuario
          ? {
              id_usuario: usuario.id_usuario,
              nombre: usuario.nombre,
              apellido: usuario.apellido,
              correo: usuario.correo,
              activo: usuario.activo,
            }
          : null,
      };
    });
  }
}

