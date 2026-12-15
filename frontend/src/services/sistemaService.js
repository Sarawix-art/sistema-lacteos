import { api } from './api'

export async function verificarSalud() {
  const { data } = await api.get('/api/health/db')
  return data
}
