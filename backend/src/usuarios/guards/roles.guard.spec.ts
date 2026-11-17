import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { RolesGuard } from './roles.guard.js';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

const listarArchivos = (directorio: string): string[] =>
  readdirSync(directorio, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(directorio, entrada.name);

    if (entrada.isDirectory()) {
      return listarArchivos(ruta);
    }

    return entrada.name.endsWith('.ts') ? [ruta] : [];
  });

const crearContexto = (usuario?: { rol: string }) =>
  ({
    switchToHttp: () => ({
      getRequest: () => ({ user: usuario }),
    }),
    getHandler: () => 'handler',
    getClass: () => 'clase',
  }) as never;

describe('RolesGuard', () => {
  it('permite el acceso cuando el rol del usuario coincide', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(['ADMINISTRADOR']),
    };

    const guard = new RolesGuard(reflector as unknown as Reflector);

    expect(guard.canActivate(crearContexto({ rol: 'ADMINISTRADOR' }))).toBe(
      true,
    );
  });

  it('rechaza un rol que no existe en el sistema, como ADMIN', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(['ADMINISTRADOR']),
    };

    const guard = new RolesGuard(reflector as unknown as Reflector);

    expect(() => guard.canActivate(crearContexto({ rol: 'ADMINISTRADOR' }))).toThrow(
      ForbiddenException,
    );
  });

  it('permite el acceso cuando la ruta no declara roles', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(undefined),
    };

    const guard = new RolesGuard(reflector as unknown as Reflector);

    expect(guard.canActivate(crearContexto())).toBe(true);
  });
});

describe('roles declarados en los controladores', () => {
  it('solo usa ADMINISTRADOR y CLIENTE', () => {
    const roles = new Set<string>();

    for (const archivo of listarArchivos(SRC)) {
      const contenido = readFileSync(archivo, 'utf8');

      for (const coincidencia of contenido.matchAll(/@Roles\('([^']+)'\)/g)) {
        roles.add(coincidencia[1]);
      }
    }

    expect([...roles].sort()).toEqual(['ADMINISTRADOR', 'CLIENTE']);
  });
});
