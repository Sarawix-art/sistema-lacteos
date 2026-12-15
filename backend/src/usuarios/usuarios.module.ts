import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

import { UsuariosController } from './usuarios.controller.js';
import { UsuariosService } from './usuarios.service.js';
import { PasswordRecoveryService } from './password-recovery.service.js';
import { PasswordService } from './password.service.js';
import { CaptchaService } from './captcha.service.js';
import { Usuario } from './entities/usuario.entity.js';
import { RecuperacionPassword } from './entities/recuperacion-password.entity.js';
import { LogAcceso } from '../logs/entities/log-acceso.entity.js';
import { Cliente } from '../clientes/entities/cliente.entity.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { RolesGuard } from './guards/roles.guard.js';
import { MailModule } from '../mail/mail.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Usuario,
      RecuperacionPassword,
      LogAcceso,
      Cliente,
    ]),

    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const secret = configService.get<string>('JWT_SECRET');

        if (!secret) {
          throw new Error('Falta configurar JWT_SECRET en el archivo .env');
        }

        return {
          secret,
          signOptions: {
            expiresIn: '1h',
          },
        };
      },
    }),

    MailModule,
  ],

  controllers: [UsuariosController],

  providers: [
    UsuariosService,
    PasswordRecoveryService,
    PasswordService,
    CaptchaService,
    JwtAuthGuard,
    RolesGuard,
  ],

  exports: [
    UsuariosService,
    PasswordService,
    CaptchaService,
    JwtAuthGuard,
    RolesGuard,
    JwtModule,
  ],
})
export class UsuariosModule {}
