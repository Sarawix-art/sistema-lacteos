import { api } from './api'

export async function login(correo, password, captcha = {}) {
  const { data } = await api.post('/usuarios/login', {
    correo,
    password,
    captcha_id: captcha.captcha_id,
    captcha_respuesta: captcha.captcha_respuesta,
  })
  return data
}

export async function obtenerCaptcha() {
  const { data } = await api.get('/usuarios/captcha')
  return data
}

export async function registrarCliente(payload) {
  const { data } = await api.post('/usuarios/registro', payload)
  return data
}

export async function cerrarSesion(token) {
  const { data } = await api.post(
    '/usuarios/logout',
    {},
    token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
  )
  return data
}

export async function cambiarPassword(payload) {
  const { data } = await api.patch('/usuarios/cambiar-password', payload)
  return data
}

export async function solicitarRecuperacion(correo) {
  const { data } = await api.post('/usuarios/recuperar-password', { correo })
  return data
}

export async function restablecerPassword(token, password) {
  const { data } = await api.post('/usuarios/restablecer-password', {
    token,
    password,
  })
  return data
}

export async function obtenerPerfil() {
  const { data } = await api.get('/usuarios/perfil')
  return data
}

export async function verificarZonaCliente() {
  const { data } = await api.get('/usuarios/zona-cliente')
  return data
}
