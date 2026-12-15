import { jsPDF } from 'jspdf'

function texto(value) {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

/**
 * Genera un PDF de reporte a partir de filas ya calculadas en la interfaz.
 * No inventa datos: recibe columnas, filas y un resumen numérico.
 */
export function descargarReportePdf({
  titulo,
  subtitulo,
  columnas,
  filas,
  resumen = [],
}) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 14
  const contentWidth = pageWidth - margin * 2
  let y = 0

  const dibujarEncabezado = () => {
    doc.setFillColor(11, 31, 58)
    doc.rect(0, 0, pageWidth, 30, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(15)
    doc.text('Lácteos Plus', margin, 12)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.text('Sistema de gestión de inventario, ventas y distribución', margin, 18)
    doc.setFontSize(8)
    doc.text(`Generado: ${new Date().toLocaleString('es-BO')}`, margin, 24)
    doc.setTextColor(30, 41, 59)
    y = 38

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.text(titulo, margin, y)
    y += 6

    if (subtitulo) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.5)
      doc.setTextColor(100, 116, 139)
      doc.text(subtitulo, margin, y)
      doc.setTextColor(30, 41, 59)
      y += 6
    }

    if (resumen.length) {
      doc.setFillColor(241, 245, 249)
      doc.roundedRect(margin, y, contentWidth, 8 * resumen.length + 4, 2, 2, 'F')
      y += 6
      doc.setFontSize(9)
      resumen.forEach((linea) => {
        doc.setFont('helvetica', 'bold')
        doc.text(linea.etiqueta, margin + 3, y)
        doc.setFont('helvetica', 'normal')
        doc.text(texto(linea.valor), margin + contentWidth - 3, y, {
          align: 'right',
        })
        y += 8
      })
      y += 4
    }
  }

  const columnWidths = (() => {
    const weights = columnas.map((columna) => columna.peso ?? 1)
    const total = weights.reduce((sum, peso) => sum + peso, 0) || 1
    return weights.map((peso) => (peso / total) * contentWidth)
  })()

  const dibujarCabeceraTabla = () => {
    doc.setFillColor(30, 64, 175)
    doc.rect(margin, y, contentWidth, 8, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    let x = margin + 2
    columnas.forEach((columna, index) => {
      doc.text(
        columna.titulo,
        columna.alineacion === 'right'
          ? x + columnWidths[index] - 4
          : x,
        y + 5.4,
        { align: columna.alineacion === 'right' ? 'right' : 'left' },
      )
      x += columnWidths[index]
    })
    doc.setTextColor(30, 41, 59)
    y += 8
  }

  const nuevaPagina = () => {
    doc.addPage()
    y = 0
    dibujarEncabezado()
    dibujarCabeceraTabla()
  }

  dibujarEncabezado()
  dibujarCabeceraTabla()

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)

  filas.forEach((fila, rowIndex) => {
    if (y + 7 > pageHeight - 16) nuevaPagina()

    if (rowIndex % 2 === 1) {
      doc.setFillColor(248, 250, 252)
      doc.rect(margin, y, contentWidth, 7, 'F')
    }

    let x = margin + 2
    fila.forEach((valor, index) => {
      const columna = columnas[index]
      const ancho = columnWidths[index] - 4
      const textoValor = texto(valor)
      const recortado = doc.splitTextToSize(textoValor, ancho)[0] ?? textoValor
      doc.text(
        recortado,
        columna.alineacion === 'right' ? x + ancho : x,
        y + 4.8,
        { align: columna.alineacion === 'right' ? 'right' : 'left' },
      )
      x += columnWidths[index]
    })

    y += 7
  })

  if (filas.length === 0) {
    doc.setTextColor(100, 116, 139)
    doc.text('Sin registros para el rango seleccionado.', margin + 2, y + 6)
    y += 12
  }

  const totalPaginas = doc.getNumberOfPages()
  for (let page = 1; page <= totalPaginas; page += 1) {
    doc.setPage(page)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(100, 116, 139)
    doc.text(
      `Página ${page} de ${totalPaginas} · Reporte generado desde datos reales del sistema`,
      pageWidth / 2,
      pageHeight - 6,
      { align: 'center' },
    )
  }

  doc.save(`${titulo.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')}.pdf`)
}
