import { BadRequestException } from '@nestjs/common';
import { CaptchaService } from './captcha.service.js';

function resolverCaptcha(imagen: string): string {
  const base64 = imagen.split(',')[1];
  const svg = Buffer.from(base64, 'base64').toString('utf8');
  const coincidencia = svg.match(/<text[^>]*>([^<]+)<\/text>/);
  const partes = (coincidencia?.[1] ?? '').match(/^(\d+)\s*([+-])\s*(\d+)/);

  if (!partes) {
    throw new Error('CAPTCHA sin expresión reconocible');
  }

  return String(
    partes[2] === '+'
      ? Number(partes[1]) + Number(partes[3])
      : Number(partes[1]) - Number(partes[3]),
  );
}

describe('CaptchaService', () => {
  it('genera un CAPTCHA con imagen SVG y lo valida una sola vez', () => {
    const service = new CaptchaService();
    const captcha = service.generar();

    expect(captcha.captcha_id).toMatch(/^[a-f0-9]{32}$/);
    expect(captcha.imagen.startsWith('data:image/svg+xml;base64,')).toBe(true);
    expect(captcha.expira_en_segundos).toBe(300);

    const respuesta = resolverCaptcha(captcha.imagen);
    expect(() =>
      service.verificar(captcha.captcha_id, respuesta),
    ).not.toThrow();

    // Un segundo intento con el mismo id debe fallar (un solo uso).
    expect(() =>
      service.verificar(captcha.captcha_id, respuesta),
    ).toThrow(BadRequestException);
  });

  it('rechaza una respuesta incorrecta y consume el desafío', () => {
    const service = new CaptchaService();
    const captcha = service.generar();
    const respuesta = resolverCaptcha(captcha.imagen);

    expect(() =>
      service.verificar(captcha.captcha_id, String(Number(respuesta) + 1)),
    ).toThrow(BadRequestException);
    expect(() =>
      service.verificar(captcha.captcha_id, respuesta),
    ).toThrow(BadRequestException);
  });

  it('rechaza ids inexistentes o respuestas vacías', () => {
    const service = new CaptchaService();

    expect(() => service.verificar('', '5')).toThrow(BadRequestException);
    expect(() => service.verificar('abc', '')).toThrow(BadRequestException);
    expect(() => service.verificar('abc', '5')).toThrow(BadRequestException);
  });
});
