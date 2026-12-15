import { api } from './api'

export async function listarPedidos() {
  const { data } = await api.get('/pedidos')
  return data
}

export async function obtenerPedido(id) {
  const { data } = await api.get(`/pedidos/${id}`)
  return data
}

export async function listarMisPedidos() {
  const { data } = await api.get('/pedidos/mis-pedidos')
  return data
}

export async function obtenerMiPedido(id) {
  const { data } = await api.get(`/pedidos/mis-pedidos/${id}`)
  return data
}

export async function crearPedido(payload) {
  const { data } = await api.post('/pedidos', payload)
  return data
}

export async function confirmarPedido(id) {
  const { data } = await api.patch(`/pedidos/${id}/confirmar`)
  return data
}

export async function cancelarPedido(id) {
  const { data } = await api.patch(`/pedidos/${id}/cancelar`)
  return data
}
