// Regenera src/data/plan.json a partir del Excel del instituto.
// Uso: npm run importar-plan -- [ruta.xlsx]   (por defecto datos/plan-JVG.xlsx)
import { readFileSync, writeFileSync } from 'node:fs'
import { parsePlan } from '../src/lib/parsePlan.ts'

const ruta = process.argv[2] ?? 'datos/plan-JVG.xlsx'
const buf = readFileSync(ruta)
const { plan, advertencias } = parsePlan(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))

writeFileSync(new URL('../src/data/plan.json', import.meta.url), JSON.stringify(plan, null, 2) + '\n')
console.log(`✔ ${plan.materias.length} materias importadas desde ${ruta}`)
for (const a of advertencias) console.warn(`  ⚠ ${a}`)
