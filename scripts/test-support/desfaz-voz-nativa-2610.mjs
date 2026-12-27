import { semLinguaDaIdeia2612 } from './desfaz-lingua-da-ideia-2612.mjs' // KINEO-LINGUA-DA-IDEIA-2612 — a camada mais nova sai primeiro
import { semConsertos2710 } from './desfaz-consertos-2710.mjs' // KINEO-CONSERTOS-2710 — as 6 entregas de 27/10 (camada mais nova) saem primeiro
// [TRAVA 8.2 — vai do fundador 26/10 "2A"] KINEO-VOZ-NATIVA-2610 — desfaz EXATO, em memória, da voz nativa MiniMax em português e
// espanhol (lib/textLanguage.ts: minimaxPrimary nas linhas pt/es). Tabela em desfaz-voz-nativa-2610-hunks.json. Sem a marca = intocado;
// trecho ausente/ambíguo ou resultado diferente da base = LANÇA. Camada MAIS NOVA: desfaz-filme15-rosto-2610 chama isto PRIMEIRO.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
export const MARCA_VOZ_NATIVA_2610 = 'KINEO-VOZ-NATIVA-2610'
export const VOZ_NATIVA_2610 = JSON.parse(readFileSync(new URL('./desfaz-voz-nativa-2610-hunks.json', import.meta.url), 'utf8'))
export const VOZ_NATIVA_2610_NOVOS = Object.freeze(['scripts/test-voz-nativa-2610.mjs', 'scripts/test-support/desfaz-voz-nativa-2610.mjs', 'scripts/test-support/desfaz-voz-nativa-2610-hunks.json'])
const sha = (t) => createHash('sha256').update(t).digest('hex')

export function semVozNativa2610(texto, p) {
  texto = semConsertos2710(semLinguaDaIdeia2612(texto, p), p) // KINEO-CONSERTOS-2710
  const rel = String(p ?? '').split(String.fromCharCode(92)).join('/')
  const entry = VOZ_NATIVA_2610.scope[rel]
  if (typeof texto !== 'string' || !entry || !texto.includes(MARCA_VOZ_NATIVA_2610)) return texto
  const crlf = texto.includes('\r\n')
  let t = texto.replace(/\r\n/g, '\n')
  if (sha(t) === entry.beforeSha256) return texto
  // 228bc5329, lib/textLanguage.ts:233–267. Este bloco posterior é independente
  // de MiniMax. A remoção exige as 35 linhas contíguas, o hash delas E a fonte
  // exata de 26/10 depois do corte. A conferência do beforeSha256 continua abaixo.
  const numeral = 'KINEO-LEGENDA-NUMERO-RTL-0111'
  if (rel === 'lib/textLanguage.ts' && t.includes(numeral)) {
    const lines = t.split('\n')
    const start = lines.findIndex(line => line.includes(numeral))
    const run = lines.slice(start, start + 35)
    if (start !== 206 || run.length !== 35 || !run.every(line => line.includes(numeral)) ||
        sha(run.join('\n')) !== '4e4052e0a1da105a6a27441467b4e840119fe775349ce47873a0ac68b4d45ceb') {
      throw new Error('desfaz ' + numeral + ': trecho ausente ou alterado em ' + rel)
    }
    lines.splice(start, 35)
    t = lines.join('\n')
    if (t.includes(numeral) || sha(t) !== entry.afterSha256) throw new Error('desfaz ' + numeral + ': origem de 26/10 divergente em ' + rel)
  }
  for (const h of entry.hunks) {
    const n = t.split(h.after).length - 1
    if (n !== 1) throw new Error(`desfaz ${MARCA_VOZ_NATIVA_2610}: trecho ${n === 0 ? 'ausente' : 'ambíguo'} em ${rel}`)
    t = t.replace(h.after, () => h.before)
  }
  if (sha(t) !== entry.beforeSha256) throw new Error(`desfaz ${MARCA_VOZ_NATIVA_2610}: resultado diverge da base em ${rel}`)
  return crlf ? t.replace(/\n/g, '\r\n') : t
}
