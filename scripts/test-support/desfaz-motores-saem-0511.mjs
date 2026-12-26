// KINEO-MOTORES-SAEM-0511 — [TRAVA 8.2 — fundador 05/11 "3 sim"] (Kling 2.5, Veo 3.1 e Omni fora da oferta; Kling 3 vira Kling 4.0 na oferta).
// Recibo EXATO desta entrega no escritor: para cada arquivo existente, o hash de antes (origin/main),
// o de depois e os trechos trocados; para cada arquivo novo, o hash dele. Um guardião histórico só ignora o arquivo se desfazer
// estes trechos devolver EXATAMENTE a origin/main — edição desconhecida, parcial ou a mais continua reprovando. Nunca usar em lib/app.
import { readFileSync } from 'node:fs'
import { semElencoFim0511 } from './desfaz-elenco-fim-0511.mjs' // KINEO-ELENCO-ATE-O-FIM-0511 — a camada mais nova sai primeiro
import { semMotoresLimpos0212 } from './desfaz-motores-limpos-0212.mjs' // KINEO-MOTORES-LIMPOS-0212 — camada mais nova (02/12) sai primeiro
import { semCreditoVitrine2612 } from './desfaz-credito-vitrine-2612.mjs' // KINEO-CREDITO-VITRINE-2612 — a camada mais nova sai primeiro
import { createHash } from 'node:crypto'

export const MOTORES_SAEM_0511 = JSON.parse(readFileSync(new URL('./desfaz-motores-saem-0511-fontes.json', import.meta.url), 'utf8'))
const lf = (t) => String(t).replace(/\r\n/g, '\n')
const sha = (t) => createHash('sha256').update(t).digest('hex')
const rel = (f) => String(f ?? '').replace(/\\/g, '/')

/** O texto de hoje sem esta entrega (exato) — ou o mesmo texto, se ele não é o "depois" desta entrega. */
export function semMotoresSaem0511(source, file) {
  source = semCreditoVitrine2612(source, file)
  source = semMotoresLimpos0212(source, file) // KINEO-MOTORES-LIMPOS-0212
  source = semElencoFim0511(source, file) // KINEO-ELENCO-ATE-O-FIM-0511
  const entry = MOTORES_SAEM_0511.scope[rel(file)]
  if (typeof source !== 'string' || !entry) return source
  const text = lf(source)
  if (sha(text) !== entry.afterSha256) return source
  let result = text
  for (const h of entry.hunks) {
    if (result.split(h.after).length !== 2) throw Error('desfaz-motores-saem-0511: trecho ausente/ambiguo ' + rel(file))
    result = result.replace(h.after, () => h.before)
  }
  if (sha(result) !== entry.beforeSha256) throw Error('desfaz-motores-saem-0511: resultado divergente ' + rel(file))
  return source.includes('\r\n') ? result.replace(/\n/g, '\r\n') : result
}

/** O arquivo de hoje é exatamente "origin/main + esta entrega"? (arquivo novo: hash exato e ausente na origin/main) */
export function deltaMotoresSaem0511Exato(source, upstream, file) {
  if (typeof source !== 'string') return false
  const path = rel(file), text = lf(semElencoFim0511(source, path)), entry = MOTORES_SAEM_0511.scope[path] // KINEO-ELENCO-ATE-O-FIM-0511
  if (entry) return typeof upstream === 'string' && sha(text) === entry.afterSha256 && sha(lf(upstream)) === entry.beforeSha256 && lf(semMotoresSaem0511(text, path)) === lf(upstream)
  const added = MOTORES_SAEM_0511.addedSources[path]
  return !!added && upstream === null && sha(text) === added
}

/** readFileSync com esta camada desfeita (só nos arquivos do recibo e só se forem exatamente o "depois"); aceita caminho absoluto ou relativo à raiz. */
import { readFileSync as lerCru } from 'node:fs'
import { relative as relativo, join as juntar, isAbsolute as eAbsoluto } from 'node:path'
const RAIZ_MOTORES_SAEM = juntar(import.meta.dirname, '..', '..')
export function lerSemMotoresSaem(arquivo, codificacao) {
  const texto = lerCru(arquivo, codificacao)
  if (typeof texto !== 'string') return texto
  const r = rel(eAbsoluto(String(arquivo)) ? relativo(RAIZ_MOTORES_SAEM, String(arquivo)) : String(arquivo))
  return semMotoresSaem0511(texto, r)
}
