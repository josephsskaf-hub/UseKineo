import { naMesmaLeitura2712 } from './mesma-leitura-2712.mjs'
import { semK4Sempre0511 } from './desfaz-k4-sempre-0511.mjs' // KINEO-K4-SEMPRE-0511 — a camada mais nova (05/11) sai primeiro
// KINEO-ADS-CENA-95-PLAN-FAILED-2110 — camada mais nova, snapshot exato; usado só pelos guardiões históricos.
import { semPaginasIaClaras2110 } from './desfaz-paginas-ia-claras-2110.mjs' // KINEO-PAGINAS-IA-CLARAS-2110 [TRAVA 8.2 — vai do fundador 21/10 "a preta está muito longe do que é o site"]
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { semAdsCena95Pacing2110 } from './desfaz-ads-cena-95-pacing-2110.mjs' // KINEO-ADS-CENA-95-PACING-2110
import { semCartoonTracao2210 } from './desfaz-cartoon-tracao-2210.mjs' // KINEO-CARTOON-TRACAO-2210
export const ADS_CENA_95_PLAN_FAILED_MARK = 'KINEO-ADS-CENA-95-PLAN-FAILED-2110'
export const ADS_CENA_95_PLAN_FAILED_BASE = '3e7ef8a42ea6c1f8566a6dbb55f10cc838b0dbdb'
const table = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'desfaz-ads-cena-95-plan-failed-2110-fontes.json'), 'utf8'))
export const ADS_CENA_95_PLAN_FAILED_FILES = Object.freeze(Object.keys(table))
export const ADS_CENA_95_PLAN_FAILED_NEW = Object.freeze([
  'lib/ads/cena/script95Contract.ts', 'scripts/test-ads-cena-95-plan-failed-2110.mjs',
  'scripts/test-support/desfaz-ads-cena-95-plan-failed-2110.mjs', 'scripts/test-support/desfaz-ads-cena-95-plan-failed-2110-fontes.json',
  'docs/ADS-CENA-95-PLAN-FAILED-2026-10-22.md',
])
export function semAdsCena95PlanFailed2110(texto, file) {
  return naMesmaLeitura2712(semAdsCena95PlanFailed2110SemReuso, texto, file)
}
function semAdsCena95PlanFailed2110SemReuso(texto, file) {
  texto = semK4Sempre0511(texto, file)
  texto = semCartoonTracao2210(texto, file) // KINEO-CARTOON-TRACAO-2210 — newest exact delta before historical adapters/hashes.
  texto = semPaginasIaClaras2110(texto, file) // KINEO-PAGINAS-IA-CLARAS-2110 [TRAVA 8.2 — vai do fundador 21/10 "a preta está muito longe do que é o site"] — integração mais nova antes das camadas Ads e dos hashes.
  texto = semAdsCena95Pacing2110(texto, file) // KINEO-ADS-CENA-95-PACING-2110 — antes da marca e do hash da camada anterior.
  const relative = String(file ?? '').replace(/\\/g, '/'), known = table[relative]
  if (!known || typeof texto !== 'string' || !texto.includes(ADS_CENA_95_PLAN_FAILED_MARK)) return texto
  const hash = createHash('sha256').update(texto.replace(/\r\n/g, '\n')).digest('hex')
  if (hash === known.beforeHash) return texto
  if (hash !== known.afterHash) throw new Error('desfaz-ads-cena-95-plan-failed-2110: fonte divergente ' + relative)
  return texto.includes('\r\n') ? known.before.replace(/\n/g, '\r\n') : known.before
}
