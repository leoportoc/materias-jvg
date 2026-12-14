import type { Estado, Materia, Modalidad, Periodo, Plan, Progreso, ProgresoMap } from '../types'

export type EstadoVisual = 'aprobada' | 'cursando' | 'regular' | 'disponible' | 'bloqueada'

export const ESTADO_LABEL: Record<Estado, string> = {
  pendiente: 'Pendiente',
  cursando: 'Cursando',
  regular: 'Cursada aprobada',
  aprobada: 'Aprobada',
}

export const VISUAL_LABEL: Record<EstadoVisual, string> = {
  aprobada: 'Aprobada',
  cursando: 'En curso',
  regular: 'Final pendiente',
  disponible: 'Disponible',
  bloqueada: 'Faltan correlativas',
}

export const MODALIDAD_LABEL: Record<Modalidad, string> = {
  final: 'Examen final',
  promocion: 'Promoción',
  equivalencia: 'Equivalencia',
}

export const MODALIDAD_CORTO: Record<Modalidad, string> = {
  final: 'Final',
  promocion: 'Promoción',
  equivalencia: 'Equivalencia',
}

/** Modalidad de aprobación (los datos viejos solo tenían `equivalencia: true`) */
export const modalidadDe = (pr: Progreso): Modalidad => pr.modalidad ?? (pr.equivalencia ? 'equivalencia' : 'final')

export const PERIODO_LABEL: Record<Periodo, string> = {
  anual: 'Anual',
  '1c': '1° cuatrimestre',
  '2c': '2° cuatrimestre',
  cuat: 'Cuatrimestral',
}

export const PERIODO_CORTO: Record<Periodo, string> = {
  anual: 'Anual',
  '1c': '1° cuat.',
  '2c': '2° cuat.',
  cuat: 'Cuat.',
}

export const ORDINAL = ['', 'Primer', 'Segundo', 'Tercer', 'Cuarto', 'Quinto']

const VACIO: Progreso = { estado: 'pendiente', parciales: [] }

export const progresoDe = (p: ProgresoMap, id: number): Progreso => p[id] ?? VACIO
const estadoDe = (p: ProgresoMap, id: number): Estado => p[id]?.estado ?? 'pendiente'

const tieneCursada = (e: Estado) => e === 'regular' || e === 'aprobada'

export interface Requisito {
  id: number
  tipo: 'cursada' | 'final' | 'simultanea'
  cumple: boolean
}

export function requisitosCursar(m: Materia, p: ProgresoMap): Requisito[] {
  return [
    ...m.cursar.cursadas.map((id) => ({ id, tipo: 'cursada' as const, cumple: tieneCursada(estadoDe(p, id)) })),
    ...m.cursar.finales.map((id) => ({ id, tipo: 'final' as const, cumple: estadoDe(p, id) === 'aprobada' })),
    ...m.cursar.simultaneas.map((id) => ({ id, tipo: 'simultanea' as const, cumple: estadoDe(p, id) !== 'pendiente' })),
  ]
}

export function requisitosRendir(m: Materia, p: ProgresoMap): Requisito[] {
  return m.rendir.finales.map((id) => ({ id, tipo: 'final' as const, cumple: estadoDe(p, id) === 'aprobada' }))
}

export const puedeCursar = (m: Materia, p: ProgresoMap) => requisitosCursar(m, p).every((r) => r.cumple)

export const puedeRendir = (m: Materia, p: ProgresoMap) =>
  estadoDe(p, m.id) === 'regular' && requisitosRendir(m, p).every((r) => r.cumple)

export function estadoVisual(m: Materia, p: ProgresoMap): EstadoVisual {
  const e = estadoDe(p, m.id)
  if (e !== 'pendiente') return e === 'aprobada' ? 'aprobada' : e === 'cursando' ? 'cursando' : 'regular'
  return puedeCursar(m, p) ? 'disponible' : 'bloqueada'
}

/** Materias que tienen a `id` como requisito (para cursar o para rendir) */
export function dependientes(plan: Plan, id: number): Materia[] {
  return plan.materias.filter(
    (m) =>
      m.cursar.cursadas.includes(id) ||
      m.cursar.finales.includes(id) ||
      m.cursar.simultaneas.includes(id) ||
      m.rendir.finales.includes(id),
  )
}

export interface Estadisticas {
  total: number
  aprobadas: number
  regulares: number
  cursando: number
  disponibles: number
  paraRendir: number
  promedio: number | null
  notasContadas: number
  finales: number
  promociones: number
  equivalencias: number
  porcentaje: number
  porAnio: { anio: number; total: number; aprobadas: number; electiva: boolean }[]
}

export function estadisticas(plan: Plan, p: ProgresoMap, incluirElectivas: boolean): Estadisticas {
  const materias = plan.materias.filter((m) => incluirElectivas || !m.electiva)
  const vis = materias.map((m) => estadoVisual(m, p))
  const aprobadasPr = materias.map((m) => progresoDe(p, m.id)).filter((x) => x.estado === 'aprobada')
  const cuantas = (mod: Modalidad) => aprobadasPr.filter((x) => modalidadDe(x) === mod).length
  const notas = aprobadasPr
    .filter((x) => modalidadDe(x) !== 'equivalencia' && typeof x.nota === 'number')
    .map((x) => x.nota as number)
  const anios = [...new Set(materias.map((m) => m.anio))].sort()
  const aprobadas = vis.filter((v) => v === 'aprobada').length

  return {
    total: materias.length,
    aprobadas,
    regulares: vis.filter((v) => v === 'regular').length,
    cursando: vis.filter((v) => v === 'cursando').length,
    disponibles: vis.filter((v) => v === 'disponible').length,
    paraRendir: materias.filter((m) => puedeRendir(m, p)).length,
    promedio: notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null,
    notasContadas: notas.length,
    finales: cuantas('final'),
    promociones: cuantas('promocion'),
    equivalencias: cuantas('equivalencia'),
    porcentaje: materias.length ? aprobadas / materias.length : 0,
    porAnio: anios.map((anio) => {
      const delAnio = materias.filter((m) => m.anio === anio)
      return {
        anio,
        total: delAnio.length,
        aprobadas: delAnio.filter((m) => estadoDe(p, m.id) === 'aprobada').length,
        electiva: delAnio.every((m) => m.electiva),
      }
    }),
  }
}

/** Resumen en palabras de en qué punto de la carrera está (sobre las materias obligatorias) */
export function estadoCarrera(plan: Plan, p: ProgresoMap): { titulo: string; detalle?: string } {
  const core = plan.materias.filter((m) => !m.electiva)
  const est = (m: Materia) => estadoDe(p, m.id)
  if (core.every((m) => est(m) === 'aprobada')) return { titulo: 'Carrera completa', detalle: '¡Felicitaciones!' }

  const cursandoAnios = core.filter((m) => est(m) === 'cursando').map((m) => m.anio)
  const activosAnios = core.filter((m) => est(m) !== 'pendiente').map((m) => m.anio)
  if (!activosAnios.length) return { titulo: 'Por comenzar 1° año' }

  const anio = cursandoAnios.length ? Math.max(...cursandoAnios) : Math.max(...activosAnios)
  const adeuda = core.filter((m) => m.anio < anio && est(m) !== 'aprobada').length
  const detalle = adeuda ? `Adeuda ${adeuda} ${adeuda === 1 ? 'materia' : 'materias'} de años anteriores` : undefined

  if (cursandoAnios.length) return { titulo: `Cursando ${anio}° año`, detalle }
  const delAnio = core.filter((m) => m.anio === anio)
  const pct = delAnio.filter((m) => est(m) === 'aprobada').length / delAnio.length
  if (pct === 1) return { titulo: `Terminó ${anio}° año`, detalle }
  if (pct >= 0.75) return { titulo: `Finalizando ${anio}° año`, detalle }
  return { titulo: `En ${anio}° año`, detalle }
}

export const formatearFecha = (iso?: string) => {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  return d && m && y ? `${d}/${m}/${y}` : iso
}

export const formatearNota = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 2 })
