import { api } from './api'

export async function listarClientes() {
  const { data } = await api.get('/clientes')
  return data
}

export async function buscarClientePorCi(ci) {
  const { data } = await api.get('/clientes/buscar', { params: { ci } })
  return data
}

export async function obtenerCliente(id) {
  const { data } = await api.get(`/clientes/${id}`)
  return data
}

export async function crearCliente(payload) {
  const { data } = await api.post('/clientes', payload)
  return data
}

export async function obtenerMiPerfil() {
  const { data } = await api.get('/clientes/mi-perfil')
  return data
}

export async function actualizarMiPerfil(payload) {
  const { data } = await api.patch('/clientes/mi-perfil', payload)
  return data
}

export async function actualizarCliente(id, payload) {
  const { data } = await api.put(`/clientes/${id}`, payload)
  return data
}

export async function desactivarCliente(id) {
  const { data } = await api.patch(`/clientes/${id}/desactivar`)
  return data
}
