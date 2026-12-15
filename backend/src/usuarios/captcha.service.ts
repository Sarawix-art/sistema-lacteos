import { BadRequestException, Injectable } from '@nestjs/common';
import { randomBytes, randomInt } from 'node:crypto';

type DesafioCaptcha = {
  respuesta: number;
  expiraEn: number;
};

@Injectable()
export class CaptchaService {
  private readonly desafios = new Map<string, DesafioCaptcha>();
  private readonly ttlMs = 5 * 60 * 1000;
  private readonly maxDesafios = 5000;

  generar(): { captcha_id: string; imagen: string; expira_en_segundos: number } {
    this.limpiar();

    const a = randomInt(2, 10);
    const b = randomInt(1, 9);
    const usarSuma = randomInt(0, 2) === 0 || a < b;
    const operandoA = usarSuma ? a : Math.max(a, b);
    const operandoB = usarSuma ? b : Math.min(a, b);
    const respuesta = usarSuma
      ? operandoA + operandoB
      : operandoA - operandoB;
    const expresion = `${operandoA} ${usarSuma ? '+' : '-'} ${operandoB} = ?`;

    const captchaId = randomBytes(16).toString('hex');
    const expiraEn = Date.now() + this.ttlMs;

    this.desafios.set(captchaId, { respuesta, expiraEn });

    return {
      captcha_id: captchaId,
      imagen: this.construirImagenSvg(expresion),
      expira_en_segundos: Math.floor(this.ttlMs / 1000),
    };
  }

  verificar(captchaId: string, respuesta: string): void {
    const id = (captchaId ?? '').trim();
    const valor = (respuesta ?? '').toString().trim();

    if (!id || !valor) {
      throw new BadRequestException(
        'El CAPTCHA es obligatorio. Resuelve la operación mostrada.',
      );
    }

    const desafio = this.desafios.get(id);

    // El desafío se consume en el primer intento para evitar fuerza bruta.
    this.desafios.delete(id);

    if (!desafio || desafio.expiraEn <= Date.now()) {
      throw new BadRequestException(
        'El CAPTCHA expiró o no es válido. Solicita uno nuevo.',
      );
    }

    if (!/^-?\d+$/.test(valor) || Number(valor) !== desafio.respuesta) {
      throw new BadRequestException(
        'La respuesta del CAPTCHA es incorrecta. Intenta con uno nuevo.',
      );
    }
  }

  private limpiar(): void {
    const ahora = Date.now();

    for (const [id, desafio] of this.desafios) {
      if (desafio.expiraEn <= ahora) {
        this.desafios.delete(id);
      }
    }

    while (this.desafios.size >= this.maxDesafios) {
      const primero = this.desafios.keys().next().value as string | undefined;
      if (!primero) break;
      this.desafios.delete(primero);
    }
  }

  private construirImagenSvg(expresion: string): string {
    const ancho = 230;
    const alto = 66;
    const lineas: string[] = [];

    for (let i = 0; i < 5; i++) {
      const x1 = randomInt(0, ancho);
      const y1 = randomInt(0, alto);
      const x2 = randomInt(0, ancho);
      const y2 = randomInt(0, alto);
      const color = ['#93c5fd', '#fca5a5', '#86efac', '#fcd34d'][
        randomInt(0, 4)
      ];
      lineas.push(
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${randomInt(1, 3)}" opacity="0.45" />`,
      );
    }

    const puntos: string[] = [];
    for (let i = 0; i < 18; i++) {
      puntos.push(
        `<circle cx="${randomInt(0, ancho)}" cy="${randomInt(0, alto)}" r="${randomInt(1, 3)}" fill="#cbd5e1" opacity="0.5" />`,
      );
    }

    const rotacion = randomInt(-4, 5);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" role="img" aria-label="CAPTCHA aritmético"><rect width="${ancho}" height="${alto}" fill="#0b1f3a"/>${lineas.join('')}${puntos.join('')}<text x="${ancho / 2}" y="${alto / 2 + 9}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="700" letter-spacing="3" fill="#ffffff" transform="rotate(${rotacion} ${ancho / 2} ${alto / 2})">${expresion}</text></svg>`;

    const base64 = Buffer.from(svg, 'utf8').toString('base64');

    return `data:image/svg+xml;base64,${base64}`;
  }
}
