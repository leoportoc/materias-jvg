import { useCallback, useMemo, useRef, useState } from 'react'
import planBase from './data/plan.json'
import { progresoInicial } from './data/progresoInicial'
import type { Materia, Periodo, Plan, Progreso, ProgresoMap } from './types'
import {
  ORDINAL,
  PERIODO_LABEL,
  VISUAL_LABEL,
  estadisticas,
  estadoCarrera,
  estadoVisual,
  type EstadoVisual,
} from './lib/logic'
import { descargar, leer, useLocalStorage } from './lib/storage'
import { exportarExcel, exportarPDF } from './lib/exporters'
import { Dashboard } from './components/Dashboard'
import { MateriaCard } from './components/MateriaCard'
import { DetalleMateria } from './components/DetalleMateria'
import { MenuAcciones, type Accion } from './components/MenuAcciones'
import { ESTILO } from './components/estilos'
import { Icon } from './components/Icon'
import { Apariencia } from './components/Apariencia'
import logoJvg from './assets/logo-jvg.png'

type Filtro = 'todas' | 'aprobadas' | 'pendientes' | 'disponibles' | 'cursando'
type Vista = 'anio' | 'cuat'

const FILTROS: { id: Filtro; label: string; pasa: (v: EstadoVisual) => boolean }[] = [
  { id: 'todas', label: 'Todas', pasa: () => true },
  { id: 'aprobadas', label: 'Aprobadas', pasa: (v) => v === 'aprobada' },
  { id: 'pendientes', label: 'Pendientes', pasa: (v) => v !== 'aprobada' },
  { id: 'disponibles', label: 'Disponibles para cursar', pasa: (v) => v === 'disponible' },
  { id: 'cursando', label: 'En curso', pasa: (v) => v === 'cursando' || v === 'regular' },
]

/**
 * Progreso de arranque. Si el navegador tiene guardada la carga inicial vieja (v1, todas por final)
 * sin modificar, se reemplaza por la nueva; si el usuario la editó, se respeta.
 */
function progresoGuardadoOInicial(): ProgresoMap {
  const v1 = leer<ProgresoMap | null>('jvg-progreso-v1', null)
  if (!v1) return progresoInicial
  const intacto = Object.values(v1).every(
    (x) => x.estado === 'aprobada' && x.modalidad !== 'promocion' && !x.fecha && !x.parciales?.length,
  )
  return intacto && Object.keys(v1).length === 16 ? progresoInicial : v1
}

const ORDEN_PERIODO: Periodo[] = ['anual', '1c', '2c', 'cuat']

const sinTildes = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

export default function App() {
  const [planPropio, setPlanPropio] = useLocalStorage<Plan | null>('jvg-plan-v1', null)
  const [progreso, setProgreso] = useLocalStorage<ProgresoMap>('jvg-progreso-v2', progresoGuardadoOInicial)
  const [filtro, setFiltro] = useLocalStorage<Filtro>('jvg-filtro', 'todas')
  const [vista, setVista] = useLocalStorage<Vista>('jvg-vista', 'anio')
  const [verElectivo, setVerElectivo] = useLocalStorage('jvg-ver-electivo', false)
  const [busqueda, setBusqueda] = useState('')
  const [seleccion, setSeleccion] = useState<number | null>(null)
  const [aviso, setAviso] = useState<{ texto: string; detalle?: string[] } | null>(null)
  const inputPlan = useRef<HTMLInputElement>(null)
  const inputBackup = useRef<HTMLInputElement>(null)

  const plan = planPropio ?? (planBase as Plan)
  const s = useMemo(() => estadisticas(plan, progreso, verElectivo), [plan, progreso, verElectivo])
  const carrera = useMemo(() => estadoCarrera(plan, progreso), [plan, progreso])
  const materiaSel = plan.materias.find((m) => m.id === seleccion)
  const nombres = useMemo(() => new Map(plan.materias.map((m) => [m.id, m.nombre])), [plan])
  const nombreDe = useCallback((id: number) => nombres.get(id) ?? `#${id}`, [nombres])

  const avisar = (texto: string, detalle?: string[]) => {
    setAviso({ texto, detalle })
    if (!detalle?.length) setTimeout(() => setAviso((a) => (a?.texto === texto ? null : a)), 3500)
  }

  const cambiar = useCallback(
    (id: number, cambios: Partial<Progreso>) =>
      setProgreso((p) => {
        const actual = p[id] ?? { estado: 'pendiente', parciales: [] }
        const nuevo = { ...actual, ...cambios }
        if (nuevo.estado === 'pendiente' && !nuevo.parciales.length) {
          const { [id]: _, ...resto } = p
          return resto
        }
        return { ...p, [id]: nuevo }
      }),
    [setProgreso],
  )
  const cerrar = useCallback(() => setSeleccion(null), [])

  const importarPlan = async (f: File) => {
    try {
      const { parsePlan } = await import('./lib/parsePlan')
      const { plan: nuevo, advertencias } = parsePlan(await f.arrayBuffer())
      setPlanPropio(nuevo)
      avisar(`Plan actualizado: ${nuevo.materias.length} materias desde "${f.name}".`, advertencias)
    } catch (e) {
      avisar(`No pude leer el plan: ${(e as Error).message}`)
    }
  }

  const importarBackup = async (f: File) => {
    try {
      const datos = JSON.parse(await f.text())
      const prog = datos?.progreso
      if (!prog || typeof prog !== 'object') throw new Error('el archivo no tiene "progreso"')
      const valido = Object.values(prog).every(
        (x) => x && typeof x === 'object' && ['pendiente', 'cursando', 'regular', 'aprobada'].includes((x as Progreso).estado),
      )
      if (!valido) throw new Error('formato de progreso inválido')
      for (const x of Object.values(prog) as Progreso[]) x.parciales ??= []
      setProgreso(prog)
      if (datos.plan?.materias) setPlanPropio(datos.plan)
      avisar('Respaldo restaurado.')
    } catch (e) {
      avisar(`No pude restaurar el respaldo: ${(e as Error).message}`)
    }
  }

  const acciones: Accion[] = [
    { label: 'Exportar a PDF', icon: 'file', onClick: () => exportarPDF(plan, progreso) },
    { label: 'Exportar a Excel', icon: 'download', onClick: () => exportarExcel(plan, progreso) },
    {
      label: 'Guardar respaldo (.json)',
      icon: 'download',
      separador: true,
      onClick: () =>
        descargar(
          `respaldo-fisica-jvg-${new Date().toISOString().slice(0, 10)}.json`,
          JSON.stringify({ version: 1, progreso, plan: planPropio ?? undefined }, null, 2),
          'application/json',
        ),
    },
    { label: 'Restaurar respaldo…', icon: 'upload', onClick: () => inputBackup.current?.click() },
    { label: 'Actualizar plan desde Excel…', icon: 'upload', separador: true, onClick: () => inputPlan.current?.click() },
    ...(planPropio
      ? [
          {
            label: 'Volver al plan original',
            icon: 'refresh' as const,
            onClick: () => {
              setPlanPropio(null)
              avisar('Se restauró el plan incluido en la app.')
            },
          },
        ]
      : []),
    {
      label: 'Borrar todo el progreso',
      icon: 'trash',
      peligro: true,
      separador: true,
      onClick: () => {
        if (confirm('¿Borrar todas las materias aprobadas, notas y parciales? Esta acción no se puede deshacer.')) {
          setProgreso({})
          avisar('Progreso borrado.')
        }
      },
    },
  ]

  const visibles = useMemo(() => {
    const q = sinTildes(busqueda.trim())
    const f = FILTROS.find((x) => x.id === filtro) ?? FILTROS[0]
    return plan.materias.filter(
      (m) =>
        (verElectivo || !m.electiva) &&
        f.pasa(estadoVisual(m, progreso)) &&
        (!q || sinTildes(m.nombre).includes(q) || String(m.id) === q),
    )
  }, [plan, progreso, filtro, busqueda, verElectivo])

  const conteo = (id: Filtro) => {
    const f = FILTROS.find((x) => x.id === id)!
    return plan.materias.filter((m) => (verElectivo || !m.electiva) && f.pasa(estadoVisual(m, progreso))).length
  }

  const anios = [...new Set(visibles.map((m) => m.anio))].sort()
  const hayElectivo = plan.materias.some((m) => m.electiva)

  const grilla = (ms: Materia[]) => (
    <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
      {ms.map((m) => (
        <MateriaCard key={m.id} m={m} p={progreso} nombreDe={nombreDe} onClick={() => setSeleccion(m.id)} />
      ))}
    </div>
  )

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
      <header className="flex flex-wrap items-center gap-3 py-5 sm:py-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <img src={logoJvg} alt="" className="size-11 shrink-0 rounded-xl sm:size-12" />
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-accent uppercase">Materias {plan.institucion}</p>
            <h1 className="text-lg leading-tight font-semibold sm:text-2xl">{plan.carrera}</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden text-right md:block">
            <div className="text-sm font-medium">{carrera.titulo}</div>
            {carrera.detalle && <div className="text-xs text-muted">{carrera.detalle}</div>}
          </div>
          <MenuAcciones acciones={acciones} />
          <Apariencia />
        </div>
        <div className="w-full md:hidden">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs">
            <span className="size-1.5 rounded-full bg-accent" />
            {carrera.titulo}
            {carrera.detalle && <span className="text-muted">· {carrera.detalle}</span>}
          </span>
        </div>
      </header>

      <Dashboard s={s} />

      <div className="sticky top-0 z-20 -mx-4 mt-6 border-b border-line bg-bg/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <div className="-mx-1 flex max-w-full gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
            {FILTROS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltro(f.id)}
                aria-pressed={filtro === f.id}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-sm transition ${filtro === f.id ? 'border-accent bg-accent/15 text-ink' : 'border-line text-muted hover:text-ink'}`}
              >
                {f.label}
                <span className="ml-1.5 text-xs tabular-nums opacity-70">{conteo(f.id)}</span>
              </button>
            ))}
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:ml-auto sm:w-auto">
            <label className="relative min-w-0 flex-1 sm:w-56 sm:flex-none">
              <Icon name="search" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted" />
              <input
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar materia…"
                aria-label="Buscar materia"
                className="w-full rounded-lg border border-line bg-card py-1.5 pr-3 pl-8 text-sm outline-none focus:border-accent"
              />
            </label>
            <div className="flex rounded-lg border border-line bg-card p-0.5 text-sm" role="group" aria-label="Vista">
              {(
                [
                  ['anio', 'Por año'],
                  ['cuat', 'Por cuatrimestre'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setVista(id)}
                  aria-pressed={vista === id}
                  className={`rounded-md px-2.5 py-1 ${vista === id ? 'bg-card-hover text-ink shadow-sm' : 'text-muted'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
          {(Object.keys(ESTILO) as EstadoVisual[]).map((v) => (
            <span key={v} className="flex items-center gap-1.5">
              <span className={`size-2 rounded-full ${ESTILO[v].bar}`} />
              {VISUAL_LABEL[v]}
            </span>
          ))}
          {hayElectivo && (
            <label className="ml-auto flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={verElectivo}
                onChange={(e) => setVerElectivo(e.target.checked)}
                className="accent-[var(--accent)]"
              />
              Incluir 5° año (electivo)
            </label>
          )}
        </div>
      </div>

      <main className="mt-6 space-y-10">
        {anios.length === 0 && (
          <div className="rounded-2xl border border-dashed border-line py-16 text-center text-muted">
            No hay materias para este filtro.
          </div>
        )}
        {anios.map((anio) => {
          const delAnio = visibles.filter((m) => m.anio === anio)
          const todas = plan.materias.filter((m) => m.anio === anio)
          const aprob = todas.filter((m) => progreso[m.id]?.estado === 'aprobada').length
          const periodos = ORDEN_PERIODO.filter((p) => delAnio.some((m) => m.periodo === p))
          return (
            <section key={anio} aria-labelledby={`anio-${anio}`}>
              <div className="mb-3 flex items-baseline gap-3">
                <h2 id={`anio-${anio}`} className="text-lg font-semibold">
                  {ORDINAL[anio] ?? anio} año
                </h2>
                {todas[0]?.electiva && <span className="text-xs text-muted">Profesorado de Educación Superior · electivo</span>}
                <span className="ml-auto text-sm text-muted tabular-nums">
                  {aprob}/{todas.length} aprobadas
                </span>
              </div>
              {vista === 'anio' ? (
                grilla(delAnio)
              ) : (
                <div
                  className="grid gap-4 lg:grid-cols-[repeat(var(--n),minmax(0,1fr))]"
                  style={{ '--n': periodos.length } as React.CSSProperties}
                >
                  {periodos.map((p) => (
                    <div key={p} className="rounded-2xl border border-line bg-surface/60 p-3">
                      <h3 className="mb-2.5 px-1 text-xs font-semibold tracking-wide text-muted uppercase">
                        {PERIODO_LABEL[p]}
                      </h3>
                      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                        {delAnio
                          .filter((m) => m.periodo === p)
                          .map((m) => (
                            <MateriaCard key={m.id} m={m} p={progreso} nombreDe={nombreDe} onClick={() => setSeleccion(m.id)} />
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )
        })}
      </main>

      <footer className="mt-14 text-center text-xs text-muted">
        Los datos se guardan en este navegador. Plan generado el {plan.generado}
        {planPropio && ' (importado)'}. Verificá siempre con el Régimen de correlatividades oficial.
      </footer>

      {materiaSel && (
        <DetalleMateria
          key={materiaSel.id}
          plan={plan}
          materia={materiaSel}
          progreso={progreso}
          onCambiar={cambiar}
          onAbrir={setSeleccion}
          onCerrar={cerrar}
        />
      )}

      {aviso && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md rounded-xl border border-line bg-surface px-4 py-3 text-sm shadow-2xl animate-[subir_.2s_ease]"
        >
          <div className="flex items-start gap-3">
            <p className="flex-1">{aviso.texto}</p>
            <button type="button" onClick={() => setAviso(null)} className="text-muted hover:text-ink" aria-label="Cerrar aviso">
              <Icon name="x" />
            </button>
          </div>
          {!!aviso.detalle?.length && (
            <ul className="mt-2 max-h-40 list-disc space-y-0.5 overflow-y-auto pl-5 text-xs text-warn">
              {aviso.detalle.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <input
        ref={inputPlan}
        type="file"
        accept=".xlsx,.xls"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) importarPlan(f)
          e.target.value = ''
        }}
      />
      <input
        ref={inputBackup}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) importarBackup(f)
          e.target.value = ''
        }}
      />
    </div>
  )
}
