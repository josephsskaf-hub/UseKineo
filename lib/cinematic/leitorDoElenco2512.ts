// KINEO-LEITOR-DO-ELENCO-2512 — duas leituras de texto, separadas do leitor de elenco que já roda (mexer no pedido dele mudaria a ficha dos filmes de hoje):
//   A. o TRECHO: as palavras do pedido que dizem como cada pessoa é, copiadas letra por letra. O modelo aponta; o código só aceita o que está escrito lá.
//   B. ONDE a pessoa está no plano: em pessoa, dentro de uma imagem (foto, tela, lembrança), só citada, ou a palavra nem é ela ("April" o mês).
// Nasceu de quatro voltas de regra por lista de palavras ("1. Leo, 2. Mara" virou idade; o vestido da moça foi para o Omar; "Marta's empty chair" virou a Marta sentada).
// HOJE SÓ A SONDA DA CASA CHAMA ESTE MÓDULO: nenhum filme lê o resultado. Falha, prazo, formato torto ou trecho recusado = null = o filme de sempre.
import { AI_TEXT_MODELS, OPENAI_SUBSTITUTES_2512 } from '@/lib/aiModels'
import { corpoDoSubstituto2512 } from '@/lib/modelosDesligados2512'
import { perguntaSemantica, type OpcoesSemanticas } from '@/lib/cinematic/sujeitoObrigatorio'

export const LEITOR_DO_ELENCO_2512_VERSAO = 'leitor_do_elenco_2512_v2'
export const LEITOR_DO_ELENCO_2512_MODELO = AI_TEXT_MODELS.research // gpt-4.1-mini: no ensaio de 25/11 errou menos que o 4o-mini e o 4o
const PEDIDO_MAX = 4000, TRECHO_MAX = 200, NOMES_MAX = 8, PLANOS_MAX = 14, PLANO_MAX = 700
const limpa = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()
const escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const temPalavra = (t: string, p: string, f = 'iu') => new RegExp(`(?<![\\p{L}\\p{N}])${escapa(p)}(?![\\p{L}\\p{N}])`, f).test(t)
const letras = (s: string) => Array.from(s).length

// ── A. o trecho ──
export const SISTEMA_TRECHO_2512 = 'You read what a customer wrote to order a short film. For each listed character, find the words of the request that say what this character IS or LOOKS LIKE: age, kind of person or being, body, face, hair, clothes, colours. '
  + '"quote": ONE continuous piece of the request, copied exactly, character for character, same language, same spelling, at most 200 characters. Never translate, never fix, never join two places. Take the piece that describes the most and stop before the action begins. '
  + 'The piece must be about this character only. If another person, an animal or an object with its own look comes right after ("a tall man named Omar with a girl in a red dress"), stop before it: the dress is hers, not his. '
  + 'null when the request does not describe this character: a name, a job, a story role ("brave lead", "villainess"), a personality, a power, what they do, where they live or what they feel is not a look. '
  + 'Watch who owns the words: in "Ben\'s 90-year-old grandpa, thin and bald" the age and the look are the grandpa\'s, and in "Milo looks like his father, a bearded giant" the beard is the father\'s: both are null for Ben and Milo. '
  + '"age": the exact words that state THIS character\'s age with its unit or spelled out ("10-year-old", "de 9 anos", "ocho años", "aged twelve"), or null. A list number, a scene number, a count, a score, a price, a year or a number in parentheses without a unit is never an age. '
  + '"look": true only when the quote says something the camera can see about this character\'s body, face, hair, clothes, colours, size, age or kind of being; false for anything else. '
  + '"mixed": true when the quote also describes or names someone or something else, otherwise false. When in doubt, null.'
export const ESQUEMA_TRECHO_2512 = { type: 'object', additionalProperties: false, required: ['characters'], properties: { characters: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['id', 'quote', 'age', 'look', 'mixed'],
  properties: { id: { type: 'integer' }, quote: { type: ['string', 'null'] }, age: { type: ['string', 'null'] }, look: { type: 'boolean' }, mixed: { type: 'boolean' } } } } } } as const

export type RecusaDoTrecho2512 = 'sem_trecho' | 'misturado' | 'nao_esta_escrito' | 'longo' | 'nome_de_outro' | 'outro_ser' | 'repetido' | 'so_o_nome' | 'nao_e_aparencia' | 'e_de_parente'
export interface TrechoLido2512 { nome: string; trecho: string | null; inicio: number | null; recusa: RecusaDoTrecho2512 | null; idade: number | null; idadeRecusada: boolean }
/** Só RECUSA, nunca aceita: outro ser ligado por "with", "and", "next to". Uma palavra que falte aqui não aceita nada sozinha: o leitor também responde `mixed`. */
const OUTRO_SER = /(?<!\p{L})(?:with|and|beside|next to|near|holding|carrying|com|e|con|y|avec|et|mit|und)\s+(?:(?:an?|the|his|her|their|two|three|um|uma|o|a|seu|sua|un|una|su|une|son|sa|ein|eine|einen|einer|seinem|seiner|ihrem|ihrer)\s+)(?:[\p{L}-]+\s+){0,3}?(?:girl|boy|woman|man|lady|child|baby|kid|friend|sister|brother|mother|father|wife|husband|dog|cat|puppy|kitten|horse|bird|parrot|wolf|menina|menino|mulher|homem|cachorro|gato|criança|niña|niño|mujer|hombre|perro|fille|garçon|femme|homme|chien|chat|mädchen|junge|frau|mann|hund|katze)(?!\p{L})/iu
const EXTENSO: Record<string, number> = Object.fromEntries([
  'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty', 'um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove vinte',
  'uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte', 'un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf vingt',
  'ein zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn zwanzig'].flatMap((l) => l.split(' ').map((w, i) => [w, i + 1] as const)))
const UNIDADE = 'years?|yrs?|yo|anos?|años?|ans?|jahre?n?|jährige[rsn]?|jährig|лет|года?|שנים|שנה|سنة|سنوات|عام'
const IDADE = new RegExp(`(?<![\\p{L}\\p{N}])(\\d{1,3}|${Object.keys(EXTENSO).join('|')})[\\s-]*(?:${UNIDADE})(?![\\p{L}])|(?<![\\p{L}])(?:aged|age|בן|בת|عمره|عمرها)\\s+(\\d{1,3}|${Object.keys(EXTENSO).join('|')})(?![\\p{L}\\p{N}])`, 'iu')
/** A idade do trecho, só com unidade ou por extenso, de 1 a 110. */
export function idadeDoTrecho2512(t: string | null | undefined): number | null {
  const m = IDADE.exec(String(t ?? '')), v = m ? (m[1] ?? m[2]).toLowerCase() : '', n = /^\d+$/.test(v) ? Number(v) : EXTENSO[v] ?? NaN
  return n >= 1 && n <= 110 ? n : null
}

/** O código confere: o trecho tem de estar no pedido, letra por letra, e ser só desta pessoa. Qualquer dúvida = null, com o motivo. */
export function conferirTrechos2512(bruto: unknown, pedido: string, nomes: readonly string[]): TrechoLido2512[] | null {
  const lista = (bruto as { characters?: unknown } | null)?.characters
  if (!Array.isArray(lista)) return null
  const texto = limpa(pedido.slice(0, PEDIDO_MAX)), vistos = new Set<number>(), usados: string[] = []
  const out: TrechoLido2512[] = nomes.map((nome) => ({ nome, trecho: null, inicio: null, recusa: 'sem_trecho', idade: null, idadeRecusada: false }))
  for (const x of lista as Array<{ id?: unknown; quote?: unknown; age?: unknown; look?: unknown; mixed?: unknown }>) {
    if (typeof x?.id !== 'number' || !Number.isInteger(x.id) || x.id < 1 || x.id > nomes.length || vistos.has(x.id)) return null
    vistos.add(x.id)
    const o = out[x.id - 1], outros = nomes.filter((_, i) => i !== (x.id as number) - 1), t = typeof x.quote === 'string' ? limpa(x.quote) : ''
    const proprio = limpa(t.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escapa(o.nome)}(?![\\p{L}\\p{N}])`, 'giu'), ' ')).replace(/^[\s,.:;–—-]+|[\s,.:;–—-]+$/gu, '')
    const inicio = t ? texto.indexOf(t) : -1
    // "Ben's 90-year-old grandpa, thin and bald": o nome com 's (ou em "o avô do Ben") diz que o resto é de outro
    const eDono = new RegExp(`(?<![\\p{L}\\p{N}])${escapa(o.nome)}(?:['’]s?(?![\\p{L}])|s\\s+(?=\\p{Lu}))|(?<![\\p{L}])(?:of|do|da|de|del|von|du)\\s+${escapa(o.nome)}(?![\\p{L}])`, 'iu')
    const deParente = (s: string): boolean => eDono.test(s) || (() => { const i = s ? texto.indexOf(s) : -1; return i > 0 && new RegExp(`${eDono.source}\\s*$`, 'iu').test(texto.slice(Math.max(0, i - 60), i)) })()
    o.recusa = !t ? 'sem_trecho' : x.mixed !== false ? 'misturado' : x.look !== true ? 'nao_e_aparencia' : deParente(t) ? 'e_de_parente' : inicio < 0 ? 'nao_esta_escrito' : letras(t) > TRECHO_MAX ? 'longo' : (proprio.match(/\p{L}/gu) ?? []).length < 3 ? 'so_o_nome'
      : outros.some((n) => temPalavra(t, n)) ? 'nome_de_outro' : OUTRO_SER.test(t) ? 'outro_ser' : usados.some((u) => u.includes(t) || t.includes(u)) ? 'repetido' : null
    if (o.recusa === null) { o.trecho = t; o.inicio = inicio; usados.push(t) }
    // a idade vale sozinha, mas só escrita no pedido com unidade; a do trecho, quando há, não pode discordar dela
    const idade = typeof x.age === 'string' && limpa(x.age) && texto.includes(limpa(x.age)) && !deParente(limpa(x.age)) && o.recusa !== 'e_de_parente' ? idadeDoTrecho2512(x.age) : null, noTrecho = idadeDoTrecho2512(o.trecho)
    o.idade = idade !== null && noTrecho !== null && idade !== noTrecho ? null : idade ?? noTrecho
    o.idadeRecusada = typeof x.age === 'string' && !!limpa(x.age) && o.idade === null
  }
  return out
}
/** Por pessoa, o trecho aceito ou o motivo da recusa. Nunca lança: sem chave, prazo ou formato torto = null. */
export async function lerTrechos2512(pedido: string, nomes: readonly string[], opts: OpcoesSemanticas = {}): Promise<{ lidos: TrechoLido2512[] | null; ms: number; erro: string | null }> {
  const n = nomes.slice(0, NOMES_MAX).map(limpa).filter(Boolean)
  if (!n.length || !limpa(pedido)) return { lidos: null, ms: 0, erro: 'vazio' }
  const r = await perguntaSemantica({ system: SISTEMA_TRECHO_2512, user: `CHARACTERS:\n${n.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n\nREQUEST:\n${limpa(pedido.slice(0, PEDIDO_MAX))}`, nome: 'trechos', schema: ESQUEMA_TRECHO_2512 as unknown as Record<string, unknown>, ler: (o) => conferirTrechos2512(o, pedido, n), maxTokens: 700 }, { model: LEITOR_DO_ELENCO_2512_MODELO, timeoutMs: 6_000, ...opts })
  return r.ok ? { lidos: r.valor, ms: r.ms, erro: null } : { lidos: null, ms: r.ms, erro: r.erro }
}

// ── B. onde a pessoa está no plano ──
export type Onde2512 = 'in_person' | 'in_picture' | 'only_mentioned' | 'not_this_person'
const ONDES: readonly Onde2512[] = ['in_person', 'in_picture', 'only_mentioned', 'not_this_person']
export const SISTEMA_ONDE_2512 = 'You read the description of single shots of a film, exactly as the camera operator gets it. Each question gives a shot and a name written in it. Say where that person is IN THAT SHOT: '
  + '"in_person" = their body, or a part of it, is physically there and the camera sees it; '
  + '"in_picture" = they are seen only inside something: a photo, a painting, a mural, a video, a screen, a locket, a memory or a dream; '
  + '"only_mentioned" = the words use the name but the camera does not see them: their belongings, house, chair, letter, voice, phone number, grave or shadow; someone waits for them, writes to them, calls them, looks for them, thinks of them or misses them; the place is without them; they have not arrived yet or used to be there; or the name is spoken aloud or written on something; '
  + '"not_this_person" = the word is not the person here: a month, a season, light, a flower, a colour, weather, a place, a ship, a feeling, a verb. '
  + 'Judge each shot alone, only from its words. If you are not sure, answer "only_mentioned". Answer every question once.'
export const ESQUEMA_ONDE_2512 = { type: 'object', additionalProperties: false, required: ['answers'], properties: { answers: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['q', 'where'], properties: { q: { type: 'integer' }, where: { type: 'string', enum: ONDES } } } } } } as const
export interface PerguntaOnde2512 { plano: number; nome: string }
/** Só se pergunta por quem está escrito no plano. */
export function perguntasOnde2512(planos: readonly string[], nomes: readonly string[]): PerguntaOnde2512[] {
  return planos.slice(0, PLANOS_MAX).flatMap((p, plano) => nomes.slice(0, NOMES_MAX).filter((n) => limpa(n) && temPalavra(p, limpa(n), 'u')).map((nome) => ({ plano, nome: limpa(nome) })))
}
export function conferirOnde2512(bruto: unknown, total: number): Onde2512[] | null {
  const lista = (bruto as { answers?: unknown } | null)?.answers
  if (!Array.isArray(lista) || lista.length !== total) return null
  const out: Array<Onde2512 | undefined> = Array.from({ length: total }, () => undefined)
  for (const x of lista as Array<{ q?: unknown; where?: unknown }>) {
    if (typeof x?.q !== 'number' || !Number.isInteger(x.q) || x.q < 1 || x.q > total || out[x.q - 1] || !ONDES.includes(x.where as Onde2512)) return null
    out[x.q - 1] = x.where as Onde2512
  }
  return out as Onde2512[]
}
/** Por citação, onde a pessoa está. Nunca lança; falha = null = ninguém ganha aparência nova. */
export async function lerOnde2512(planos: readonly string[], nomes: readonly string[], opts: OpcoesSemanticas = {}): Promise<{ perguntas: PerguntaOnde2512[]; onde: Onde2512[] | null; ms: number; erro: string | null }> {
  const perguntas = perguntasOnde2512(planos, nomes)
  if (!perguntas.length) return { perguntas, onde: null, ms: 0, erro: 'vazio' }
  const user = `SHOTS:\n${planos.slice(0, PLANOS_MAX).map((p, i) => `Shot ${i + 1}: ${limpa(p).slice(0, PLANO_MAX)}`).join('\n')}\n\nQUESTIONS:\n${perguntas.map((x, i) => `${i + 1}. In shot ${x.plano + 1}, where is ${x.nome}?`).join('\n')}`
  const r = await perguntaSemantica({ system: SISTEMA_ONDE_2512, user, nome: 'onde', schema: ESQUEMA_ONDE_2512 as unknown as Record<string, unknown>, ler: (o) => conferirOnde2512(o, perguntas.length), maxTokens: 900 }, { model: LEITOR_DO_ELENCO_2512_MODELO, timeoutMs: 6_000, ...opts })
  return r.ok ? { perguntas, onde: r.valor, ms: r.ms, erro: null } : { perguntas, onde: null, ms: r.ms, erro: r.erro }
}

// ── a sonda da casa ──
/** O gpt-4.1-mini desliga em 14/01/2027: a prova vale nos dois, e só o substituto decide se liga. */
export type QualModelo2512 = 'atual' | 'substituto'
export function opcoesDoModelo2512(qual: QualModelo2512, doFetch: typeof fetch = fetch): OpcoesSemanticas {
  if (qual === 'atual') return {}
  const model = OPENAI_SUBSTITUTES_2512[LEITOR_DO_ELENCO_2512_MODELO]
  return { model, timeoutMs: 12_000, fetchImpl: (async (u: Parameters<typeof fetch>[0], i?: RequestInit) => doFetch(u, { ...i, body: JSON.stringify(corpoDoSubstituto2512(JSON.parse(String(i?.body)), model)) })) as typeof fetch }
}
export type PedidoDaSonda2512 = { qual: QualModelo2512 } & ({ tipo: 'trecho'; pedido: string; nomes: string[] } | { tipo: 'onde'; planos: string[]; nomes: string[] })
export function lerPedidoDaSonda2512(b: unknown): PedidoDaSonda2512 | null {
  const o = b && typeof b === 'object' ? (b as Record<string, unknown>) : null
  const textos = (v: unknown, max: number, cada: number): string[] | null => (Array.isArray(v) && v.length >= 1 && v.length <= max && v.every((x) => typeof x === 'string' && !!x.trim() && x.length <= cada) ? (v as string[]) : null)
  const nomes = textos(o?.nomes, NOMES_MAX, 80)
  const qual = o?.modelo === undefined || o.modelo === 'atual' ? 'atual' : o.modelo === 'substituto' ? 'substituto' : null
  if (!o || !nomes || !qual || new Set(nomes.map((n) => limpa(n).toLowerCase())).size !== nomes.length) return null
  if (o.tipo === 'trecho') return typeof o.pedido === 'string' && !!o.pedido.trim() && o.pedido.length <= PEDIDO_MAX ? { qual, tipo: 'trecho', pedido: o.pedido, nomes } : null
  const planos = o.tipo === 'onde' ? textos(o.planos, PLANOS_MAX, PLANO_MAX) : null
  return planos ? { qual, tipo: 'onde', planos, nomes } : null
}
