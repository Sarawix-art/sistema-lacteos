import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes } from 'node:crypto';
import { DataSource, MoreThan, Repository } from 'typeorm';

import { MailService } from '../mail/mail.service.js';
import { PasswordService } from './password.service.js';
import { RecuperacionPassword } from './entities/recuperacion-password.entity.js';
import { Usuario } from './entities/usuario.entity.js';

const MENSAJE_GENERICO =
  'Si el correo está registrado, recibirás un enlace de recuperación en los próximos minutos.';

const MENSAJE_TOKEN_INVALIDO =
  'El enlace de recuperación es inválido o ha expirado';

const TTL_POR_DEFECTO_MINUTOS = 15;
const ESPERA_MINIMA_MS = 60_000;
const MAXIMO_POR_HORA = 3;

@Injectable()
export class PasswordRecoveryService {
  private readonly logger = new Logger(PasswordRecoveryService.name);

  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,

    @InjectRepository(RecuperacionPassword)
    private readonly recuperacionRepository: Repository<RecuperacionPassword>,

    private readonly dataSource: DataSource,

    private readonly mailService: MailService,

    private readonly configService: ConfigService,

    private readonly passwordService: PasswordService,
  ) {}

  async solicitarRecuperacion(correo: string): Promise<{ mensaje: string }> {
    const correoNormalizado = correo.trim().toLowerCase();

    const usuario = await this.usuarioRepository.findOne({
      where: {
        correo: correoNormalizado,
        activo: true,
      },
    });

    if (!usuario) {
      return { mensaje: MENSAJE_GENERICO };
    }

    const ahora = new Date();
    const haceUnaHora = new Date(ahora.getTime() - 60 * 60 * 1000);

    const solicitudesRecientes = await this.recuperacionRepository.count({
      where: {
        id_usuario: usuario.id_usuario,
        fecha_creacion: MoreThan(haceUnaHora),
      },
    });

    if (solicitudesRecientes >= MAXIMO_POR_HORA) {
      return { mensaje: MENSAJE_GENERICO };
    }

    if (solicitudesRecientes > 0) {
      const ultimaSolicitud = await this.recuperacionRepository.findOne({
        where: { id_usuario: usuario.id_usuario },
        order: { fecha_creacion: 'DESC' },
      });

      if (
        ultimaSolicitud &&
        ahora.getTime() - ultimaSolicitud.fecha_creacion.getTime() <
          ESPERA_MINIMA_MS
      ) {
        return { mensaje: MENSAJE_GENERICO };
      }
    }

    await this.recuperacionRepository.update(
      { id_usuario: usuario.id_usuario, usado: false },
      { usado: true },
    );

    const token = randomBytes(32).toString('base64url');
    const tokenHash = this.hashearToken(token);
    const ttlMinutos = this.obtenerTtlMinutos();
    const fechaExpiracion = new Date(ahora.getTime() + ttlMinutos * 60 * 1000);

    const registro = this.recuperacionRepository.create({
      id_usuario: usuario.id_usuario,
      token_hash: tokenHash,
      fecha_creacion: ahora,
      fecha_expiracion: fechaExpiracion,
      usado: false,
    });

    const guardado = await this.recuperacionRepository.save(registro);

    try {
      await this.mailService.sendPasswordResetEmail({
        correo: usuario.correo,
        nombre: usuario.nombre,
        resetUrl: this.construirUrlRecuperacion(token),
        token,
        expiraEnMinutos: ttlMinutos,
      });
    } catch (error) {
      this.logger.error(
        `No se pudo enviar el correo de recuperación a ${usuario.correo}`,
        error instanceof Error ? error.stack : undefined,
      );

      await this.recuperacionRepository.update(
        { id_recuperacion: guardado.id_recuperacion },
        { usado: true },
      );
    }

    return { mensaje: MENSAJE_GENERICO };
  }

  async restablecerPassword(
    token: string,
    password: string,
  ): Promise<{ mensaje: string }> {
    const tokenHash = this.hashearToken(token.trim());
    // Valida fortaleza y aplica bcrypt costo 12 (mismo mecanismo que registro
    // y cambio de contraseña autenticado).
    const passwordHash = await this.passwordService.hash(password);

    return this.dataSource.transaction(async (manager) => {
      const registro = await manager.findOne(RecuperacionPassword, {
        where: { token_hash: tokenHash },
        lock: { mode: 'pessimistic_write' },
      });

      if (
        !registro ||
        registro.usado ||
        registro.fecha_expiracion.getTime() <= Date.now()
      ) {
        throw new BadRequestException(MENSAJE_TOKEN_INVALIDO);
      }

      const usuario = await manager.findOne(Usuario, {
        where: { id_usuario: registro.id_usuario },
        lock: { mode: 'pessimistic_write' },
      });

      if (!usuario || !usuario.activo) {
        throw new BadRequestException(MENSAJE_TOKEN_INVALIDO);
      }

      await manager.update(
        RecuperacionPassword,
        { id_usuario: usuario.id_usuario, usado: false },
        { usado: true },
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

      return { mensaje: 'Contraseña restablecida correctamente' };
    });
  }

  private hashearToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private obtenerTtlMinutos(): number {
    const valor = this.configService.get<string>('PASSWORD_RESET_TTL_MINUTES');
    const ttl = valor ? Number(valor) : TTL_POR_DEFECTO_MINUTOS;

    if (!Number.isFinite(ttl) || ttl <= 0) {
      return TTL_POR_DEFECTO_MINUTOS;
    }

    return Math.floor(ttl);
  }

  private construirUrlRecuperacion(token: string): string {
    const base =
      this.configService.get<string>('PASSWORD_RESET_URL') ??
      'http://localhost:5173/restablecer-password';

    try {
      const url = new URL(base);
      url.searchParams.set('token', token);

      return url.toString();
    } catch {
      const separador = base.includes('?') ? '&' : '?';

      return `${base}${separador}token=${encodeURIComponent(token)}`;
    }
  }
}
