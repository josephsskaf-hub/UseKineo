// KINEO-CREDITO-VITRINE-2612 — tira, em memória, os trechos em que esta entrega passou a dizer o crédito pela regra de quem lê, dos arquivos que
// guardiões antigos comparam byte a byte. Só para teste: a camada mais nova sai primeiro e o guardião antigo confere a dele como sempre.
// Trecho ausente ou repetido (edição nova por cima) = o texto volta como veio, e o guardião antigo decide. As frases novas são provadas em
// scripts/test-credito-vitrine-2612.mjs.
import { readFileSync } from 'node:fs'
const FONTES = JSON.parse(readFileSync(new URL('./desfaz-credito-vitrine-2612-fontes.json', import.meta.url), 'utf8'))
export const CREDITO_VITRINE_2612_ARQUIVOS = Object.keys(FONTES)
const literal = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** O texto sem esta entrega. `file` = caminho relativo. O final de cada linha fica como está no arquivo. */
export function semCreditoVitrine2612(source, file) {
  const trechos = FONTES[String(file ?? '').replace(/\\/g, '/')]
  if (!trechos || typeof source !== 'string') return source
  let r = source
  for (const [antes, depois] of trechos) {
    const achados = [...r.matchAll(new RegExp(depois.split('\n').map(literal).join('\\r*\\n'), 'g'))]
    if (achados.length !== 1) return source
    const [{ 0: trecho, index }] = achados, fim = /\r*\n/.exec(trecho)?.[0] ?? '\n'
    r = r.slice(0, index) + antes.replaceAll('\n', fim) + r.slice(index + trecho.length)
  }
  return r
}
