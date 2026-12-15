import { api } from './api'

export async function listarProductos() {
  const { data } = await api.get('/productos')
  return data
}

export async function obtenerProducto(id) {
  const { data } = await api.get(`/productos/${id}`)
  return data
}

export async function crearProducto(payload) {
  const { data } = await api.post('/productos', payload)
  return data
}

export async function actualizarProducto(id, payload) {
  const { data } = await api.put(`/productos/${id}`, payload)
  return data
}

export async function desactivarProducto(id) {
  const { data } = await api.patch(`/productos/${id}/desactivar`)
  return data
}
