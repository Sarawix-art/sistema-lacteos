import { api } from './api'

export async function listarPresentaciones() {
  const { data } = await api.get('/presentaciones')
  return data
}

export async function obtenerPresentacion(id) {
  const { data } = await api.get(`/presentaciones/${id}`)
  return data
}

export async function crearPresentacion(payload) {
  const { data } = await api.post('/presentaciones', payload)
  return data
}

export async function actualizarPresentacion(id, payload) {
  const { data } = await api.put(`/presentaciones/${id}`, payload)
  return data
}

export async function desactivarPresentacion(id) {
  const { data } = await api.patch(`/presentaciones/${id}/desactivar`)
  return data
}
