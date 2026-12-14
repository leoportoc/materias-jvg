import { useEffect, useRef, useState } from 'react'
import type { Estado, Materia, Modalidad, Plan, Progreso, ProgresoMap } from '../types'
import {
  PERIODO_LABEL,
  VISUAL_LABEL,
  dependientes,
  estadoVisual,
  formatearNota,
  modalidadDe,
  progresoDe,
  requisitosCursar,
  requisitosRendir,
  type Requisito,
} from '../lib/logic'
import { ESTILO } from './estilos'
import { Icon, type IconName } from './Icon'

interface Props {
  plan: Plan
  materia: Materia
  progreso: ProgresoMap
  onCambiar: (id: number, cambios: Partial<Progreso>) => void
  onAbrir: (id: number) => void
  onCerrar: () => void
}

// Clases literales para que Tailwind las detecte
const OPCIONES_ESTADO: { id: Estado; titulo: string; desc: string; icon: IconName; activo: string; punto: string; texto: string }[] = [
  { id: 'pendiente', titulo: 'No la cursé', desc: 'Todavía no la empecé', icon: 'book', activo: 'bg-line/50 ring-muted', punto: 'bg-muted', texto: '' },
  { id: 'cursando', titulo: 'La estoy cursando', desc: 'En este ciclo lectivo', icon: 'clock', activo: 'bg-warn/12 ring-warn', punto: 'bg-warn', texto: 'text-warn' },
  { id: 'regular', titulo: 'Cursada aprobada', desc: 'Me falta rendir el final', icon: 'hourglass', activo: 'bg-reg/12 ring-reg', punto: 'bg-reg', texto: 'text-reg' },
  { id: 'aprobada', titulo: 'Aprobada', desc: 'Ya la tengo aprobada', icon: 'check', activo: 'bg-ok/12 ring-ok', punto: 'bg-ok', texto: 'text-ok' },
]

const OPCIONES_MODALIDAD: { id: Modalidad; titulo: string; desc: string; icon: IconName }[] = [
  { id: 'final', titulo: 'Examen final', desc: 'Rendí el final', icon: 'pen' },
  { id: 'promocion', titulo: 'Promoción', desc: 'Promocioné sin final', icon: 'star' },
  { id: 'equivalencia', titulo: 'Equivalencia', desc: 'Me la reconocieron', icon: 'swap' },
]

const NOTAS_RAPIDAS = [4, 5, 6, 7, 8, 9, 10]

const TIPO_REQ: Record<Requisito['tipo'], string> = {
  cursada: 'cursada aprobada',
  final: 'final aprobado',
  simultanea: 'cursando o aprobada',
}

const nuevoId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()))

function parseNota(v: string): number | null {
  if (v.trim() === '') return null
  const n = Number(v.replace(',', '.'))
  return Number.isFinite(n) ? Math.min(10, Math.max(0, n)) : null
}

function Paso({ n, titulo, children }: { n?: number; titulo: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line px-5 py-5 sm:px-6">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
        {n != null && (
          <span className="flex size-5 items-center justify-center rounded-full bg-accent/15 text-xs text-accent">{n}</span>
        )}
        {titulo}
      </h3>
      {children}
    </section>
  )
}

function ListaRequisitos({
  reqs,
  vacio,
  nombre,
  onAbrir,
}: {
  reqs: Requisito[]
  vacio: string
  nombre: (id: number) => string
  onAbrir: (id: number) => void
}) {
  if (!reqs.length) return <p className="text-sm text-muted">{vacio}</p>
  return (
    <ul className="space-y-1">
      {reqs.map((r) => (
        <li key={`${r.tipo}-${r.id}`}>
          <button
            type="button"
            onClick={() => onAbrir(r.id)}
            className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-card-hover"
          >
            <span
              className={`flex size-5 shrink-0 items-center justify-center rounded-full ${r.cumple ? 'bg-ok/15 text-ok' : 'bg-lock/15 text-lock'}`}
            >
              <Icon name={r.cumple ? 'check' : 'x'} className="size-3.5" strokeWidth={2.4} />
            </span>
            <span className={`flex-1 text-sm ${r.cumple ? '' : 'font-medium'}`}>{nombre(r.id)}</span>
            <span className="text-xs text-muted">{TIPO_REQ[r.tipo]}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export function DetalleMateria({ plan, materia: m, progreso, onCambiar, onAbrir, onCerrar }: Props) {
  const pr = progresoDe(progreso, m.id)
  const vis = estadoVisual(m, progreso)
  const st = ESTILO[vis]
  const modalidad = modalidadDe(pr)
  const cerrarRef = useRef<HTMLButtonElement>(null)
  const nombreDe = (id: number) => plan.materias.find((x) => x.id === id)?.nombre ?? `#${id}`
  const reqC = requisitosCursar(m, progreso)
  const faltan = reqC.filter((r) => !r.cumple)
  const reqR = requisitosRendir(m, progreso)
  const deps = dependientes(plan, m.id)
  const [nuevoParcial, setNuevoParcial] = useState({ nombre: '', nota: '' })
  const [notaLibre, setNotaLibre] = useState(false)

  useEffect(() => {
    cerrarRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [m.id, onCerrar])

  const set = (cambios: Partial<Progreso>) => onCambiar(m.id, cambios)
  const elegirEstado = (estado: Estado) =>
    set(estado === 'aprobada' && !pr.modalidad ? { estado, modalidad: modalidad, equivalencia: undefined } : { estado })
  const elegirModalidad = (mod: Modalidad) =>
    set({ modalidad: mod, equivalencia: undefined, ...(mod === 'equivalencia' ? { nota: null } : {}) })

  const agregarParcial = (e: React.FormEvent) => {
    e.preventDefault()
    const nota = parseNota(nuevoParcial.nota)
    if (nota === null) return
    const nombre = nuevoParcial.nombre.trim() || `Parcial ${pr.parciales.length + 1}`
    set({ parciales: [...pr.parciales, { id: nuevoId(), nombre, nota }] })
    setNuevoParcial({ nombre: '', nota: '' })
  }

  const promParciales = pr.parciales.length
    ? pr.parciales.reduce((a, x) => a + x.nota, 0) / pr.parciales.length
    : null
  const notaEsDecimal = pr.nota != null && !NOTAS_RAPIDAS.includes(pr.nota)
  const inputCls =
    'w-full rounded-lg border border-line bg-card px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/25'

  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-labelledby="detalle-titulo">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px] animate-[aparecer_.15s_ease]" onClick={onCerrar} />
      <aside className="absolute inset-x-0 bottom-0 flex max-h-[92dvh] flex-col overflow-hidden rounded-t-2xl border border-line bg-surface shadow-2xl animate-[subir_.2s_ease] sm:inset-y-0 sm:right-0 sm:left-auto sm:max-h-none sm:w-[480px] sm:rounded-none sm:rounded-l-2xl sm:animate-[deslizar_.2s_ease]">
        <header className="relative flex items-start gap-3 px-5 pt-5 pb-4 sm:px-6">
          <span className={`absolute inset-x-0 top-0 h-1 ${st.bar}`} />
          <div className="min-w-0 flex-1">
            <div className="mb-1 text-xs text-muted">
              {m.anio}° año · {PERIODO_LABEL[m.periodo]} · N° {m.id}
              {m.electiva && ' · Electiva'}
            </div>
            <h2 id="detalle-titulo" className="text-xl leading-tight font-semibold">
              {m.nombre}
            </h2>
            <span className={`mt-2 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${st.soft} ${st.text}`}>
              <Icon name={st.icon} className="size-3.5" strokeWidth={2.2} />
              {VISUAL_LABEL[vis]}
            </span>
          </div>
          <button
            ref={cerrarRef}
            type="button"
            onClick={onCerrar}
            className="rounded-lg p-2 text-muted hover:bg-card-hover hover:text-ink"
            aria-label="Cerrar"
          >
            <Icon name="x" className="size-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto pb-4">
          {faltan.length > 0 && pr.estado !== 'aprobada' && (
            <div className="mx-5 mb-4 rounded-xl border border-lock/40 bg-lock/10 p-3.5 sm:mx-6">
              <p className="flex items-center gap-2 text-sm font-semibold text-lock">
                <Icon name="lock" className="size-4" strokeWidth={2.2} />
                {pr.estado === 'pendiente' ? 'Todavía no podés cursarla' : 'No cumplís las correlativas para cursarla'}
              </p>
              <ul className="mt-2 space-y-0.5 pl-6 text-sm">
                {faltan.map((r) => (
                  <li key={`${r.tipo}-${r.id}`}>
                    <button type="button" onClick={() => onAbrir(r.id)} className="text-left hover:underline">
                      {nombreDe(r.id)}
                    </button>{' '}
                    <span className="text-xs text-muted">— necesitás {TIPO_REQ[r.tipo]}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <Paso n={1} titulo="¿En qué situación está?">
            <div className="grid grid-cols-2 gap-2">
              {OPCIONES_ESTADO.map((o) => {
                const activo = pr.estado === o.id
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => elegirEstado(o.id)}
                    aria-pressed={activo}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${activo ? `border-transparent ring-2 ${o.activo}` : 'border-line bg-card hover:bg-card-hover'}`}
                  >
                    <span
                      className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${activo ? `${o.punto} text-on-accent` : 'bg-line text-muted'}`}
                    >
                      <Icon name={o.icon} className="size-3.5" strokeWidth={2.2} />
                    </span>
                    <span>
                      <span className={`block text-sm font-medium ${activo ? o.texto : ''}`}>{o.titulo}</span>
                      <span className="block text-xs text-muted">{o.desc}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </Paso>

          {pr.estado === 'aprobada' && (
            <>
              <Paso n={2} titulo="¿Cómo la aprobaste?">
                <div className="grid grid-cols-3 gap-2">
                  {OPCIONES_MODALIDAD.map((o) => {
                    const activo = modalidad === o.id
                    return (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => elegirModalidad(o.id)}
                        aria-pressed={activo}
                        className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-center transition ${activo ? 'border-transparent bg-ok/12 ring-2 ring-ok' : 'border-line bg-card hover:bg-card-hover'}`}
                      >
                        <Icon name={o.icon} className={`size-5 ${activo ? 'text-ok' : 'text-muted'}`} />
                        <span className={`text-sm font-medium ${activo ? 'text-ok' : ''}`}>{o.titulo}</span>
                        <span className="text-[11px] leading-tight text-muted">{o.desc}</span>
                      </button>
                    )
                  })}
                </div>
              </Paso>

              <Paso n={3} titulo={modalidad === 'equivalencia' ? 'Fecha' : 'Nota y fecha'}>
                {modalidad !== 'equivalencia' ? (
                  <div className="mb-4">
                    <p className="mb-2 text-xs text-muted">
                      {modalidad === 'promocion' ? 'Nota de promoción' : 'Nota del final'}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {NOTAS_RAPIDAS.map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setNotaLibre(false)
                            set({ nota: pr.nota === n ? null : n })
                          }}
                          aria-pressed={pr.nota === n}
                          className={`size-10 rounded-lg border text-sm font-semibold tabular-nums transition ${pr.nota === n ? 'border-transparent bg-ok text-on-accent' : 'border-line bg-card hover:bg-card-hover'}`}
                        >
                          {n}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setNotaLibre(true)}
                        className={`h-10 rounded-lg border px-3 text-xs transition ${notaLibre || notaEsDecimal ? 'border-accent text-accent' : 'border-line bg-card text-muted hover:text-ink'}`}
                      >
                        {notaEsDecimal && !notaLibre ? formatearNota(pr.nota!) : 'Otra'}
                      </button>
                    </div>
                    {notaLibre && (
                      <input
                        autoFocus
                        type="number"
                        inputMode="decimal"
                        min={0}
                        max={10}
                        step={0.25}
                        value={pr.nota ?? ''}
                        onChange={(e) => set({ nota: parseNota(e.target.value) })}
                        placeholder="Ej: 7,5"
                        aria-label="Nota con decimales"
                        className={`mt-2 w-32 tabular-nums ${inputCls}`}
                      />
                    )}
                  </div>
                ) : (
                  <p className="mb-3 flex items-center gap-2 text-xs text-muted">
                    <Icon name="alert" className="size-3.5" />
                    Las equivalencias no llevan nota y no cuentan para el promedio.
                  </p>
                )}
                <label className="block">
                  <span className="mb-1 block text-xs text-muted">Fecha de aprobación (opcional)</span>
                  <input
                    type="date"
                    value={pr.fecha ?? ''}
                    onChange={(e) => set({ fecha: e.target.value || undefined })}
                    className={`max-w-48 ${inputCls}`}
                  />
                </label>
              </Paso>
            </>
          )}

          {pr.estado !== 'pendiente' && modalidad !== 'equivalencia' && (
            <Paso titulo="Notas parciales (opcional)">
              {pr.parciales.length > 0 && (
                <ul className="mb-3 divide-y divide-line rounded-xl border border-line bg-card">
                  {pr.parciales.map((x) => (
                    <li key={x.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                      <span className="flex-1">{x.nombre}</span>
                      <span className="font-semibold tabular-nums">{formatearNota(x.nota)}</span>
                      <button
                        type="button"
                        onClick={() => set({ parciales: pr.parciales.filter((y) => y.id !== x.id) })}
                        className="rounded p-1 text-muted hover:text-danger"
                        aria-label={`Borrar ${x.nombre}`}
                      >
                        <Icon name="trash" className="size-4" />
                      </button>
                    </li>
                  ))}
                  <li className="flex justify-between px-3 py-2 text-xs text-muted">
                    <span>Promedio de parciales</span>
                    <span className="tabular-nums">{formatearNota(promParciales!)}</span>
                  </li>
                </ul>
              )}
              <form onSubmit={agregarParcial} className="flex gap-2">
                <input
                  value={nuevoParcial.nombre}
                  onChange={(e) => setNuevoParcial((s) => ({ ...s, nombre: e.target.value }))}
                  placeholder={`Parcial ${pr.parciales.length + 1}`}
                  aria-label="Nombre de la evaluación"
                  className={`min-w-0 flex-1 ${inputCls}`}
                />
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={10}
                  step={0.5}
                  value={nuevoParcial.nota}
                  onChange={(e) => setNuevoParcial((s) => ({ ...s, nota: e.target.value }))}
                  placeholder="Nota"
                  aria-label="Nota"
                  className={`!w-20 tabular-nums ${inputCls}`}
                />
                <button
                  type="submit"
                  disabled={parseNota(nuevoParcial.nota) === null}
                  className="flex items-center gap-1 rounded-lg bg-accent px-3 text-sm font-medium text-on-accent disabled:opacity-40"
                >
                  <Icon name="plus" className="size-4" strokeWidth={2.4} />
                  <span className="hidden sm:inline">Agregar</span>
                </button>
              </form>
            </Paso>
          )}

          <Paso titulo="Para cursarla necesitás">
            <ListaRequisitos reqs={reqC} vacio="Sin correlativas: se puede cursar desde el inicio." nombre={nombreDe} onAbrir={onAbrir} />
          </Paso>

          <Paso titulo="Para rendir el final o promocionar">
            <ListaRequisitos
              reqs={[{ id: m.id, tipo: 'cursada', cumple: pr.estado === 'regular' || pr.estado === 'aprobada' }, ...reqR]}
              vacio=""
              nombre={nombreDe}
              onAbrir={onAbrir}
            />
          </Paso>

          <Paso titulo={`Es correlativa de (${deps.length})`}>
            {deps.length ? (
              <ul className="flex flex-wrap gap-1.5">
                {deps.map((d) => {
                  const ds = ESTILO[estadoVisual(d, progreso)]
                  return (
                    <li key={d.id}>
                      <button
                        type="button"
                        onClick={() => onAbrir(d.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-2.5 py-1 text-xs hover:bg-card-hover"
                      >
                        <span className={`size-1.5 rounded-full ${ds.bar}`} />
                        {d.nombre}
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="text-sm text-muted">Ninguna materia la pide como requisito.</p>
            )}
          </Paso>
        </div>

        <footer className="flex items-center gap-2 border-t border-line px-5 py-3 sm:px-6">
          <span className="flex items-center gap-1.5 text-xs text-muted">
            <Icon name="check" className="size-3.5 text-ok" strokeWidth={2.4} />
            Los cambios se guardan solos
          </span>
          <button
            type="button"
            onClick={onCerrar}
            className="ml-auto rounded-lg bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:opacity-90"
          >
            Listo
          </button>
        </footer>
      </aside>
    </div>
  )
}
