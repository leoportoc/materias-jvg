import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'

type Tema = 'dark' | 'light'
type Paleta = 'medianoche' | 'ciruela' | 'oceano'

const PALETAS: { id: Paleta; nombre: string; colores: [string, string, string] }[] = [
  { id: 'medianoche', nombre: 'Medianoche', colores: ['#1d212c', '#8c9bff', '#4fd1a5'] },
  { id: 'ciruela', nombre: 'Ciruela', colores: ['#221e29', '#d199f0', '#5fd3b0'] },
  { id: 'oceano', nombre: 'Océano', colores: ['#172329', '#4fc3e8', '#7ad67a'] },
]

function guardar(clave: string, valor: string) {
  try {
    localStorage.setItem(clave, valor)
  } catch {
    /* sin almacenamiento: dura la sesión */
  }
}

export function Apariencia() {
  const raiz = document.documentElement
  const [tema, setTema] = useState<Tema>(raiz.dataset.theme === 'light' ? 'light' : 'dark')
  const [paleta, setPaleta] = useState<Paleta>((raiz.dataset.paleta as Paleta) || 'medianoche')
  const [abierto, setAbierto] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    raiz.dataset.theme = tema
    raiz.dataset.paleta = paleta
    guardar('jvg-tema', tema)
    guardar('jvg-paleta', paleta)
  }, [raiz, tema, paleta])

  useEffect(() => {
    if (!abierto) return
    const cerrar = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setAbierto(false)
    }
    document.addEventListener('mousedown', cerrar)
    document.addEventListener('keydown', cerrar)
    return () => {
      document.removeEventListener('mousedown', cerrar)
      document.removeEventListener('keydown', cerrar)
    }
  }, [abierto])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setAbierto((a) => !a)}
        aria-expanded={abierto}
        aria-label="Apariencia"
        title="Apariencia"
        className="rounded-lg border border-line bg-card p-2 hover:bg-card-hover"
      >
        <Icon name={tema === 'dark' ? 'moon' : 'sun'} />
      </button>
      {abierto && (
        <div className="absolute right-0 z-30 mt-2 w-60 rounded-xl border border-line bg-surface p-3 shadow-2xl animate-[aparecer_.1s_ease]">
          <p className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">Modo</p>
          <div className="mb-4 grid grid-cols-2 gap-1 rounded-lg bg-card p-1 text-sm">
            {(
              [
                ['dark', 'Oscuro', 'moon'],
                ['light', 'Claro', 'sun'],
              ] as const
            ).map(([id, label, icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTema(id)}
                aria-pressed={tema === id}
                className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 ${tema === id ? 'bg-accent text-on-accent' : 'text-muted hover:text-ink'}`}
              >
                <Icon name={icon} className="size-3.5" />
                {label}
              </button>
            ))}
          </div>
          <p className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">Paleta</p>
          <div className="space-y-1">
            {PALETAS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPaleta(p.id)}
                aria-pressed={paleta === p.id}
                className={`flex w-full items-center gap-3 rounded-lg border px-2.5 py-2 text-sm ${paleta === p.id ? 'border-accent bg-accent/10' : 'border-transparent hover:bg-card-hover'}`}
              >
                <span className="flex">
                  {p.colores.map((c, i) => (
                    <span key={c} className="size-4 rounded-full ring-2 ring-surface" style={{ background: c, marginLeft: i ? -5 : 0 }} />
                  ))}
                </span>
                {p.nombre}
                {paleta === p.id && <Icon name="check" className="ml-auto size-4 text-accent" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
