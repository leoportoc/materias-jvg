import { useEffect, useRef, useState } from 'react'
import { Icon, type IconName } from './Icon'

export interface Accion {
  label: string
  icon: IconName
  onClick: () => void
  peligro?: boolean
  separador?: boolean
}

export function MenuAcciones({ acciones }: { acciones: Accion[] }) {
  const [abierto, setAbierto] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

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
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-lg border border-line bg-card px-3 py-2 text-sm hover:bg-card-hover"
      >
        <Icon name="download" />
        <span className="hidden sm:inline">Exportar / Datos</span>
      </button>
      {abierto && (
        <ul
          role="menu"
          className="absolute right-0 z-30 mt-2 w-64 overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-2xl animate-[aparecer_.1s_ease]"
        >
          {acciones.map((a) => (
            <li key={a.label} role="none" className={a.separador ? 'mt-1 border-t border-line pt-1' : ''}>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setAbierto(false)
                  a.onClick()
                }}
                className={`flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-card-hover ${a.peligro ? 'text-danger' : ''}`}
              >
                <Icon name={a.icon} className="size-4 shrink-0 opacity-80" />
                {a.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
