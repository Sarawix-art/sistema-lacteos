import { BadRequestException } from '@nestjs/common';
import { BCRYPT_COST, PasswordService } from './password.service.js';

describe('PasswordService', () => {
  let service: PasswordService;

  beforeEach(() => {
    service = new PasswordService();
  });

  it('clasifica contraseñas débiles, intermedias y fuertes', () => {
    expect(service.evaluarFortaleza('abc').nivel).toBe('DEBIL');
    expect(service.evaluarFortaleza('Password123!').nivel).toBe('DEBIL');
    expect(service.evaluarFortaleza('Segura123!').nivel).toBe('INTERMEDIA');
    expect(service.evaluarFortaleza('ClaveMuySegura123!').nivel).toBe('FUERTE');
  });

  it('rechaza contraseñas comunes aunque tengan símbolos', () => {
    const resultado = service.evaluarFortaleza('Password123!');
    expect(resultado.valida).toBe(false);
    expect(resultado.requisitos.noComun).toBe(false);
  });

  it('rechaza contraseñas con el correo como base', () => {
    const resultado = service.evaluarFortaleza(
      'OtraClave123!',
      'maria.quispe@example.com',
    );
    expect(resultado.valida).toBe(true);

    const contiene = service.evaluarFortaleza(
      'Maria.quispe123!',
      'maria.quispe@example.com',
    );
    expect(contiene.requisitos.noComun).toBe(false);
    expect(contiene.valida).toBe(false);
  });

  it('validarFortaleza lanza BadRequestException si es débil', () => {
    expect(() => service.validarFortaleza('sinmayusculas123!')).toThrow(
      BadRequestException,
    );
    expect(() => service.validarFortaleza('SinNumerosNiSimbolos')).toThrow(
      BadRequestException,
    );
  });

  it('hash usa bcrypt con costo 12 y comparar verifica correctamente', async () => {
    const password = 'ClaveSegura123!';
    const hash = await service.hash(password);

    expect(hash).toMatch(/^\$2[aby]\$12\$/);
    expect(hash).not.toContain(password);
    expect(BCRYPT_COST).toBe(12);
    await expect(service.comparar(password, hash)).resolves.toBe(true);
    await expect(service.comparar('OtraClave123!', hash)).resolves.toBe(false);
  });

  it('hash rechaza contraseñas débiles', async () => {
    await expect(service.hash('debil')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
