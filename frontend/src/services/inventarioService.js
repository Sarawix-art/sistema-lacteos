import { api } from './api'

export async function listarInventario() {
  const { data } = await api.get('/inventario')
  return data
}

export async function listarStockBajo() {
  const { data } = await api.get('/inventario/stock-bajo')
  return data
}

export async function obtenerInventario(id) {
  const { data } = await api.get(`/inventario/${id}`)
  return data
}

export async function crearInventario(payload) {
  const { data } = await api.post('/inventario', payload)
  return data
}

export async function actualizarCantidad(id, cantidad_actual) {
  const { data } = await api.patch(`/inventario/${id}/cantidad`, {
    cantidad_actual,
  })
  return data
}

export async function actualizarStockMinimo(id, stock_minimo) {
  const { data } = await api.patch(`/inventario/${id}/stock-minimo`, {
    stock_minimo,
  })
  return data
}
