import type { Modalidad, ProgresoMap } from '../types'

/** Progreso inicial (actualizado el 14/12/2026 con lo cargado en la app) */
const aprobada = (modalidad: Modalidad, nota: number | null = null) => ({
  estado: 'aprobada' as const,
  modalidad,
  ...(nota !== null ? { nota } : {}),
  parciales: [],
})

export const progresoInicial: ProgresoMap = {
  1: aprobada('promocion', 7), // Física I
  2: aprobada('equivalencia'), // Análisis Matemático I
  4: aprobada('promocion', 7), // Geometría
  5: aprobada('promocion', 9), // Seminario Experimental I
  6: aprobada('promocion', 10), // Trabajo de Campo I
  7: aprobada('promocion', 8), // Lectura, Escritura y Oralidad I
  8: aprobada('promocion', 8), // Pedagogía
  9: aprobada('promocion', 9), // Nuevas Tecnologías
  10: aprobada('promocion', 8), // Física II
  11: aprobada('promocion'), // Análisis Matemático II
  13: aprobada('promocion', 7), // Química
  14: aprobada('promocion', 9), // Seminario Experimental II
  15: aprobada('promocion', 10), // Trabajo de Campo II
  16: aprobada('promocion', 10), // Didáctica General
  17: aprobada('promocion', 10), // Psicología Educacional
  18: aprobada('promocion', 9), // Sujetos del Nivel
}
