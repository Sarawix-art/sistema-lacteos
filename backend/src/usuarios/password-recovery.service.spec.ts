import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { DataSource, Repository } from 'typeorm';

import { MailService } from '../mail/mail.service.js';
import { PasswordRecoveryService } from './password-recovery.service.js';
import { PasswordService } from './password.service.js';
import { RecuperacionPassword } from './entities/recuperacion-password.entity.js';
import { Usuario } from './entities/usuario.entity.js';

const MENSAJE_GENERICO =
  'Si el correo está registrado, recibirás un enlace de recuperación en los próximos minutos.';

describe('PasswordRecoveryService', () => {
  let usuarioRepository: {
    findOne: ReturnType<typeof vi.fn>;
  };
  let recuperacionRepository: {
    count: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
  };
  let manager: {
    findOne: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };
  let dataSource: { transaction: ReturnType<typeof vi.fn> };
  let mailService: { sendPasswordResetEmail: ReturnType<typeof vi.fn> };
  let configService: { get: ReturnType<typeof vi.fn> };
  let service: PasswordRecoveryService;

  beforeEach(() => {
    usuarioRepository = { findOne: vi.fn() };
    recuperacionRepository = {
      count: vi.fn().mockResolvedValue(0),
      findOne: vi.fn().mockResolvedValue(null),
      update: vi.fn().mockResolvedValue({ affected: 1 }),
      create: vi.fn((datos) => datos),
      save: vi.fn().mockImplementation(async (datos) => ({
        id_recuperacion: 7,
        ...datos,
      })),
    };
    manager = {
      findOne: vi.fn(),
      update: vi.fn().mockResolvedValue({ affected: 1 }),
    };
    dataSource = {
      transaction: vi.fn(async (callback: (m: typeof manager) => unknown) =>
        callback(manager),
      ),
    };
    mailService = {
      sendPasswordResetEmail: vi.fn().mockResolvedValue(undefined),
    };
    configService = {
      get: vi.fn((clave: string) => {
        if (clave === 'PASSWORD_RESET_TTL_MINUTES') {
          return '15';
        }

        if (clave === 'PASSWORD_RESET_URL') {
          return 'http://localhost:5173/restablecer-password';
        }

        return undefined;
      }),
    };

    service = new PasswordRecoveryService(
      usuarioRepository as unknown as Repository<Usuario>,
      recuperacionRepository as unknown as Repository<RecuperacionPassword>,
      dataSource as unknown as DataSource,
      mailService as unknown as MailService,
      configService as unknown as ConfigService,
      new PasswordService(),
    );
  });

  describe('solicitarRecuperacion', () => {
    it('responde el mensaje genérico y no envía correo si el usuario no existe', async () => {
      usuarioRepository.findOne.mockResolvedValue(null);

      const resultado = await service.solicitarRecuperacion(
        'desconocido@example.com',
      );

      expect(resultado.mensaje).toBe(MENSAJE_GENERICO);
      expect(mailService.sendPasswordResetEmail).not.toHaveBeenCalled();
      expect(recuperacionRepository.count).not.toHaveBeenCalled();
    });

    it('guarda solo el hash del token y envía el correo con el enlace', async () => {
      usuarioRepository.findOne.mockResolvedValue({
        id_usuario: 1,
        nombre: 'Ana',
        correo: 'ana@example.com',
      });

      const resultado =
        await service.solicitarRecuperacion('  ANA@example.com ');

      expect(resultado.mensaje).toBe(MENSAJE_GENERICO);
      expect(usuarioRepository.findOne).toHaveBeenCalledWith({
        where: {
          correo: 'ana@example.com',
          activo: true,
        },
      });
      expect(recuperacionRepository.save).toHaveBeenCalledTimes(1);

      const guardado = recuperacionRepository.save.mock.calls[0][0];
      expect(guardado.token_hash).toMatch(/^[a-f0-9]{64}$/);

      const correoEnviado = mailService.sendPasswordResetEmail.mock.calls[0][0];
      const token = new URL(correoEnviado.resetUrl).searchParams.get('token');

      expect(token).toBeTruthy();
      expect(guardado.token_hash).not.toBe(token);
      expect(correoEnviado.correo).toBe('ana@example.com');
      expect(correoEnviado.expiraEnMinutos).toBe(15);
    });

    it('no envía correo si se pide una nueva solicitud dentro del minuto', async () => {
      usuarioRepository.findOne.mockResolvedValue({
        id_usuario: 1,
        nombre: 'Ana',
        correo: 'ana@example.com',
      });
      recuperacionRepository.count.mockResolvedValue(1);
      recuperacionRepository.findOne.mockResolvedValue({
        id_usuario: 1,
        fecha_creacion: new Date(),
      });

      const resultado = await service.solicitarRecuperacion('ana@example.com');

      expect(resultado.mensaje).toBe(MENSAJE_GENERICO);
      expect(mailService.sendPasswordResetEmail).not.toHaveBeenCalled();
      expect(recuperacionRepository.save).not.toHaveBeenCalled();
    });

    it('no envía correo si se superaron las tres solicitudes por hora', async () => {
      usuarioRepository.findOne.mockResolvedValue({
        id_usuario: 1,
        nombre: 'Ana',
        correo: 'ana@example.com',
      });
      recuperacionRepository.count.mockResolvedValue(3);

      const resultado = await service.solicitarRecuperacion('ana@example.com');

      expect(resultado.mensaje).toBe(MENSAJE_GENERICO);
      expect(mailService.sendPasswordResetEmail).not.toHaveBeenCalled();
    });

    it('invalida los tokens pendientes antes de crear uno nuevo', async () => {
      usuarioRepository.findOne.mockResolvedValue({
        id_usuario: 1,
        nombre: 'Ana',
        correo: 'ana@example.com',
      });

      await service.solicitarRecuperacion('ana@example.com');

      expect(recuperacionRepository.update).toHaveBeenCalledWith(
        { id_usuario: 1, usado: false },
        { usado: true },
      );
    });
  });

  describe('restablecerPassword', () => {
    it('rechaza un token inexistente', async () => {
      manager.findOne.mockResolvedValue(null);

      await expect(
        service.restablecerPassword('token-invalido', 'NuevaClave123!'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rechaza un token ya usado', async () => {
      manager.findOne.mockResolvedValue({
        id_usuario: 1,
        usado: true,
        fecha_expiracion: new Date(Date.now() + 60_000),
      });

      await expect(
        service.restablecerPassword('token-usado', 'NuevaClave123!'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rechaza un token expirado', async () => {
      manager.findOne.mockResolvedValue({
        id_usuario: 1,
        usado: false,
        fecha_expiracion: new Date(Date.now() - 1_000),
      });

      await expect(
        service.restablecerPassword('token-vencido', 'NuevaClave123!'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('actualiza la contraseña, limpia el bloqueo y marca los tokens como usados', async () => {
      manager.findOne
        .mockResolvedValueOnce({
          id_usuario: 1,
          usado: false,
          fecha_expiracion: new Date(Date.now() + 60_000),
        })
        .mockResolvedValueOnce({
          id_usuario: 1,
          activo: true,
        });

      const resultado = await service.restablecerPassword(
        'token-valido',
        'NuevaClave123!',
      );

      expect(resultado.mensaje).toBe('Contraseña restablecida correctamente');

      expect(manager.update).toHaveBeenCalledWith(
        RecuperacionPassword,
        { id_usuario: 1, usado: false },
        { usado: true },
      );

      const actualizacionUsuario = manager.update.mock.calls.find(
        (call) => call[0] === Usuario,
      );

      expect(actualizacionUsuario).toBeDefined();
      expect(actualizacionUsuario?.[2].intentos_fallidos).toBe(0);
      expect(actualizacionUsuario?.[2].bloqueado_hasta).toBeNull();
      expect(actualizacionUsuario?.[2].password_hash).toMatch(/^\$2b\$/);
    });
  });
});
