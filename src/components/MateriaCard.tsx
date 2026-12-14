import type { Materia, ProgresoMap } from '../types'
import {
  MODALIDAD_CORTO,
  PERIODO_CORTO,
  VISUAL_LABEL,
  estadoVisual,
  formatearNota,
  modalidadDe,
  progresoDe,
  puedeRendir,
  requisitosCursar,
} from '../lib/logic'
import { ESTILO } from './estilos'
import { Icon } from './Icon'

interface Props {
  m: Materia
  p: ProgresoMap
  nombreDe: (id: number) => string
  onClick: () => void
}

export function MateriaCard({ m, p, nombreDe, onClick }: Props) {
  const vis = estadoVisual(m, p)
  const st = ESTILO[vis]
  const pr = progresoDe(p, m.id)
  const bloqueada = vis === 'bloqueada'
  const faltan = bloqueada ? requisitosCursar(m, p).filter((r) => !r.cumple) : []
  const rendible = puedeRendir(m, p)
  const modalidad = modalidadDe(pr)

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative flex w-full flex-col overflow-hidden rounded-xl border py-3 pr-3 pl-4 text-left transition hover:-translate-y-px hover:shadow-lg hover:shadow-black/20 focus-visible:ring-2 focus-visible:outline-none ${st.ring} ${bloqueada ? 'rayado border-lock/30 bg-card/60 hover:bg-card' : 'border-line bg-card hover:bg-card-hover'}`}
    >
      <span className={`absolute inset-y-0 left-0 w-1 ${st.bar}`} />
      <div className="flex items-start justify-between gap-2">
        <span className={`text-[15px] leading-snug font-medium ${bloqueada ? 'text-ink/70' : ''}`}>{m.nombre}</span>
        {bloqueada ? (
          <Icon name="lock" className="mt-0.5 size-4 shrink-0 text-lock" strokeWidth={2.2} />
        ) : (
          <span className="shrink-0 pt-0.5 text-xs text-muted tabular-nums">#{m.id}</span>
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
        {vis === 'aprobada' ? (
          <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium ${st.soft} ${st.text}`}>
            <Icon name={modalidad === 'promocion' ? 'star' : modalidad === 'equivalencia' ? 'swap' : 'check'} className="size-3.5" strokeWidth={2.2} />
            {MODALIDAD_CORTO[modalidad]}
          </span>
        ) : (
          <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium ${st.soft} ${st.text}`}>
            <Icon name={st.icon} className="size-3.5" strokeWidth={2.2} />
            {VISUAL_LABEL[vis]}
          </span>
        )}
        <span className="rounded-md border border-line px-1.5 py-0.5 text-muted">{PERIODO_CORTO[m.periodo]}</span>
        {rendible && <span className="rounded-md bg-reg/12 px-1.5 py-0.5 font-medium text-reg">Podés rendir</span>}
        {vis === 'aprobada' && modalidad !== 'equivalencia' && pr.nota != null && (
          <span className="ml-auto flex size-7 items-center justify-center rounded-lg bg-ok/15 text-sm font-semibold text-ok tabular-nums">
            {formatearNota(pr.nota)}
          </span>
        )}
      </div>

      {faltan.length > 0 && (
        <p className="mt-2 text-xs leading-snug text-lock">
          Te falta: {faltan.slice(0, 2).map((r) => nombreDe(r.id)).join(', ')}
          {faltan.length > 2 && ` y ${faltan.length - 2} más`}
        </p>
      )}
    </button>
  )
}
