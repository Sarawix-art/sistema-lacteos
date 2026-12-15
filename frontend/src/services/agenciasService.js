import { api } from './api'

export async function listarAgencias() {
  const { data } = await api.get('/agencias')
  return data
}

export async function obtenerAgencia(id) {
  const { data } = await api.get(`/agencias/${id}`)
  return data
}

export async function crearAgencia(payload) {
  const { data } = await api.post('/agencias', payload)
  return data
}

export async function actualizarAgencia(id, payload) {
  const { data } = await api.put(`/agencias/${id}`, payload)
  return data
}

export async function desactivarAgencia(id) {
  const { data } = await api.patch(`/agencias/${id}/desactivar`)
  return data
}
