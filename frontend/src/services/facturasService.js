import { api } from './api'

export async function listarFacturas() {
  const { data } = await api.get('/facturas')
  return data
}

export async function obtenerFactura(id) {
  const { data } = await api.get(`/facturas/${id}`)
  return data
}

export async function listarMisFacturas() {
  const { data } = await api.get('/facturas/mis-facturas')
  return data
}

export async function obtenerMiFactura(id) {
  const { data } = await api.get(`/facturas/mis-facturas/${id}`)
  return data
}

export async function emitirFactura(payload) {
  const { data } = await api.post('/facturas', payload)
  return data
}

export async function anularFactura(id) {
  const { data } = await api.patch(`/facturas/${id}/anular`)
  return data
}
