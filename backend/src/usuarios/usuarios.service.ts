import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Repository, DataSource } from 'typeorm';

import { Usuario } from './entities/usuario.entity.js';
import { Cliente } from '../clientes/entities/cliente.entity.js';
import { LogAcceso } from '../logs/entities/log-acceso.entity.js';
import { PasswordService } from './password.service.js';
import { CaptchaService } from './captcha.service.js';

export const MAX_INTENTOS_FALLIDOS = 3;
export const BLOQUEO_MINUTOS = 15;

type EventoLog = 'INGRESO' | 'SALIDA' | 'FALLO_LOGIN';

type ContextoSolicitud = {
  ip?: string | null;
  browser?: string | null;
};

type DatosRegistroCliente = {
  nombre: string;
  apellido: string;
  correo: string;
  password: string;
  ci: string;
  telefono: string;
  direccion?: string;
  captcha_id: string;
  captcha_respuesta: string;
};

type EstadoLogin =
  | {
      estado: 'OK';
      usuario: Usuario;
      rol: string;
    }
  | {
      estado: 'CREDENCIALES_INVALIDAS';
      id_usuario: number | null;
    }
  | {
      estado: 'INACTIVO';
      id_usuario: number;
    }
  | {
      estado: 'BLOQUEADO';
      id_usuario: number;
      bloqueado_hasta: Date;
    }
  | {
      estado: 'BLOQUEADO_RECIEN';
      id_usuario: number;
      bloqueado_hasta: Date;
    };

@Injectable()
export class UsuariosService {
  private readonly logger = new Logger(UsuariosService.name);

  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,

    @InjectRepository(LogAcceso)
    private readonly logRepository: Repository<LogAcceso>,

    private readonly jwtService: JwtService,

    private readonly dataSource: DataSource,

    private readonly passwordService: PasswordService,

    private readonly captchaService: CaptchaService,
  ) {}

  // BUSCAR USUARIO POR CORREO
  async buscarPorCorreo(correo: string) {
    return this.usuarioRepository.findOne({
      where: {
        correo: correo.trim().toLowerCase(),
      },
    });
  }

  // INICIAR SESIÓN CON CAPTCHA, BLOQUEO Y REGISTRO DE ACCESO
  async iniciarSesion(
    correo: string,
    password: string,
    captcha: { captcha_id: string; captcha_respuesta: string },
    contexto: ContextoSolicitud = {},
  ) {
    this.captchaService.verificar(
      captcha.captcha_id,
      captcha.captcha_respuesta,
    );

    const correoNormalizado = correo.trim().toLowerCase();

    const resultado = await this.dataSource.transaction<EstadoLogin>(
      async (manager) => {
        const usuario = await manager
          .createQueryBuilder(Usuario, 'usuario')
          .addSelect('usuario.password_hash')
          .where('usuario.correo = :correo', { correo: correoNormalizado })
          .setLock('pessimistic_write')
          .getOne();

        if (!usuario || !usuario.password_hash) {
          return { estado: 'CREDENCIALES_INVALIDAS', id_usuario: null };
        }

        const ahora = new Date();
        const bloqueadoHasta = usuario.bloqueado_hasta
          ? new Date(usuario.bloqueado_hasta)
          : null;
        let intentos = usuario.intentos_fallidos ?? 0;

        if (bloqueadoHasta && bloqueadoHasta.getTime() > ahora.getTime()) {
          return {
            estado: 'BLOQUEADO',
            id_usuario: usuario.id_usuario,
            bloqueado_hasta: bloqueadoHasta,
          };
        }

        if (bloqueadoHasta && bloqueadoHasta.getTime() <= ahora.getTime()) {
          intentos = 0;
        }

        if (!usuario.activo) {
          return { estado: 'INACTIVO', id_usuario: usuario.id_usuario };
        }

        const passwordCorrecta = await this.passwordService.comparar(
          password,
          usuario.password_hash,
        );

        if (!passwordCorrecta) {
          intentos += 1;

          if (intentos >= MAX_INTENTOS_FALLIDOS) {
            const nuevoBloqueo = new Date(
              ahora.getTime() + BLOQUEO_MINUTOS * 60 * 1000,
            );

            await manager.update(
              Usuario,
              { id_usuario: usuario.id_usuario },
              {
                intentos_fallidos: MAX_INTENTOS_FALLIDOS,
                bloqueado_hasta: nuevoBloqueo,
              },
            );

            return {
              estado: 'BLOQUEADO_RECIEN',
              id_usuario: usuario.id_usuario,
              bloqueado_hasta: nuevoBloqueo,
            };
          }

          await manager.update(
            Usuario,
            { id_usuario: usuario.id_usuario },
            {
              intentos_fallidos: intentos,
              bloqueado_hasta: null,
            },
          );

          return {
            estado: 'CREDENCIALES_INVALIDAS',
            id_usuario: usuario.id_usuario,
          };
        }

        // Autenticación correcta: reiniciar el contador de intentos.
        if (intentos !== 0 || usuario.bloqueado_hasta) {
          await manager.update(
            Usuario,
            { id_usuario: usuario.id_usuario },
            {
              intentos_fallidos: 0,
              bloqueado_hasta: null,
            },
          );
        }

        const resultadoRol = await manager.query(
          `
          SELECT CASE
            WHEN EXISTS (
              SELECT 1 FROM administrador
              WHERE id_usuario = $1
            ) THEN 'ADMINISTRADOR'
            WHEN EXISTS (
              SELECT 1 FROM cliente
              WHERE id_usuario = $1
            ) THEN 'CLIENTE'
            ELSE 'SIN_ROL'
          END AS rol
          `,
          [usuario.id_usuario],
        );

        return {
          estado: 'OK',
          usuario,
          rol: resultadoRol[0].rol as string,
        };
      },
    );

    if (resultado.estado === 'CREDENCIALES_INVALIDAS') {
      await this.registrarLog(
        'FALLO_LOGIN',
        resultado.id_usuario,
        contexto,
      );
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }

    if (resultado.estado === 'INACTIVO') {
      await this.registrarLog('FALLO_LOGIN', resultado.id_usuario, contexto);
      throw new UnauthorizedException('La cuenta está desactivada');
    }

    if (resultado.estado === 'BLOQUEADO') {
      await this.registrarLog('FALLO_LOGIN', resultado.id_usuario, contexto);
      const minutos = Math.max(
        1,
        Math.ceil(
          (resultado.bloqueado_hasta.getTime() - Date.now()) / 60000,
        ),
      );
      throw new HttpException(
        {
          mensaje: `Cuenta bloqueada temporalmente por demasiados intentos fallidos. Intenta nuevamente en ${minutos} minuto(s).`,
          bloqueado_hasta: resultado.bloqueado_hasta,
        },
        HttpStatus.LOCKED,
      );
    }

    if (resultado.estado === 'BLOQUEADO_RECIEN') {
      await this.registrarLog('FALLO_LOGIN', resultado.id_usuario, contexto);
      throw new HttpException(
        {
          mensaje: `Cuenta bloqueada temporalmente por ${BLOQUEO_MINUTOS} minutos tras ${MAX_INTENTOS_FALLIDOS} intentos fallidos.`,
          bloqueado_hasta: resultado.bloqueado_hasta,
        },
        HttpStatus.LOCKED,
      );
    }

    const { usuario, rol } = resultado;

    if (rol === 'SIN_ROL') {
      await this.registrarLog('FALLO_LOGIN', usuario.id_usuario, contexto);
      throw new UnauthorizedException(
        'El usuario no tiene un rol asignado',
      );
    }

    const accessToken = await this.jwtService.signAsync({
      sub: usuario.id_usuario,
      correo: usuario.correo,
      rol,
    });

    await this.registrarLog('INGRESO', usuario.id_usuario, contexto);

    return {
      mensaje: 'Inicio de sesión exitoso',
      access_token: accessToken,
      usuario: {
        id_usuario: usuario.id_usuario,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        correo: usuario.correo,
        rol,
      },
    };
  }

  // REGISTRAR SALIDA
  async cerrarSesion(
    idUsuario: number,
    contexto: ContextoSolicitud = {},
  ): Promise<{ mensaje: string }> {
    if (!idUsuario) {
      throw new UnauthorizedException('Token inválido');
    }

    await this.registrarLog('SALIDA', idUsuario, contexto);

    return { mensaje: 'Sesión cerrada correctamente' };
  }

  // REGISTRO PÚBLICO DE CLIENTES (usuario + cliente + rol CLIENTE)
  async registrarCliente(datos: DatosRegistroCliente) {
    this.captchaService.verificar(
      datos.captcha_id,
      datos.captcha_respuesta,
    );

    const nombre = datos.nombre.trim();
    const apellido = datos.apellido.trim();
    const correo = datos.correo.trim().toLowerCase();
    const ci = datos.ci.trim();
    const telefono = datos.telefono.trim();
    const direccion = datos.direccion?.trim() || null;

    if (!nombre || !apellido) {
      throw new BadRequestException(
        'El nombre y apellido son obligatorios',
      );
    }

    if (!ci || !telefono) {
      throw new BadRequestException('El CI y el teléfono son obligatorios');
    }

    // Valida fortaleza antes de abrir la transacción y usa bcrypt costo 12.
    const passwordHash = await this.passwordService.hash(
      datos.password,
      correo,
    );

    try {
      return await this.dataSource.transaction(async (manager) => {
        const usuarioRepo = manager.getRepository(Usuario);
        const clienteRepo = manager.getRepository(Cliente);

        const usuarioExistente = await usuarioRepo.findOne({
          where: { correo },
        });

        if (usuarioExistente) {
          throw new ConflictException(
            'Ya existe un usuario con ese correo electrónico',
          );
        }

        const clienteConCi = await clienteRepo.findOne({
          where: { ci },
        });

        if (clienteConCi) {
          throw new ConflictException('Ya existe un cliente con ese CI');
        }

        const nuevoUsuario = usuarioRepo.create({
          nombre,
          apellido,
          correo,
          password_hash: passwordHash,
          activo: true,
          intentos_fallidos: 0,
          bloqueado_hasta: null,
        });

        const usuarioGuardado = await usuarioRepo.save(nuevoUsuario);

        const nuevoCliente = clienteRepo.create({
          id_usuario: usuarioGuardado.id_usuario,
          nombre,
          apellido,
          ci,
          telefono,
          direccion,
        });

        const clienteGuardado = await clienteRepo.save(nuevoCliente);

        // El rol CLIENTE se deriva de la existencia de la fila en `cliente`.
        return {
          mensaje: 'Cuenta de cliente registrada correctamente',
          usuario: {
            id_usuario: usuarioGuardado.id_usuario,
            nombre: usuarioGuardado.nombre,
            apellido: usuarioGuardado.apellido,
            correo: usuarioGuardado.correo,
            rol: 'CLIENTE',
          },
          cliente: {
            id_cliente: clienteGuardado.id_cliente,
            nombre: clienteGuardado.nombre,
            apellido: clienteGuardado.apellido,
            ci: clienteGuardado.ci,
            telefono: clienteGuardado.telefono,
            direccion: clienteGuardado.direccion,
          },
        };
      });
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      const codigo =
        (error as { code?: string; driverError?: { code?: string } })?.code ??
        (error as { driverError?: { code?: string } })?.driverError?.code;

      if (codigo === '23505') {
        throw new ConflictException(
          'Ya existe un usuario con ese correo electrónico o un cliente con ese CI',
        );
      }

      throw error;
    }
  }

  // CAMBIO DE CONTRASEÑA AUTENTICADO
  async cambiarPassword(
    idUsuario: number,
    passwordActual: string,
    passwordNueva: string,
  ): Promise<{ mensaje: string }> {
    return this.dataSource.transaction(async (manager) => {
      const usuario = await manager
        .createQueryBuilder(Usuario, 'usuario')
        .addSelect('usuario.password_hash')
        .where('usuario.id_usuario = :idUsuario', { idUsuario })
        .setLock('pessimistic_write')
        .getOne();

      if (!usuario || !usuario.password_hash) {
        throw new UnauthorizedException('Usuario no encontrado');
      }

      if (!usuario.activo) {
        throw new UnauthorizedException('La cuenta está desactivada');
      }

      const actualCorrecta = await this.passwordService.comparar(
        passwordActual,
        usuario.password_hash,
      );

      if (!actualCorrecta) {
        throw new BadRequestException(
          'La contraseña actual es incorrecta',
        );
      }

      const esMisma = await this.passwordService.comparar(
        passwordNueva,
        usuario.password_hash,
      );

      if (esMisma) {
        throw new BadRequestException(
          'La nueva contraseña debe ser diferente a la contraseña actual',
        );
      }

      const passwordHash = await this.passwordService.hash(
        passwordNueva,
        usuario.correo,
      );

      await manager.update(
        Usuario,
        { id_usuario: usuario.id_usuario },
        {
          password_hash: passwordHash,
          intentos_fallidos: 0,
          bloqueado_hasta: null,
        },
      );

      return { mensaje: 'Contraseña actualizada correctamente' };
    });
  }

  // CREAR EL ADMINISTRADOR INICIAL
  async crearAdministradorInicial(datos: {
    nombre: string;
    apellido: string;
    correo: string;
    password: string;
  }) {
    const correo = datos.correo.trim().toLowerCase();

    const password_hash = await this.passwordService.hash(
      datos.password,
      correo,
    );

    return this.dataSource.transaction(async (manager) => {
      const usuarioRepo = manager.getRepository(Usuario);

      // Verificar si ya existe un administrador.
      const administradores = await manager.query(
        'SELECT id_usuario FROM administrador LIMIT 1',
      );

      if (administradores.length > 0) {
        throw new ConflictException(
          'Ya existe un administrador. El registro inicial está cerrado.',
        );
      }

      // Verificar que el correo no esté registrado.
      const existente = await usuarioRepo.findOne({
        where: { correo },
      });

      if (existente) {
        throw new ConflictException(
          'Ya existe un usuario con ese correo electrónico',
        );
      }

      // Crear el usuario.
      const nuevoUsuario = usuarioRepo.create({
        nombre: datos.nombre.trim(),
        apellido: datos.apellido.trim(),
        correo,
        password_hash,
      });

      const usuarioGuardado = await usuarioRepo.save(nuevoUsuario);

      // Asignar el rol de administrador.
      await manager.query(
        `INSERT INTO administrador (id_usuario, cargo)
         VALUES ($1, $2)`,
        [usuarioGuardado.id_usuario, 'Administrador del sistema'],
      );

      return {
        mensaje: 'Administrador inicial creado correctamente',
        usuario: {
          id_usuario: usuarioGuardado.id_usuario,
          nombre: usuarioGuardado.nombre,
          apellido: usuarioGuardado.apellido,
          correo: usuarioGuardado.correo,
          rol: 'ADMINISTRADOR',
        },
      };
    });
  }

  private async registrarLog(
    evento: EventoLog,
    idUsuario: number | null,
    contexto: ContextoSolicitud,
  ) {
    try {
      const ip = contexto.ip ? String(contexto.ip).slice(0, 45) : null;
      const browser = contexto.browser
        ? String(contexto.browser).slice(0, 200)
        : 'Desconocido';

      const log = this.logRepository.create({
        id_usuario: idUsuario ?? null,
        ip,
        evento,
        browser,
      });

      await this.logRepository.save(log);
    } catch (error) {
      this.logger.warn(
        `No se pudo registrar el log de acceso (${evento}): ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
