import { semK4Sempre0511 } from './desfaz-k4-sempre-0511.mjs' // KINEO-K4-SEMPRE-0511 — a camada mais nova (05/11) sai primeiro
import { semConsertos2710 } from './desfaz-consertos-2710.mjs' // KINEO-CONSERTOS-2710 — as 6 entregas de 27/10 (camada mais nova) saem primeiro
import { semQualidadeElenco2910 } from './desfaz-qualidade-elenco-2910.mjs'
// KINEO-ADS-CENA-95-PACING-2110 — camada mais nova, snapshot exato; usado só pelos guardiões históricos.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { semAdsCenaRetomada2110 } from './desfaz-ads-cena-retomada-2110.mjs' // KINEO-ADS-CENA-RETOMADA-2110
import { semCartoonTracao2210 } from './desfaz-cartoon-tracao-2210.mjs' // KINEO-CARTOON-TRACAO-2210
export const CENA95_PACING_MARK = 'KINEO-ADS-CENA-95-PACING-2110'
export const CENA95_PACING_BASE = '2b2ea93971ca7fef45ec1bfa46d94d48281bd934'
const table = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'desfaz-ads-cena-95-pacing-2110-fontes.json'), 'utf8'))
export const CENA95_PACING_FILES = Object.freeze(Object.keys(table))
export const CENA95_PACING_NEW = Object.freeze([
  "docs/ADS-CENA-95-PACING-2026-10-22.md",
  "lib/ads/cena/composition95.ts",
  "lib/ads/cena/moderation95.ts",
  "lib/ads/cena/preflight95.ts",
  "lib/ads/cena/script95Repair.ts",
  "lib/ads/cena/speech95Policy.ts",
  "scripts/test-ads-cena-95-pacing-2110.mjs",
  "scripts/test-support/ads-cena-95-pacing-fixtures-2110.mjs",
  "scripts/test-support/desfaz-ads-cena-95-pacing-2110-fontes.json",
  "scripts/test-support/desfaz-ads-cena-95-pacing-2110.mjs"
])
// Somente a fotografia histórica do prazo do chamador. O arquivo completo
// e o resultado precisam bater com os dois commits, inclusive fora do trecho.
export function semMusicaAds2712(texto, file) {
  if (typeof texto !== 'string' || String(file).replace(/\\/g, '/') !== 'lib/ads/v2Advance.ts') return texto
  const lf = texto.replace(/\r\n/g, '\n')
  const sha2712 = t => createHash('sha256').update(t).digest('hex')
  if (sha2712(lf) !== 'b7cc9d292381553700f35ae35c0d949220bb038c7123116d4b21e018168dc5b6') return texto
  const delta = "  // MUSICA-ADS-2712. O áudio do apresentador pode estar no próprio vídeo.\n  // A Cena 95 tem sempre locução ou fala nativa e mantém a montagem original.\n  if (musicUrl && order.narration === false && !voiceUrl && !order.voice_url && !presenterRow && !presenterSource && !plan.presenter && !plan.cena) {\n    try {\n      const { ajustarTrilhaDoAnuncio2712 } = await import('@/lib/ads/musicaNoPonto2712')\n      source = await ajustarTrilhaDoAnuncio2712(admin, order, musicUrl, source)\n    } catch { /* a trilha original continua disponível */ }\n  }\n"
  if (lf.split(delta).length !== 2) throw Error('musica-ads-2712: trecho ausente ou repetido')
  const base = lf.replace(delta, '')
  if (sha2712(base) !== '21c7188caa0888dd61daf20903c63a8866bd49f6eb3eb81423aaca2fbc3e62c1') throw Error('musica-ads-2712: base divergente')
  return texto.includes('\r\n') ? base.replace(/\n/g, '\r\n') : base
}

export function semAdsCena95Pacing2110(texto, file) {
  texto = semMusicaAds2712(texto, file)
  texto = semK4Sempre0511(texto, file)
  texto = semQualidadeElenco2910(texto, file) // KINEO-QUALIDADE-REGRESSOES-2910 — remove only the exact reviewed newer delta, before idiomas/pacing hashes; original assertions/mutants stay unchanged.
  texto = semConsertos2710(texto, file) // KINEO-CONSERTOS-2710
  texto = semCartoonTracao2210(texto, file) // KINEO-CARTOON-TRACAO-2210 — newest exact delta before historical adapters/hashes.
  texto = semAdsCenaRetomada2110(texto, file) // KINEO-ADS-CENA-RETOMADA-2110 — antes da marca e do hash da camada anterior.
  const relative = String(file ?? '').replace(/\\/g, '/'), known = table[relative]
  if (!known || typeof texto !== 'string' || !texto.includes(CENA95_PACING_MARK)) return texto
  const hash = createHash('sha256').update(texto.replace(/\r\n/g, '\n')).digest('hex')
  if (hash === known.beforeHash) return texto
  if (hash !== known.afterHash) throw new Error('desfaz-ads-cena-95-pacing-2110: fonte divergente ' + relative)
  return texto.includes('\r\n') ? known.before.replace(/\n/g, '\r\n') : known.before
}
