export const ESTADOS_PEDIDO = ['PENDIENTE', 'CONFIRMADO', 'CANCELADO']
export const ESTADOS_COMPRA = ['PENDIENTE', 'RECIBIDA', 'ANULADA']
export const ESTADOS_PAGO = ['PENDIENTE', 'PAGADO', 'RECHAZADO']
export const ESTADOS_FACTURA = ['EMITIDA', 'ANULADA']
export const EVENTOS_LOG = ['INGRESO', 'SALIDA', 'FALLO_LOGIN']
export const METODOS_PAGO = [
  { value: 'EFECTIVO', label: 'Efectivo' },
  { value: 'TRANSFERENCIA', label: 'Transferencia' },
  { value: 'TARJETA', label: 'Tarjeta' },
  { value: 'OTRO', label: 'Otro' },
]
export const ROLES = {
  ADMINISTRADOR: 'Administrador',
  CLIENTE: 'Cliente',
}
export const UNIDADES_MEDIDA = [
  'litro',
  'ml',
  'kg',
  'g',
  'unidad',
  'docena',
  'caja',
  'bolsa',
  'sachet',
]

export const PAGINATION_SIZE = 10
