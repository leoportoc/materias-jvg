import { useEffect, useState } from 'react'

export function leer<T>(clave: string, porDefecto: T): T {
  try {
    const raw = localStorage.getItem(clave)
    return raw === null ? porDefecto : (JSON.parse(raw) as T)
  } catch {
    return porDefecto
  }
}

export function useLocalStorage<T>(clave: string, inicial: T | (() => T)) {
  const [valor, setValor] = useState<T>(() =>
    leer(clave, typeof inicial === 'function' ? (inicial as () => T)() : inicial),
  )
  useEffect(() => {
    try {
      localStorage.setItem(clave, JSON.stringify(valor))
    } catch {
      // almacenamiento lleno o bloqueado: la app sigue funcionando en memoria
    }
  }, [clave, valor])
  return [valor, setValor] as const
}

export function descargar(nombre: string, contenido: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }))
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre })
  a.click()
  URL.revokeObjectURL(url)
}
