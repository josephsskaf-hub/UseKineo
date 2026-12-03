// KINEO-FILME-15S-SEM-H3-0212 — Recibo EXATO desta entrega (o filme padrão de 15 s na esteira do grátis), no padrão de desfaz-figura-vestida-3011:
// o hash de antes (commit-base), o de depois e os trechos trocados em cada arquivo tocado, mais o hash dos 2 arquivos novos. Um guardião histórico só lê o
// arquivo "como era" se desfazer estes trechos devolver EXATAMENTE a base — edição desconhecida, parcial ou a mais reprova. Nunca usar em lib/app.
// Gerado por scripts/test-support/gerar-recibo-filme-15s-sem-h3-0212.mjs (rodar de novo se o código mudar).
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

export const FILME_15S_SEM_H3_0212 = JSON.parse(readFileSync(new URL('./desfaz-filme-15s-sem-h3-0212-fontes.json', import.meta.url), 'utf8'))
const MARCA = 'KINEO-FILME-15S-SEM-H3-0212'
const lf = (t) => String(t).replace(/\r\n/g, '\n')
const sha = (t) => createHash('sha256').update(t).digest('hex')
const rel = (f) => String(f ?? '').replace(/\\/g, '/')
export const ARQUIVOS_FILME_15S_SEM_H3_0212 = Object.keys(FILME_15S_SEM_H3_0212.scope)

const rotaDoFilme = 'app/api/generate-video-cinematic/route.ts'
const importDoSelo = "import { standardFilmRetirementOffer } from '@/lib/cinematic/standardFilmOffer0212'\n"
const recusaComSelo = 'const aposentado = standardFilmRetirementOffer(engineRetired(body.engine), duration, aspectRequested)'
const recusaAnterior = 'const aposentado = engineRetired(body.engine)'

/** Compatibilidade do recibo com a apresentação da alternativa no 410. O hash original confirma todo o resto. */
export function semApresentacaoSelo15s0212(source, file) {
  if (file !== rotaDoFilme || typeof source !== 'string') return source
  const text = lf(source)
  if (text.split(importDoSelo).length !== 2 || text.split(recusaComSelo).length !== 2) return source
  const anterior = text.replace(importDoSelo, '').replace(recusaComSelo, recusaAnterior)
  return sha(anterior) === FILME_15S_SEM_H3_0212.scope[rotaDoFilme].afterSha256 ? anterior : source
}

/** O texto de hoje sem esta entrega (exato). Fonte que já não traz a marca (base, ou já projetada por um guardião histórico) volta igual. */
export function semFilme15sSemH30212(source, file) {
  const entry = FILME_15S_SEM_H3_0212.scope[rel(file)]
  if (typeof source !== 'string' || !entry) return source
  const text = lf(semApresentacaoSelo15s0212(source, rel(file))), hash = sha(text)
  if (hash === entry.beforeSha256 || !text.includes(MARCA)) return source
  if (hash !== entry.afterSha256) throw Error('desfaz-filme-15s-sem-h3-0212: fonte divergente ' + rel(file))
  let result = text
  for (const h of entry.hunks) {
    if (!h.after || result.split(h.after).length !== 2) throw Error('desfaz-filme-15s-sem-h3-0212: trecho ausente/ambiguo ' + rel(file))
    result = result.replace(h.after, () => h.before)
  }
  if (sha(result) !== entry.beforeSha256) throw Error('desfaz-filme-15s-sem-h3-0212: resultado divergente ' + rel(file))
  return source.includes('\r\n') ? result.replace(/\n/g, '\r\n') : result
}

/** O arquivo de hoje é exatamente "base + esta entrega"? (arquivo novo: hash exato e ausente na base) */
export function deltaFilme15sSemH30212Exato(source, upstream, file) {
  if (typeof source !== 'string') return false
  const path = rel(file), text = lf(semApresentacaoSelo15s0212(source, path)), entry = FILME_15S_SEM_H3_0212.scope[path]
  try {
    if (entry) return typeof upstream === 'string' && sha(text) === entry.afterSha256 && sha(lf(upstream)) === entry.beforeSha256 && lf(semFilme15sSemH30212(text, path)) === lf(upstream)
  } catch { return false }
  const added = FILME_15S_SEM_H3_0212.addedSources[path]
  return !!added && upstream === null && sha(text) === added
}
