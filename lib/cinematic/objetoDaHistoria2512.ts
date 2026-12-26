// KINEO-OBJETO-DA-HISTORIA-2512 — a ficha do objeto que carrega a história, como a ficha do rosto já faz com a pessoa.
//
// O defeito (filme de teste de 35 s, 25/12/2026): o relojoeiro segura um relógio de bolso, aos 21 s ele vira relógio de pulso, e depois volta. As quatro fotos das cenas mostravam o relógio certo, mas no filme em
// blocos cada bloco recebe só a foto do personagem, e o texto dizia apenas "watch". No vídeo do avião de 1936, pela mesma razão, o motor aberto era o de um carro e a piloto decolou sentada em cima dele.
//
// Como um aderecista faria: UMA leitura do roteiro diz qual é o objeto, como ele é, e (só em veículo, máquina ou instrumento) onde a pessoa fica. O código confere e escreve a MESMA frase na foto de cada cena em
// que ele aparece e no cabeçalho de cada pedido ao gerador de vídeo. O que a leitura não sabe, ou o código não confirma, não entra: null = o filme de sempre, byte a byte.
import { perguntaSemantica, type OpcoesSemanticas } from '@/lib/cinematic/sujeitoObrigatorio'
import { opcoesDoModelo2512 } from '@/lib/cinematic/leitorDoElenco2512'

export const OBJETO_DA_HISTORIA_2512_VERSAO = 'objeto_da_historia_2512_v1'
/** 'off' = nada roda. 'casa' = só pedido da conta da casa com objeto_2512: true, para medir antes de abrir. 'public' = todos os filmes. */
export type ModoObjeto2512 = 'off' | 'casa' | 'public'
export const OBJETO_DA_HISTORIA_2512: ModoObjeto2512 = 'casa'
export const objetoLigado2512 = (casa: boolean, pedido: unknown, modo: ModoObjeto2512 = OBJETO_DA_HISTORIA_2512): boolean => modo === 'public' || (modo === 'casa' && casa && pedido === true)

export interface ObjetoDaHistoria2512 { /** "watch" */ nome: string; /** "an antique gold pocket watch with a white dial" */ visual: string; /** "the pilot sits in the open cockpit" */ uso: string | null; /** a história diz que é um só */ um: boolean }

const HISTORIA_MAX = 4000, PLANOS_MAX = 14, PLANO_MAX = 500
const limpa = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()

export const SISTEMA_OBJETO_2512 = 'You are the props master of a short film. Read the narration and the shots, and decide whether ONE physical object carries the story: the camera sees it in at least two moments, and swapping it for another kind of the same thing would confuse the viewer (a watch, a key, a plane, a letter, a loaf of bread). '
  + 'People, animals, body parts, places, buildings, weather, light, food eaten in passing and crowds of things are not key objects. '
  + '"object": the plain English noun for it, one to three words, as the shots call it ("watch"). null when there is no such object, when several objects matter equally, or when the story turns it into something else on purpose. '
  + '"look": one line for the camera in English, 6 to 16 words, starting with "a", "an" or "one": the exact kind, the material, the colour and one visible mark. Keep every detail the story gives. Where the story is silent, choose the most ordinary version that fits the period and the place. '
  + 'Never describe a state that changes in the story (broken, lit, full). No brand, no writing and no numbers on it. '
  + '"one": true only when the story itself says there is exactly one ("one loaf", "the only key"), otherwise false. '
  + '"use": only for a vehicle, a machine or a musical instrument: at most 20 words saying where the person sits or stands and where the part that matters is ("the pilot sits in the open cockpit between the wings, and the round engine is at the nose behind the propeller"). Otherwise null.'
export const ESQUEMA_OBJETO_2512 = { type: 'object', additionalProperties: false, required: ['object', 'look', 'one', 'use'], properties: { object: { type: ['string', 'null'] }, look: { type: ['string', 'null'] }, one: { type: 'boolean' }, use: { type: ['string', 'null'] } } } as const

export type RecusaDoObjeto2512 = 'sem_objeto' | 'nome' | 'ser_vivo' | 'nao_aparece' | 'visual' | 'estado' | 'escrita' | 'cor_da_historia'
const VIVO = /^(?:monkey|donkey|turkey|man|woman|men|women|boy|girl|child|children|kid|baby|person|people|crowd|family|friend|mother|father|king|queen|soldier|pilot|baker|teacher|driver|animal|dog|puppy|cat|kitten|horse|bird|fish|whale|lion|tiger|bear|wolf|fox|rabbit|mouse|elephant|dragon|robot|snake|spider|bee|cow|sheep|duck|owl|monkey|hand|hands|face|eye|eyes|heart|body|hair)$/
/** Bicho ou gente de brinquedo é objeto: "stuffed rabbit", "wooden horse". */
const DE_BRINQUEDO = /\b(?:toy|stuffed|plush|teddy|wooden|paper|origami|rocking|clay|tin|porcelain|carved)\b/
const LUGAR = /^(?:house|home|room|city|town|village|street|road|forest|sea|ocean|lake|river|mountain|sky|building|tower|church|castle|school|shop|store|island|beach|garden|field|desert|space|world|planet|moon|sun|storm|rain|snow|wind|fire|light|night|day)$/
const ESTADO = /\b(?:broken|cracked|shattered|burning|lit|unlit|glowing|empty|full|half-full|repaired|ruined|sunken|melting|bloody|dead)\b/i
const ESCRITA = /\b(?:logo|brand(?:ed)?|text|inscription|inscribed|engraved|initials?|numbers?|numerals?|label(?:ed|led)?|lettering|written|reads?|says?|sign(?:ed|ature)?|date)\b/i
const CORES = ['red', 'blue', 'green', 'yellow', 'orange', 'purple', 'pink', 'white', 'black', 'brown', 'gold', 'golden', 'silver', 'gray', 'grey', 'bronze', 'copper', 'turquoise', 'beige']
/** A cor na narração em português, espanhol, francês, alemão e italiano. */
const CORES_DE_FORA: ReadonlyArray<readonly [RegExp, string]> = ([['vermelh[oa]s?|roj[oa]s?|rouges?|rot(?:e[nrsm]?)?|ross[oaie]', 'red'], ['azu(?:l|is|les)|bleue?s?|blau(?:e[nrsm]?)?|blu', 'blue'], ['verdes?|verte?s?|grün(?:e[nrsm]?)?|verdi', 'green'], ['amarel[oa]s?|amarill[oa]s?|jaunes?|gelb(?:e[nrsm]?)?|giall[oaie]', 'yellow'], ['pret[oa]s?|negr[oa]s?|noire?s?|schwarz(?:e[nrsm]?)?|ner[oaie]', 'black'], ['branc[oa]s?|blanc[oa]s?|blanch?e?s?|weiß(?:e[nrsm]?)?|bianc(?:[oa]|h[ie])', 'white'], ['dourad[oa]s?|dorad[oa]s?|dorée?s?|golden(?:e[nrsm]?)?|dorat[oaie]', 'gold'], ['pratead[oa]s?|platead[oa]s?|argentée?s?|silbern(?:e[nrsm]?)?|argentat[oaie]', 'silver'], ['marron(?:s|es)?|castanh[oa]s?|braun(?:e[nrsm]?)?|marrone', 'brown']] as const).map(([p, x]) => [new RegExp(`(?<![\\p{L}])(?:${p})(?![\\p{L}])`, 'iu'), x] as const)
const VEICULO = /\b[\w-]*(?:plane|aircraft|helicopter|balloon|airship|glider|rocket|spaceship|car|truck|van|bus|taxi|cab|train|locomotive|tram|bicycle|bike|motorcycle|scooter|tractor|carriage|wagon|cart|sled|sleigh|boat|ship|canoe|kayak|raft|submarine|ferry|sailboat|crane|loom|press|machine|engine|telescope|piano|organ|guitar|violin|cello|harp|drum|accordion|trumpet)s?\b/i
const escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const nucleo = (nome: string) => nome.split(' ').pop() as string
/** O objeto citado no singular: a palavra dele, ou o composto que a própria ficha usa ("biplane" para "plane"; "monkey" não é chave). Plural não: "clocks on the wall" não é o relógio da história.
 *  Nome que também é verbo só conta como nome: "they watch the sun" e "to ring him" não citam o relógio nem o anel. */
const VERBO_ANTES = "to|they|we|you|i|he|she|it|who|people|can|could|will|would|must|let's", VERBO_DEPOIS = 'the|an?|his|her|their|its|it|him|them|this|that|us|me|you'
const cita = (nome: string, visual = '') => {
  const n = nucleo(nome), formas = new Set([n, ...(visual.toLowerCase().match(/[a-z-]+/g) ?? []).filter((w) => w.length > n.length && w.endsWith(n) && !VIVO.test(w))])
  return new RegExp(`(?<![\\p{L}\\p{N}-])(?<!(?<![\\p{L}])(?:${VERBO_ANTES})\\s)(?:${[...formas].map(escapa).join('|')})(?![\\p{L}\\p{N}-])(?!\\s+(?:${VERBO_DEPOIS})(?![\\p{L}]))`, 'iu')
}

/** O código confere a leitura contra o que o filme tem. Qualquer dúvida = null, com o motivo. */
export function conferirObjeto2512(bruto: unknown, f: { historia: string; planos: readonly string[] }): { objeto: ObjetoDaHistoria2512 | null; recusa: RecusaDoObjeto2512 | null } {
  const o = bruto && typeof bruto === 'object' ? (bruto as Record<string, unknown>) : null, nao = (recusa: RecusaDoObjeto2512) => ({ objeto: null, recusa })
  const nome = limpa(o?.object).toLowerCase().replace(/^(?:the|an?|his|her|their)\s+/, ''), visual = limpa(o?.look).replace(/[.\s]+$/, '')
  if (!nome) return nao('sem_objeto')
  if (!/^[a-z][a-z -]{1,29}$/.test(nome) || nome.split(' ').length > 3) return nao('nome')
  if ((VIVO.test(nucleo(nome)) && !(DE_BRINQUEDO.test(nome) && DE_BRINQUEDO.test(visual))) || LUGAR.test(nucleo(nome))) return nao('ser_vivo')
  const cenas = f.planos.map(limpa)
  if (!cenas.some((p) => cita(nome, visual).test(p))) return nao('nao_aparece')
  const n = visual.split(' ').length
  if (!/^(?:an?|one) [a-z][a-z ,'’-]{8,139}$/i.test(visual) || n < 5 || n > 20 || !new RegExp(`(?<![\\p{L}])[\\p{L}-]*${escapa(nucleo(nome))}(?![\\p{L}\\p{N}-])`, 'iu').test(visual)) return nao('visual')
  if (ESTADO.test(visual)) return nao('estado')
  if (ESCRITA.test(visual)) return nao('escrita')
  // a cor que a história dá ao objeto manda: "her silver biplane" não vira avião vermelho
  const texto = `${limpa(f.historia)} ${cenas.join(' ')}`, dita = new RegExp(`(?<![\\p{L}])(${CORES.join('|')})\\s+(?:[\\p{L}-]+\\s+)?[\\p{L}-]*${escapa(nucleo(nome))}(?![\\p{L}\\p{N}-])`, 'iu').exec(texto)?.[1].toLowerCase()
  if (dita && !new RegExp(`(?<![\\p{L}])${dita.replace(/^gold(?:en)?$/, 'gold(?:en)?').replace(/^gr[ae]y$/, 'gr[ae]y')}(?![\\p{L}])`, 'iu').test(visual)) return nao('cor_da_historia')
  // narração em outra língua: a cor que a ficha traz tem de estar nas cenas ou, traduzida, na narração. "A chave vermelha" não vira chave azul.
  const daFicha = CORES.filter((x) => new RegExp(`(?<![\\p{L}])${x}(?![\\p{L}])`, 'iu').test(visual)), dasCenas = CORES.filter((x) => new RegExp(`(?<![\\p{L}])${x}(?![\\p{L}])`, 'iu').test(texto)), traduzidas = CORES_DE_FORA.filter(([re]) => re.test(limpa(f.historia))).map(([, x]) => x)
  if (daFicha.length && traduzidas.length && !daFicha.some((x) => dasCenas.includes(x) || traduzidas.includes(x))) return nao('cor_da_historia')
  const uso = limpa(o?.use).replace(/[.\s]+$/, '')
  const usoServe = !!uso && uso.split(' ').length <= 26 && /^[a-z][a-z ,'’-]{8,199}$/i.test(uso) && (VEICULO.test(nome) || VEICULO.test(visual)) && !ESCRITA.test(uso)
  return { objeto: { nome, visual, uso: usoServe ? uso : null, um: o?.one === true }, recusa: null }
}

/** O modelo que fica depois de 14/01/2027, uma tentativa, 5 s: quem espera é a foto da primeira cena. */
export const opcoesDoObjeto2512 = (): OpcoesSemanticas => ({ ...opcoesDoModelo2512('substituto'), timeoutMs: 5_000, prazoTotalMs: 5_000, tentativasExtras: 0 })

/** Uma leitura por filme. Nunca lança: sem chave, prazo, formato torto ou dúvida = null, e o filme é o de sempre. */
export async function lerObjeto2512(f: { historia: string; planos: readonly string[] }, opts: OpcoesSemanticas = {}): Promise<{ objeto: ObjetoDaHistoria2512 | null; recusa: RecusaDoObjeto2512 | null; ms: number; erro: string | null }> {
  const planos = f.planos.slice(0, PLANOS_MAX).map((p) => limpa(p).slice(0, PLANO_MAX)).filter(Boolean), historia = limpa(f.historia).slice(0, HISTORIA_MAX)
  if (!planos.length || !historia) return { objeto: null, recusa: null, ms: 0, erro: 'vazio' }
  let recusa: RecusaDoObjeto2512 | null = null
  const r = await perguntaSemantica({ system: SISTEMA_OBJETO_2512, user: `NARRATION:\n${historia}\n\nSHOTS:\n${planos.map((p, i) => `${i + 1}. ${p}`).join('\n')}`, nome: 'objeto', schema: ESQUEMA_OBJETO_2512 as unknown as Record<string, unknown>,
    ler: (x) => { if (!x || typeof x !== 'object' || !('object' in x)) return null; const c = conferirObjeto2512(x, { historia, planos }); recusa = c.recusa; return { objeto: c.objeto } }, maxTokens: 220 }, { timeoutMs: 5_000, prazoTotalMs: 5_000, tentativasExtras: 0, ...opts })
  return { objeto: r.ok ? r.valor.objeto : null, recusa, ms: r.ms, erro: r.ok ? null : r.erro }
}

const MARCA = 'KEY OBJECT:'
/** O pedido ao gerador de vídeo: a primeira linha é o cabeçalho, as outras são as cenas. A ficha entra no fim do cabeçalho, e só quando alguma cena deste pedido cita o objeto. */
export function comObjeto2512(pedido: string, o: ObjetoDaHistoria2512 | null | undefined, teto = 20_000): string {
  if (!o || typeof pedido !== 'string' || pedido.includes(MARCA)) return pedido
  const i = pedido.indexOf('\n'), cenas = i < 0 ? '' : pedido.slice(i)
  if (!cita(o.nome, o.visual).test(cenas)) return pedido
  const ficha = ` ${MARCA} wherever the ${o.nome} is seen it is the same one, ${o.visual}. Same kind, shape and colours in every shot.${o.um ? ` Only one ${nucleo(o.nome)} in frame.` : ''}${o.uso ? ` ${o.uso[0].toUpperCase()}${o.uso.slice(1)}.` : ''}`
  return pedido.length + ficha.length > teto ? pedido : pedido.slice(0, i) + ficha + cenas
}
/** O pedido sem a ficha, para as conferências que leem o plano. */
export const semObjeto2512 = (pedido: string): string => { const i = pedido.indexOf('\n'), k = pedido.indexOf(` ${MARCA}`); return k < 0 || (i >= 0 && k > i) ? pedido : pedido.slice(0, k) + (i < 0 ? '' : pedido.slice(i)) }
/** A foto de partida de uma cena: a mesma ficha, em uma frase, só na cena que cita o objeto. */
export function comObjetoNaFoto2512(texto: string, o: ObjetoDaHistoria2512 | null | undefined): string {
  if (!o || typeof texto !== 'string' || !cita(o.nome, o.visual).test(texto) || texto.includes(o.visual)) return texto
  return `${texto.replace(/\s+$/, '')}${/[.!?]\s*$/.test(texto) ? '' : '.'} The ${o.nome} is ${o.visual}.${o.um ? ` Show exactly one ${nucleo(o.nome)}.` : ''}${o.uso ? ` ${o.uso[0].toUpperCase()}${o.uso.slice(1)}.` : ''}`
}

/** O pedido da sonda da casa: { tipo: 'objeto', historia, planos }. */
export function lerPedidoDoObjeto2512(b: unknown): { historia: string; planos: string[] } | null {
  const o = b && typeof b === 'object' ? (b as Record<string, unknown>) : null
  if (!o || o.tipo !== 'objeto' || typeof o.historia !== 'string' || !o.historia.trim() || o.historia.length > HISTORIA_MAX) return null
  return Array.isArray(o.planos) && o.planos.length >= 1 && o.planos.length <= PLANOS_MAX && o.planos.every((p) => typeof p === 'string' && !!p.trim() && p.length <= PLANO_MAX) ? { historia: o.historia, planos: o.planos as string[] } : null
}
