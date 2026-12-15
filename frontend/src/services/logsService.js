import { api } from './api'

export async function listarLogs() {
  const { data } = await api.get('/logs')
  return data
}

export async function obtenerLog(id) {
  const { data } = await api.get(`/logs/${id}`)
  return data
}
