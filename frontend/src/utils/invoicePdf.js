import { jsPDF } from 'jspdf'
import { formatDate, formatDateTime, fullName } from './format'

function money(value) {
  return `Bs ${Number(value || 0).toFixed(2)}`
}

/**
 * Genera un PDF de factura en el navegador a partir de los datos reales
 * de factura + pedido + cliente + presentaciones.
 */
export function descargarFacturaPdf({ factura, pedido, cliente, detalles, estadoPago }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 16
  const contentWidth = pageWidth - margin * 2
  let y = 0

  // Encabezado
  doc.setFillColor(11, 31, 58)
  doc.rect(0, 0, pageWidth, 34, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.text('Lácteos Plus', margin, 15)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text('Agencia Distribuidora', margin, 21)
  doc.text('Sistema de gestión de inventario, ventas y distribución', margin, 26)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text('FACTURA', pageWidth - margin, 14, { align: 'right' })
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(factura.numero_factura ?? '—', pageWidth - margin, 21, { align: 'right' })
  doc.text(`Estado: ${factura.estado ?? '—'}`, pageWidth - margin, 27, { align: 'right' })

  y = 44

  // Datos de emisión y cliente
  doc.setTextColor(100, 116, 139)
  doc.setFontSize(8)
  doc.setFont('helvetica', 'bold')
  doc.text('FECHA DE EMISIÓN', margin, y)
  doc.text('RAZÓN SOCIAL', pageWidth / 2 + 4, y)
  doc.setTextColor(23, 35, 58)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(formatDate(factura.fecha_emision), margin, y + 6)
  doc.text(factura.razon_social ?? '—', pageWidth / 2 + 4, y + 6, {
    maxWidth: contentWidth / 2 - 6,
  })

  y += 14
  doc.setTextColor(100, 116, 139)
  doc.setFontSize(8)
  doc.setFont('helvetica', 'bold')
  doc.text('NIT / CI DEL CLIENTE', margin, y)
  doc.text('PEDIDO ORIGEN', pageWidth / 2 + 4, y)
  doc.setTextColor(23, 35, 58)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(factura.nit_cliente || '—', margin, y + 6)
  doc.text(
    `#${pedido?.id_pedido ?? factura.id_pedido} · ${formatDate(pedido?.fecha_pedido)}`,
    pageWidth / 2 + 4,
    y + 6,
  )

  y += 14
  doc.setTextColor(100, 116, 139)
  doc.setFontSize(8)
  doc.setFont('helvetica', 'bold')
  doc.text('CLIENTE', margin, y)
  doc.setTextColor(23, 35, 58)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(fullName(cliente), margin, y + 6)
  const contacto = [
    cliente?.ci ? `CI: ${cliente.ci}` : null,
    cliente?.telefono ? `Tel: ${cliente.telefono}` : null,
    cliente?.direccion ? cliente.direccion : null,
  ]
    .filter(Boolean)
    .join('  ·  ')
  if (contacto) {
    doc.setFontSize(8.5)
    doc.setTextColor(90, 105, 125)
    doc.text(contacto, margin, y + 11, { maxWidth: contentWidth })
  }

  if (estadoPago) {
    doc.setFontSize(8.5)
    doc.setTextColor(90, 105, 125)
    doc.text(
      `Pago: ${estadoPago.estado ?? '—'} · ${estadoPago.metodo_pago ?? '—'}`,
      pageWidth - margin,
      y + 6,
      { align: 'right' },
    )
  }

  y += 20

  // Tabla de ítems
  doc.setFillColor(242, 246, 252)
  doc.rect(margin, y, contentWidth, 8, 'F')
  doc.setTextColor(100, 116, 139)
  doc.setFontSize(7.5)
  doc.setFont('helvetica', 'bold')
  doc.text('PRODUCTO / PRESENTACIÓN', margin + 2, y + 5.2)
  doc.text('CANT.', pageWidth - margin - 58, y + 5.2, { align: 'right' })
  doc.text('P. UNITARIO', pageWidth - margin - 30, y + 5.2, { align: 'right' })
  doc.text('SUBTOTAL', pageWidth - margin - 2, y + 5.2, { align: 'right' })
  y += 8

  doc.setFont('helvetica', 'normal')
  doc.setTextColor(51, 65, 85)
  doc.setFontSize(8.5)

  detalles.forEach((item) => {
    if (y > 250) {
      doc.addPage()
      y = 20
    }
    const quantity = Number(item.cantidad || 0)
    const price = Number(item.precio_unitario || 0)
    const subtotal = quantity * price
    const title = item.producto || 'Producto'
    const subtitle = item.presentacion || `Presentación #${item.id_presentacion}`
    doc.text(title, margin + 2, y + 4, { maxWidth: contentWidth - 72 })
    doc.setTextColor(120, 135, 155)
    doc.setFontSize(7.5)
    doc.text(subtitle, margin + 2, y + 8, { maxWidth: contentWidth - 72 })
    doc.setTextColor(51, 65, 85)
    doc.setFontSize(8.5)
    doc.text(String(quantity), pageWidth - margin - 58, y + 5, { align: 'right' })
    doc.text(money(price), pageWidth - margin - 30, y + 5, { align: 'right' })
    doc.text(money(subtotal), pageWidth - margin - 2, y + 5, { align: 'right' })
    y += 12
    doc.setDrawColor(226, 232, 240)
    doc.line(margin, y, pageWidth - margin, y)
    y += 2
  })

  // Totales
  y += 6
  const totalsX = pageWidth - margin - 70
  doc.setFontSize(9)
  doc.setTextColor(100, 116, 139)
  doc.text('TOTAL PEDIDO', totalsX, y)
  doc.setTextColor(23, 35, 58)
  doc.text(money(pedido?.total ?? factura.monto_total), pageWidth - margin, y, {
    align: 'right',
  })
  y += 7
  doc.setDrawColor(11, 31, 58)
  doc.setLineWidth(0.5)
  doc.line(totalsX, y, pageWidth - margin, y)
  y += 7
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('TOTAL FACTURADO', totalsX, y)
  doc.text(money(factura.monto_total), pageWidth - margin, y, { align: 'right' })

  // Pie
  y = 274
  doc.setDrawColor(226, 232, 240)
  doc.setLineWidth(0.2)
  doc.line(margin, y, pageWidth - margin, y)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.setTextColor(120, 135, 155)
  doc.text(
    'Documento generado desde el sistema Lácteos Plus con datos registrados en el backend.',
    margin,
    y + 6,
  )
  doc.text(
    `Generado el ${formatDateTime(new Date())}`,
    pageWidth - margin,
    y + 6,
    { align: 'right' },
  )
  if (factura.estado === 'ANULADA') {
    doc.setTextColor(220, 38, 38)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.text('FACTURA ANULADA', margin, y + 13)
  }

  doc.save(`${factura.numero_factura ?? 'factura'}.pdf`)
}
