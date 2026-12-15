import { api } from './api'

export async function listarCompras() {
  const { data } = await api.get('/compras')
  return data
}

export async function obtenerCompra(id) {
  const { data } = await api.get(`/compras/${id}`)
  return data
}

export async function crearCompra(payload) {
  const { data } = await api.post('/compras', payload)
  return data
}

export async function recibirCompra(id) {
  const { data } = await api.patch(`/compras/${id}/recibir`)
  return data
}

export async function anularCompra(id) {
  const { data } = await api.patch(`/compras/${id}/anular`)
  return data
}
