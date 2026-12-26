// KINEO-ROUPA-DA-DECADA-2612 — a lista de roupa da década serve homem e mulher ao mesmo tempo ("fedoras, wide-lapel suits, bias-cut dresses"): a ficha de uma mulher pedia chapéu de homem.
// Quem a pessoa é não se decide aqui: vale o gênero que a ficha já traz, o nome (tabela da casa) e as primeiras palavras da descrição. Um basta; se dois discordam, ou se nenhum diz, a lista de sempre.
// Módulo puro.
export type ModoRoupaDaDecada2612 = 'off' | 'public'
/** 'off' = a lista de antes, byte a byte. */
export const ROUPA_DA_DECADA_2612: ModoRoupaDaDecada2612 = 'public'
type Quem = 'man' | 'woman' | null

const DELE = /\b(?:fedoras?(?: hats?)?|bowler hats?|top hats?|flat caps?|boaters?|newsboy caps?|waistcoats|frock coats|suits(?: with skinny ties)?|skinny ties|pleated trousers|sideburns)\b/i
const DELA = /\b(?:skirts|dresses|bonnets|cloche hats?|victory-roll hair|beehive|bouffant|permed hair)\b/i

/** Só a abertura: artigo, adjetivos e woman/girl/man/boy, seguido de "with", "in", "wearing", vírgula ou fim. Qualquer outra palavra no caminho = não diz. */
const ABERTURA = /^(?:an?\s+)?(?:(?!(?:an?|the|and|or|as|not|like|of|with|in|on|at|by|for|to|from|every|his|her|their|my|your|our|next|beside|near|behind|[\p{L}-]+ing)[\s,])[\p{L}\d-]+,?\s+){0,6}?(?:(woman|girl|schoolgirl|lady)|(man|boy|schoolboy|gentleman))(?=\s+(?:with|in|wearing|of|who|aged)\s|\s*[,.;]|\s*$)/iu
export function quemPelaAbertura2612(ficha: string, nome: string): Quem {
  const t = String(ficha ?? '').trim()
  const semNome = nome && t.toLowerCase().startsWith(nome.toLowerCase()) ? t.slice(nome.length).replace(/^[\s,]+/, '') : t
  const m = ABERTURA.exec(/as the request describes:\s*([\s\S]*)$/i.exec(semNome)?.[1] ?? semNome)
  return !m ? null : m[1] ? 'woman' : 'man'
}

const FALA_DELA = /\b(?:wom[ae]n|girls?|schoolgirl|lady|she|her|hers|mother|daughter|sister|wife|widow)\b/i
const FALA_DELE = /\b(?:m[ae]n|boys?|schoolboy|gentleman|he|him|his|father|son|brother|husband|widower)\b/i

/** A lista de roupa da década sem as peças do outro. */
export function roupaDeQuem2612(lista: string, pessoa: { ficha: string; nome: string; genero: Quem; generoDoNome: Quem }, modo: ModoRoupaDaDecada2612 = ROUPA_DA_DECADA_2612): string {
  if (modo !== 'public') return lista
  const abertura = quemPelaAbertura2612(pessoa.ficha, pessoa.nome)
  const ditos = new Set([pessoa.genero, pessoa.generoDoNome, abertura].filter((x) => x))
  // só o nome diz, e a ficha fala do outro em algum lugar ("Max, a smiling young woman…"): na dúvida, a lista inteira
  if (!pessoa.genero && !abertura && (pessoa.generoDoNome === 'man' ? FALA_DELA : FALA_DELE).test(pessoa.ficha)) return lista
  const i = lista.indexOf(': ')
  if (ditos.size !== 1 || i < 0) return lista
  const fora = ditos.has('woman') ? DELE : DELA
  const pecas = lista.slice(i + 2).split(/,\s*|\s+and\s+/).map((p) => p.trim()).filter(Boolean)
  const ficam = pecas.filter((p) => !fora.test(p))
  return ficam.length === pecas.length ? lista : ficam.length ? `${lista.slice(0, i)}: ${ficam.join(', ')}` : lista.slice(0, i)
}
