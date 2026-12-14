import * as XLSX from 'xlsx'
import type { Materia, Periodo, Plan } from '../types'

/**
 * Convierte la hoja "Correlatividades" del Excel del instituto en un Plan.
 *
 * Formato esperado (el del Excel oficial):
 *   Año | Unidad Curricular | N° ref. | Cursar: cursada de | Cursar: final de | Rendir: final de
 * Los requisitos se escriben con los nombres de las materias (uno por línea);
 * "en simultáneo" marca las que se pueden estar cursando a la vez.
 */

const STOP = new Set(['el', 'la', 'las', 'los', 'de', 'del', 'para', 'y', 'e', 'en'])
const IGNORAR = new Set(['simultaneo', 'simultanea', 'o', 'aprobada', 'aprobadas', 'aprobado', 'aprobados'])
const PERIODO_EN_NOMBRE = /\((?:\s*(\d)\s*°)?\s*cuat\.?\s*\)/i

/**
 * La hoja de correlatividades no indica el cuatrimestre; estos vienen de la hoja de
 * seguimiento del Excel. Una materia que no figure acá se toma como anual.
 */
const PERIODOS_CONOCIDOS: Record<string, Periodo> = {
  'Trabajo de Campo I': 'cuat',
  'Nuevas Tecnologías': 'cuat',
  'Física III A': '1c',
  'Física III B': '2c',
  'Seminario de Física': '1c',
  'Astrofísica': '2c',
  'Matemática Superior A': '1c',
  'Astronomía': '2c',
  'Educación Sexual Integral': 'cuat',
  'Física Teórica I A': '1c',
  'Didáctica de la Física II para el Nivel Medio': '2c',
  'Residencia Pedagógica para el Nivel Medio': '2c',
  'Sistema y Política Educativa': '2c',
  'Lengua Extranjera': 'cuat',
}

export function normalizar(s: string): string[] {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
}

const clave = (s: string) => normalizar(s).filter((t) => !STOP.has(t)).join(' ')
const PERIODOS_POR_CLAVE = new Map(Object.entries(PERIODOS_CONOCIDOS).map(([n, p]) => [clave(n), p]))

const texto = (v: unknown) => (v == null ? '' : String(v).trim())

interface Indice {
  id: number
  tokens: string[]
}

function resolver(cell: string, indice: Indice[], contexto: string, advertencias: string[]) {
  if (!cell || /^[-\s]*$/.test(cell)) return { ids: [] as number[], simultaneas: [] as number[] }
  const raw = normalizar(cell)
  const filt = raw.map((t, i) => ({ t, i })).filter((x) => !STOP.has(x.t))
  const matches: { id: number; ini: number; fin: number }[] = []
  const sueltas: string[] = []

  for (let k = 0; k < filt.length; ) {
    const hit = indice.find((n) => n.tokens.every((t, j) => filt[k + j]?.t === t))
    if (hit) {
      matches.push({ id: hit.id, ini: filt[k].i, fin: filt[k + hit.tokens.length - 1].i })
      k += hit.tokens.length
    } else {
      if (!IGNORAR.has(filt[k].t)) sueltas.push(filt[k].t)
      k++
    }
  }
  if (sueltas.length) advertencias.push(`${contexto}: no reconocí "${sueltas.join(' ')}"`)

  // "A y B en simultáneo": la materia anterior a "simultáneo" y las unidas a ella por "y"
  const simultaneas: number[] = []
  const simIdx = raw.findIndex((t) => t === 'simultaneo' || t === 'simultanea')
  if (simIdx >= 0) {
    let j = matches.findLastIndex((m) => m.fin < simIdx)
    if (j >= 0) {
      simultaneas.push(matches[j].id)
      while (j > 0 && raw.slice(matches[j - 1].fin + 1, matches[j].ini).includes('y')) {
        j--
        simultaneas.push(matches[j].id)
      }
    }
  }
  const ids = [...new Set(matches.map((m) => m.id))].filter((id) => !simultaneas.includes(id))
  return { ids, simultaneas }
}

export interface ResultadoImport {
  plan: Plan
  advertencias: string[]
}

export function parsePlan(data: ArrayBuffer): ResultadoImport {
  const wb = XLSX.read(data, { type: 'array' })
  const filasDe = (nombre: string) =>
    XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[nombre], { header: 1, defval: null, raw: true })
  const esEncabezado = (fila: unknown[]) => fila.some((c) => clave(texto(c)) === 'unidad curricular')

  const nombreHoja =
    wb.SheetNames.find((n) => clave(n) === 'correlatividades') ??
    wb.SheetNames.find((n) => filasDe(n).some(esEncabezado))
  if (!nombreHoja) throw new Error('No encontré una hoja "Correlatividades" con la columna "Unidad Curricular".')

  const filas = filasDe(nombreHoja)
  const h = filas.findIndex(esEncabezado)
  if (h < 0) throw new Error('No encontré la fila de encabezados ("Unidad Curricular").')
  const colNombre = filas[h].findIndex((c) => clave(texto(c)) === 'unidad curricular')
  const colRef = filas[h].findIndex((c) => /\bref\b/.test(clave(texto(c))))
  if (colRef < 0) throw new Error('No encontré la columna "N° ref.".')

  const carrera =
    filas
      .slice(0, h)
      .flat()
      .map(texto)
      .find(Boolean) ?? 'Profesorado de Educación Secundaria en Física'

  interface Cruda {
    m: Omit<Materia, 'cursar' | 'rendir'>
    dCursada: string
    dFinal: string
    dRendir: string
  }
  const crudas: Cruda[] = []
  let anio = 1
  let electiva = false

  for (const fila of filas.slice(h + 1)) {
    const a = texto(fila[0])
    const ref = fila[colRef] == null || fila[colRef] === '' ? NaN : Number(fila[colRef])
    if (a && normalizar(a).includes('electivo') && !Number.isFinite(ref)) electiva = true
    const anioMatch = a.match(/^(\d)\s*°/)
    if (anioMatch) anio = Number(anioMatch[1])

    const nombreCrudo = texto(fila[colNombre])
    if (!nombreCrudo || !Number.isFinite(ref)) continue

    const cuat = nombreCrudo.match(PERIODO_EN_NOMBRE)
    const nombre = nombreCrudo
      .replace(PERIODO_EN_NOMBRE, '')
      .replace(/\s+/g, ' ')
      .replace(/\s+y$/i, '')
      .replace(/ (De|Del|La|Las|Los|El|Para|Y|E) /g, (w) => w.toLowerCase())
      .trim()
    const periodo: Periodo = cuat
      ? cuat[1] === '1'
        ? '1c'
        : cuat[1] === '2'
          ? '2c'
          : 'cuat'
      : (PERIODOS_POR_CLAVE.get(clave(nombre)) ?? 'anual')

    crudas.push({
      m: { id: ref, nombre, anio, periodo, electiva },
      dCursada: texto(fila[colRef + 1]),
      dFinal: texto(fila[colRef + 2]),
      dRendir: texto(fila[colRef + 3]),
    })
  }

  if (!crudas.length) throw new Error('La hoja no tiene materias con N° de referencia.')

  // Los nombres más largos primero: "Física III A" antes que "Física I"
  const indice: Indice[] = crudas
    .map((c) => ({ id: c.m.id, tokens: clave(c.m.nombre).split(' ') }))
    .sort((x, y) => y.tokens.length - x.tokens.length)

  const advertencias: string[] = []
  const materias: Materia[] = crudas.map(({ m, dCursada, dFinal, dRendir }) => {
    const c = resolver(dCursada, indice, `${m.nombre} (cursar)`, advertencias)
    const f = resolver(dFinal, indice, `${m.nombre} (cursar, finales)`, advertencias)
    const r = resolver(dRendir, indice, `${m.nombre} (rendir)`, advertencias)
    return {
      ...m,
      cursar: { cursadas: c.ids, finales: f.ids, simultaneas: [...c.simultaneas, ...f.simultaneas] },
      rendir: { finales: r.ids },
    }
  })

  return {
    plan: { carrera, institucion: 'JVG', generado: new Date().toISOString().slice(0, 10), materias },
    advertencias,
  }
}
