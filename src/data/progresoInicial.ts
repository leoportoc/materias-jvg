import type { ProgresoMap } from '../types'

/** Progreso cargado en la hoja "Cantidad de materias Aprobadas" del Excel (diciembre 2026) */
const aprobada = (nota: number | null) =>
  nota === null
    ? { estado: 'aprobada' as const, modalidad: 'equivalencia' as const, parciales: [] }
    : { estado: 'aprobada' as const, modalidad: 'final' as const, nota, parciales: [] }

export const progresoInicial: ProgresoMap = {
  1: aprobada(7), // Física I
  2: aprobada(null), // Análisis Matemático I (equivalencia)
  4: aprobada(7), // Geometría
  5: aprobada(9), // Seminario Experimental I
  6: aprobada(10), // Trabajo de Campo I
  7: aprobada(8), // Lectura, Escritura y Oralidad I
  8: aprobada(8), // Pedagogía
  9: aprobada(9), // Nuevas Tecnologías
  10: aprobada(8), // Física II
  11: aprobada(null), // Análisis Matemático II (equivalencia)
  13: aprobada(7), // Química
  14: aprobada(9), // Seminario Experimental II
  15: aprobada(10), // Trabajo de Campo II
  16: aprobada(10), // Didáctica General
  17: aprobada(10), // Psicología Educacional
  18: aprobada(9), // Sujetos del Nivel
}
