import type { Estadisticas } from '../lib/logic'
import { ORDINAL, formatearNota } from '../lib/logic'

function Anillo({ valor }: { valor: number }) {
  const r = 52
  const c = 2 * Math.PI * r
  return (
    <div className="relative size-32 shrink-0 sm:size-36">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--line)" strokeWidth="9" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="var(--ok)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - valor)}
          style={{ transition: 'stroke-dashoffset .6s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-semibold tabular-nums">{Math.round(valor * 100)}%</span>
        <span className="text-xs text-muted">de la carrera</span>
      </div>
    </div>
  )
}

function Kpi({ label, valor, sub, color }: { label: string; valor: string; sub?: string; color: string }) {
  return (
    <div className="rounded-xl border border-line bg-card px-4 py-3">
      <div className="flex items-center gap-2 text-xs text-muted">
        <span className={`size-2 rounded-full ${color}`} />
        {label}
      </div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{valor}</div>
      {sub && <div className="text-xs text-muted">{sub}</div>}
    </div>
  )
}

export function Dashboard({ s }: { s: Estadisticas }) {
  return (
    <section className="grid gap-4 lg:grid-cols-[auto_1fr_1fr]">
      <div className="flex items-center gap-5 rounded-2xl border border-line bg-surface p-5">
        <Anillo valor={s.porcentaje} />
        <div>
          <div className="text-4xl font-semibold tabular-nums">
            {s.aprobadas}
            <span className="text-lg text-muted">/{s.total}</span>
          </div>
          <div className="text-sm text-muted">materias aprobadas</div>
          <div className="mt-2 text-sm">
            Faltan <b className="tabular-nums">{s.total - s.aprobadas}</b>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Kpi
          label="Promedio"
          valor={s.promedio != null ? formatearNota(s.promedio) : '—'}
          sub={[
            s.finales && `${s.finales} final${s.finales > 1 ? 'es' : ''}`,
            s.promociones && `${s.promociones} promo.`,
            s.equivalencias && `${s.equivalencias} equiv.`,
          ]
            .filter(Boolean)
            .join(' · ')}
          color="bg-accent"
        />
        <Kpi label="Disponibles" valor={String(s.disponibles)} sub="para cursar" color="bg-avail" />
        <Kpi label="En curso" valor={String(s.cursando)} sub="este ciclo" color="bg-warn" />
        <Kpi
          label="Finales por rendir"
          valor={String(s.regulares)}
          sub={s.paraRendir ? `${s.paraRendir} en condiciones de rendir` : 'cursadas aprobadas'}
          color="bg-reg"
        />
      </div>

      <div className="rounded-2xl border border-line bg-surface p-5">
        <h2 className="mb-3 text-sm font-medium text-muted">Avance por año</h2>
        <ul className="space-y-3">
          {s.porAnio.map((a) => (
            <li key={a.anio}>
              <div className="mb-1 flex justify-between text-sm">
                <span>
                  {ORDINAL[a.anio] ?? a.anio} año
                  {a.electiva && <span className="ml-1.5 text-xs text-muted">(electivo)</span>}
                </span>
                <span className="tabular-nums text-muted">
                  {a.aprobadas}/{a.total}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-line">
                <div
                  className="h-full rounded-full bg-ok transition-[width] duration-500"
                  style={{ width: `${(a.aprobadas / a.total) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
