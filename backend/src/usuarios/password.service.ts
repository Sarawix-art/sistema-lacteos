import { BadRequestException, Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

export const BCRYPT_COST = 12;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_BYTES = 72;

export type NivelFortaleza = 'DEBIL' | 'INTERMEDIA' | 'FUERTE';

export type RequisitosFortaleza = {
  longitud: boolean;
  mayuscula: boolean;
  minuscula: boolean;
  numero: boolean;
  especial: boolean;
  noComun: boolean;
};

export type ResultadoFortaleza = {
  nivel: NivelFortaleza;
  puntaje: number;
  requisitos: RequisitosFortaleza;
  valida: boolean;
  mensaje: string;
};

const CONTRASENAS_COMUNES = new Set([
  '123456',
  '1234567',
  '12345678',
  '123456789',
  '1234567890',
  '111111',
  '11111111',
  '000000',
  '00000000',
  'abc123',
  'abc12345',
  'admin',
  'admin123',
  'admin1234',
  'asdfghjk',
  'bienvenido',
  'clave123',
  'contrasena',
  'contraseña',
  'dragon',
  'futbol',
  'hola1234',
  'iloveyou',
  'lacteos123',
  'letmein',
  'mariposa',
  'monkey',
  'password',
  'password1',
  'password123',
  'princesa',
  'qwerty',
  'qwerty123',
  'qwertyuiop',
  'superman',
  'welcome',
  'welcome1',
  'usuario123',
  'usuario1234',
]);

@Injectable()
export class PasswordService {
  evaluarFortaleza(
    password: string,
    correo?: string | null,
  ): ResultadoFortaleza {
    const valor = password ?? '';
    const normalizado = valor.toLowerCase().replace(/[^a-z0-9]/g, '');
    const localCorreo = correo?.split('@')[0]?.trim().toLowerCase() ?? '';
    const contieneCorreo =
      localCorreo.length >= 3 && valor.toLowerCase().includes(localCorreo);

    const requisitos: RequisitosFortaleza = {
      longitud: valor.length >= PASSWORD_MIN_LENGTH,
      mayuscula: /[A-Z]/.test(valor),
      minuscula: /[a-z]/.test(valor),
      numero: /[0-9]/.test(valor),
      especial: /[^A-Za-z0-9]/.test(valor),
      noComun:
        valor.length > 0 &&
        !CONTRASENAS_COMUNES.has(valor.toLowerCase()) &&
        !CONTRASENAS_COMUNES.has(normalizado) &&
        !contieneCorreo,
    };

    const puntaje = Object.values(requisitos).filter(Boolean).length;
    const cumpleBase = Object.values(requisitos).every(Boolean);
    const bytesValidos = Buffer.byteLength(valor, 'utf8') <= PASSWORD_MAX_BYTES;

    let nivel: NivelFortaleza = 'DEBIL';

    if (cumpleBase && bytesValidos) {
      nivel = valor.length >= 12 ? 'FUERTE' : 'INTERMEDIA';
    }

    const valida = nivel !== 'DEBIL';
    const faltantes: string[] = [];

    if (!requisitos.longitud) {
      faltantes.push(`al menos ${PASSWORD_MIN_LENGTH} caracteres`);
    }
    if (!requisitos.mayuscula) faltantes.push('una letra mayúscula');
    if (!requisitos.minuscula) faltantes.push('una letra minúscula');
    if (!requisitos.numero) faltantes.push('un número');
    if (!requisitos.especial) faltantes.push('un carácter especial');
    if (!requisitos.noComun) {
      faltantes.push('no ser una contraseña común ni contener tu correo');
    }
    if (!bytesValidos) {
      faltantes.push(`no superar los ${PASSWORD_MAX_BYTES} bytes`);
    }

    const mensaje = valida
      ? `Contraseña ${nivel.toLowerCase()}`
      : `La contraseña es débil. Debe cumplir: ${faltantes.join(', ')}.`;

    return { nivel, puntaje, requisitos, valida, mensaje };
  }

  validarFortaleza(
    password: string,
    correo?: string | null,
  ): ResultadoFortaleza {
    const resultado = this.evaluarFortaleza(password, correo);

    if (!resultado.valida) {
      throw new BadRequestException(resultado.mensaje);
    }

    return resultado;
  }

  async hash(password: string, correo?: string | null): Promise<string> {
    this.validarFortaleza(password, correo);

    return bcrypt.hash(password, BCRYPT_COST);
  }

  async comparar(password: string, hash: string): Promise<boolean> {
    if (!password || !hash) return false;

    return bcrypt.compare(password, hash);
  }
}
