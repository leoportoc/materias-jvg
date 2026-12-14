import type { Plan, ProgresoMap } from '../types'
import {
  ESTADO_LABEL,
  MODALIDAD_LABEL,
  PERIODO_LABEL,
  VISUAL_LABEL,
  estadisticas,
  estadoCarrera,
  estadoVisual,
  formatearFecha,
  formatearNota,
  modalidadDe,
  progresoDe,
} from './logic'

const filas = (plan: Plan, p: ProgresoMap) =>
  plan.materias.map((m) => {
    const pr = progresoDe(p, m.id)
    const aprobada = pr.estado === 'aprobada'
    return {
      anio: `${m.anio}°${m.electiva ? ' (electivo)' : ''}`,
      id: m.id,
      nombre: m.nombre,
      periodo: PERIODO_LABEL[m.periodo],
      estado: pr.estado === 'pendiente' ? VISUAL_LABEL[estadoVisual(m, p)] : ESTADO_LABEL[pr.estado],
      modalidad: aprobada ? MODALIDAD_LABEL[modalidadDe(pr)] : '',
      nota: aprobada && modalidadDe(pr) !== 'equivalencia' && pr.nota != null ? formatearNota(pr.nota) : '',
      fecha: aprobada ? formatearFecha(pr.fecha) : '',
      parciales: pr.parciales.map((x) => `${x.nombre}: ${formatearNota(x.nota)}`).join(' · '),
    }
  })

const resumen = (plan: Plan, p: ProgresoMap) => {
  const s = estadisticas(plan, p, false)
  const c = estadoCarrera(plan, p)
  return [
    ['Estado', c.titulo + (c.detalle ? ` — ${c.detalle}` : '')],
    ['Materias aprobadas', `${s.aprobadas} de ${s.total} (${Math.round(s.porcentaje * 100)}%)`],
    ['Promedio', s.promedio != null ? formatearNota(s.promedio) : '—'],
    ['Cursadas con final pendiente', String(s.regulares)],
    ['Cursando', String(s.cursando)],
    ['Disponibles para cursar', String(s.disponibles)],
    ['Aprobadas por examen final', String(s.finales)],
    ['Aprobadas por promoción', String(s.promociones)],
    ['Aprobadas por equivalencia', String(s.equivalencias)],
  ]
}

const nombreArchivo = (ext: string) => `progreso-fisica-jvg-${new Date().toISOString().slice(0, 10)}.${ext}`

export async function exportarExcel(plan: Plan, p: ProgresoMap) {
  const XLSX = await import('xlsx')
  const wb = XLSX.utils.book_new()
  const datos = filas(plan, p).map((f) => ({
    Año: f.anio,
    'N° ref.': f.id,
    Materia: f.nombre,
    Período: f.periodo,
    Estado: f.estado,
    'Aprobada por': f.modalidad,
    Nota: f.nota,
    'Fecha de aprobación': f.fecha,
    Parciales: f.parciales,
  }))
  const hoja = XLSX.utils.json_to_sheet(datos)
  hoja['!cols'] = [{ wch: 14 }, { wch: 8 }, { wch: 46 }, { wch: 16 }, { wch: 18 }, { wch: 16 }, { wch: 8 }, { wch: 18 }, { wch: 40 }]
  XLSX.utils.book_append_sheet(wb, hoja, 'Progreso')
  const hojaResumen = XLSX.utils.aoa_to_sheet([[plan.carrera], [`Instituto ${plan.institucion}`], [], ...resumen(plan, p)])
  hojaResumen['!cols'] = [{ wch: 30 }, { wch: 50 }]
  XLSX.utils.book_append_sheet(wb, hojaResumen, 'Resumen')
  XLSX.writeFile(wb, nombreArchivo('xlsx'))
}

export async function exportarPDF(plan: Plan, p: ProgresoMap) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const indigo: [number, number, number] = [83, 99, 224]

  doc.setFont('helvetica', 'bold').setFontSize(16).text(plan.carrera, 40, 50)
  doc
    .setFont('helvetica', 'normal')
    .setFontSize(10)
    .setTextColor(110)
    .text(`Instituto ${plan.institucion} · Generado el ${new Date().toLocaleDateString('es-AR')}`, 40, 68)
  doc.setTextColor(0)

  autoTable(doc, {
    startY: 84,
    body: resumen(plan, p),
    theme: 'plain',
    styles: { fontSize: 10, cellPadding: 3 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 190 } },
  })

  const colores: Record<string, [number, number, number]> = {
    Aprobada: [24, 148, 107],
    Cursando: [181, 115, 15],
    'Cursada aprobada': [130, 80, 216],
    Disponible: [31, 127, 209],
    'Faltan correlativas': [208, 60, 85],
  }
  const startY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18
  autoTable(doc, {
    startY,
    head: [['Año', 'N°', 'Materia', 'Período', 'Estado', 'Aprobada por', 'Nota', 'Fecha']],
    body: filas(plan, p).map((f) => [f.anio, f.id, f.nombre, f.periodo, f.estado, f.modalidad, f.nota, f.fecha]),
    styles: { fontSize: 8.5, cellPadding: 4 },
    headStyles: { fillColor: indigo },
    alternateRowStyles: { fillColor: [246, 246, 244] },
    columnStyles: {
      0: { cellWidth: 46 },
      1: { cellWidth: 22, halign: 'right' },
      5: { cellWidth: 66 },
      6: { cellWidth: 30, halign: 'center' },
      7: { cellWidth: 54 },
    },
    didParseCell: (d) => {
      if (d.section === 'body' && d.column.index === 4) {
        const c = colores[String(d.cell.raw)]
        if (c) {
          d.cell.styles.textColor = c
          d.cell.styles.fontStyle = 'bold'
        }
      }
    },
  })
  doc.save(nombreArchivo('pdf'))
}
