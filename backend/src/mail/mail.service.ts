import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

export type PasswordResetEmail = {
  correo: string;
  nombre: string;
  resetUrl: string;
  token: string;
  expiraEnMinutos: number;
};

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly remitente: string;
  private transporterPromise?: Promise<Transporter>;
  private usaEthereal = false;

  constructor(private readonly configService: ConfigService) {
    this.remitente =
      this.configService.get<string>('SMTP_FROM') ??
      'Sistema Lacteos <no-reply@localhost>';
  }

  async sendPasswordResetEmail(datos: PasswordResetEmail): Promise<void> {
    const transporter = await this.obtenerTransporter();

    const info = await transporter.sendMail({
      from: this.remitente,
      to: datos.correo,
      subject: 'Recuperación de contraseña - Sistema Lácteos',
      text: this.crearTexto(datos),
      html: this.crearHtml(datos),
    });

    if (this.usaEthereal) {
      const vistaPrevia = nodemailer.getTestMessageUrl(info);

      this.logger.log(
        `Enlace de recuperación para ${datos.correo}: ${datos.resetUrl}`,
      );

      if (vistaPrevia) {
        this.logger.log(`Vista previa del correo: ${vistaPrevia}`);
      }
    }
  }

  private obtenerTransporter(): Promise<Transporter> {
    if (!this.transporterPromise) {
      this.transporterPromise = this.crearTransporter();
    }

    return this.transporterPromise;
  }

  private async crearTransporter(): Promise<Transporter> {
    const host = this.configService.get<string>('SMTP_HOST');

    if (host) {
      const usuario = this.configService.get<string>('SMTP_USER');
      const password = this.configService.get<string>('SMTP_PASS');

      return nodemailer.createTransport({
        host,
        port: Number(this.configService.get<string>('SMTP_PORT') ?? 587),
        secure: this.configService.get<string>('SMTP_SECURE') === 'true',
        auth:
          usuario && password ? { user: usuario, pass: password } : undefined,
      });
    }

    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'Falta configurar SMTP_HOST para enviar correos en producción',
      );
    }

    const cuenta = await nodemailer.createTestAccount();

    this.usaEthereal = true;
    this.logger.log(`Cuenta temporal de Ethereal creada: ${cuenta.user}`);

    return nodemailer.createTransport({
      host: cuenta.smtp.host,
      port: cuenta.smtp.port,
      secure: cuenta.smtp.secure,
      auth: {
        user: cuenta.user,
        pass: cuenta.pass,
      },
    });
  }

  private crearTexto(datos: PasswordResetEmail): string {
    return [
      `Hola ${datos.nombre},`,
      '',
      'Recibimos una solicitud para restablecer tu contraseña.',
      `Abre este enlace para continuar: ${datos.resetUrl}`,
      '',
      `Token de recuperación: ${datos.token}`,
      `El enlace expira en ${datos.expiraEnMinutos} minutos.`,
      '',
      'Si no solicitaste este cambio, ignora este mensaje.',
    ].join('\n');
  }

  private crearHtml(datos: PasswordResetEmail): string {
    const nombre = this.escaparHtml(datos.nombre);
    const enlace = this.escaparHtml(datos.resetUrl);
    const token = this.escaparHtml(datos.token);

    return `
      <p>Hola ${nombre},</p>
      <p>Recibimos una solicitud para restablecer tu contraseña.</p>
      <p>
        <a href="${enlace}">Restablecer contraseña</a>
      </p>
      <p>Token de recuperación: <code>${token}</code></p>
      <p>El enlace expira en ${datos.expiraEnMinutos} minutos.</p>
      <p>Si no solicitaste este cambio, ignora este mensaje.</p>
    `;
  }

  private escaparHtml(valor: string): string {
    return valor
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }
}
