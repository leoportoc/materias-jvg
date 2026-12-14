/** anual, 1° cuatrimestre, 2° cuatrimestre o cuatrimestral sin cuatrimestre fijo */
export type Periodo = 'anual' | '1c' | '2c' | 'cuat'

export interface Materia {
  /** N° de referencia del plan (estable: se usa como clave del progreso) */
  id: number
  nombre: string
  anio: number
  periodo: Periodo
  /** Materias del año electivo (no cuentan para el total del profesorado) */
  electiva: boolean
  cursar: {
    /** Debe tener la cursada (trabajos prácticos) aprobada */
    cursadas: number[]
    /** Debe tener el final aprobado */
    finales: number[]
    /** Puede estar cursándola en simultáneo o tenerla aprobada */
    simultaneas: number[]
  }
  rendir: {
    /** Para rendir el final / promocionar debe tener aprobado el final de */
    finales: number[]
  }
}

export interface Plan {
  carrera: string
  institucion: string
  generado: string
  materias: Materia[]
}

/**
 * pendiente → sin cursar · cursando → la está cursando ·
 * regular → cursada aprobada, falta el final · aprobada → final aprobado
 */
export type Estado = 'pendiente' | 'cursando' | 'regular' | 'aprobada'

export interface NotaParcial {
  id: string
  nombre: string
  nota: number
}

/** Cómo se aprobó la materia */
export type Modalidad = 'final' | 'promocion' | 'equivalencia'

export interface Progreso {
  estado: Estado
  modalidad?: Modalidad
  nota?: number | null
  fecha?: string
  /** @deprecated datos viejos: usar `modalidad: 'equivalencia'` */
  equivalencia?: boolean
  parciales: NotaParcial[]
}

export type ProgresoMap = Record<number, Progreso>
