import { api } from './api'

export async function listarPagos() {
  const { data } = await api.get('/pagos')
  return data
}

export async function obtenerPago(id) {
  const { data } = await api.get(`/pagos/${id}`)
  return data
}

export async function registrarPago(payload) {
  const { data } = await api.post('/pagos', payload)
  return data
}

export async function confirmarPago(id) {
  const { data } = await api.patch(`/pagos/${id}/confirmar`)
  return data
}

export async function rechazarPago(id) {
  const { data } = await api.patch(`/pagos/${id}/rechazar`)
  return data
}
