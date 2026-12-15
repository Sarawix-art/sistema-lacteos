export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_BYTES = 72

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
])

export const PASSWORD_REQUIREMENTS = [
  { key: 'longitud', label: `Mínimo ${PASSWORD_MIN_LENGTH} caracteres` },
  { key: 'mayuscula', label: 'Una letra mayúscula' },
  { key: 'minuscula', label: 'Una letra minúscula' },
  { key: 'numero', label: 'Un número' },
  { key: 'especial', label: 'Un carácter especial' },
  { key: 'noComun', label: 'No ser una contraseña común' },
  { key: 'maximo', label: 'Máximo 72 bytes' },
]

export const STRENGTH_LABELS = {
  DEBIL: 'Débil',
  INTERMEDIA: 'Intermedia',
  FUERTE: 'Fuerte',
}

function byteLength(value) {
  try {
    return new TextEncoder().encode(value).length
  } catch {
    return value.length
  }
}

export function evaluatePasswordStrength(password, correo = '') {
  const valor = password ?? ''
  const normalizado = valor.toLowerCase().replace(/[^a-z0-9]/g, '')
  const localCorreo = String(correo).split('@')[0]?.trim().toLowerCase() ?? ''
  const contieneCorreo =
    localCorreo.length >= 3 && valor.toLowerCase().includes(localCorreo)

  const requisitos = {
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
    maximo: byteLength(valor) <= PASSWORD_MAX_BYTES,
  }

  const puntaje = Object.values(requisitos).filter(Boolean).length
  const cumpleBase = Object.values(requisitos).every(Boolean)
  const nivel = cumpleBase
    ? valor.length >= 12
      ? 'FUERTE'
      : 'INTERMEDIA'
    : 'DEBIL'

  return {
    nivel,
    puntaje,
    requisitos,
    valida: nivel !== 'DEBIL',
    etiqueta: STRENGTH_LABELS[nivel],
  }
}
