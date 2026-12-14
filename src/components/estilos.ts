import type { EstadoVisual } from '../lib/logic'
import type { IconName } from './Icon'

/** Clases por estado visual (literales completos para que Tailwind las detecte) */
export const ESTILO: Record<EstadoVisual, { text: string; bar: string; soft: string; ring: string; icon: IconName }> = {
  aprobada: { text: 'text-ok', bar: 'bg-ok', soft: 'bg-ok/12', ring: 'ring-ok/35', icon: 'check' },
  cursando: { text: 'text-warn', bar: 'bg-warn', soft: 'bg-warn/12', ring: 'ring-warn/35', icon: 'clock' },
  regular: { text: 'text-reg', bar: 'bg-reg', soft: 'bg-reg/12', ring: 'ring-reg/35', icon: 'hourglass' },
  disponible: { text: 'text-avail', bar: 'bg-avail', soft: 'bg-avail/12', ring: 'ring-avail/35', icon: 'open' },
  bloqueada: { text: 'text-lock', bar: 'bg-lock', soft: 'bg-lock/12', ring: 'ring-lock/35', icon: 'lock' },
}
