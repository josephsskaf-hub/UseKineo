// KINEO-QUADRO-FALADO-2512 [dono 25/12, filme 2b5a6029: "a roupa muda e ela some"] — o que o pedido FALADO passa a dizer ao motor em cada plano:
//   1. quem está em quadro, do primeiro ao último instante. Conversa de dois = os dois no plano inteiro;
//   2. a roupa da ficha, em todo plano em que a pessoa aparece (antes só ia o cabelo e os olhos);
//   3. o nome colado a personagem famoso (Alice, Dorothy, Elsa…) não vai solto: a pessoa é a da imagem de referência. A fala dita continua com o nome.
// E o nosso escritor não inventa mais um nome desses. Nome que a PESSOA escreveu fica na fala e na legenda. Puro: sem rede, sem banco.
import { FRASE_DO_FINAL } from '@/lib/kling4PlanoFinal'

const DELAS = 'alice dorothy ariel elsa anna belle bella jasmine aurora cinderella rapunzel tiana merida moana mulan pocahontas wendy tinkerbell hermione barbie minnie daisy matilda coraline annie heidi pippi madeline dora goldilocks leia katniss wednesday zelda peach fiona marge lisa jessie esmeralda maleficent ursula cruella vanellope mirabel juliet lilo nala dory luna'
const DELES = 'peter harry ron ken mario luigi yoshi simba mufasa woody buzz stitch olaf kristoff nemo marlin shrek gru homer bart mickey donald goofy pluto winnie tigger bambi dumbo pinocchio aladdin jafar hercules tarzan sherlock dracula romeo sonic link frodo bilbo gandalf luke anakin yoda gaston sebastian garfield snoopy popeye tintin elmo kermit rudolph scrooge grinch thor hulk loki batman superman goku naruto'
const ELAS = new Set(DELAS.split(' ')), ELES = new Set(DELES.split(' '))
export const nomeFamoso2512 = (nome: string | null | undefined): boolean => String(nome ?? '').toLowerCase().split(/[\s-]+/).some((w) => ELAS.has(w) || ELES.has(w))

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const inteiro = (nome: string, flags = 'gu') => new RegExp(`(?<![\\p{L}\\p{N}])${esc(nome)}(?![\\p{L}\\p{N}])`, flags)
/** Nome que em minúscula é palavra de todo dia ("a peach", "a link"): só conta com maiúscula. Os outros contam de qualquer jeito ("alice", "ALICE"). */
const PALAVRA_COMUM = new Set('belle bella aurora daisy dory peach link ken ron luna wednesday woody buzz stitch goofy pluto sonic grinch thor bow barbie annie heidi jasmine ariel'.split(' '))
/** Este nome em qualquer caixa; o que também é palavra comum, só com maiúscula ou todo em maiúsculas. */
function escritas(nome: string): string {
  const n = esc(nome)
  if (!PALAVRA_COMUM.has(nome.toLowerCase())) return [...n].map((c) => (/\p{L}/u.test(c) && c.toLowerCase() !== c.toUpperCase() ? `[${c.toLowerCase()}${c.toUpperCase()}]` : c)).join('')
  return `(?:${esc(nome.charAt(0).toUpperCase() + nome.slice(1).toLowerCase())}|${esc(nome.toUpperCase())})`
}
/** O nome inteiro e a parte famosa dele, do maior para o menor: "Alice Green", "Alice". O sobrenome comum sozinho fica ("Green grass"). */
function partesDoNome(nome: string): string[] {
  const ps = nome.split(/[\s-]+/).filter((p) => p.length >= 3 && !/^(?:the|and|von|van|del|der)$/iu.test(p))
  const parte = (p: string) => (nomeFamoso2512(p) ? escritas(p) : `(?:${esc(p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())}|${esc(p.toUpperCase())}|${esc(p)})`)
  return ps.length > 1 ? [nome.split(/[\s-]+/).map((p) => (p.length >= 3 ? parte(p) : esc(p))).join('[\\s-]+'), ...ps.filter((p) => nomeFamoso2512(p)).map(parte)] : [parte(nome)]
}
const doNome = (nome: string, sufixo = '') => new RegExp(`(?<![\\p{L}\\p{N}])(?:${partesDoNome(nome).join('|')})${sufixo}(?![\\p{L}\\p{N}])`, 'gu')
const COMUNS = { ela: ['Nora', 'Claire', 'Ruth', 'Diane'], ele: ['Owen', 'Mark', 'Paul', 'Glenn'] } as const
type Falado = { falantes: string[]; secoes: Array<{ cue: string; falas: Array<{ nome: string; fala: string }> }> }
/** O nome famoso que o ESCRITOR inventou vira um nome comum, na marca, no rótulo e na fala. O que está na ideia da pessoa não muda. */
export function semNomeFamosoInventado2512<T extends Falado>(d: T, ideia: string): T {
  const usados = new Set(d.falantes.map((n) => n.toLowerCase())), trocas: Array<[string, string]> = []
  for (const n of d.falantes) {
    if (!nomeFamoso2512(n) || n.split(/[\s-]+/).some((p) => nomeFamoso2512(p) && inteiro(p, 'iu').test(ideia))) continue // a pessoa escreveu
    const lista = n.toLowerCase().split(/[\s-]+/).some((w) => ELAS.has(w)) ? COMUNS.ela : COMUNS.ele
    const novo = lista.find((x) => !usados.has(x.toLowerCase()) && !inteiro(x, 'iu').test(ideia))
    if (novo) { usados.add(novo.toLowerCase()); trocas.push([n, novo]) }
  }
  if (!trocas.length) return d
  const t = (s: string) => trocas.reduce((x, [de, para]) => x.replace(doNome(de), para), s)
  return { ...d, falantes: d.falantes.map(t), secoes: d.secoes.map((s) => ({ ...s, cue: t(s.cue), falas: s.falas.map((f) => ({ ...f, nome: t(f.nome), fala: t(f.fala) })) })) }
}

/** Peças de roupa e acessórios: é por elas que a roupa se acha numa ficha que não diz "wears" ("with a gray beard and a navy coat", "in a blue coat and boots"). */
const PECA = '(?:coat|overcoat|raincoat|jacket|blazer|shirt|t-shirt|tee|blouse|(?:crop|tank|halter|knit|silk|sleeveless)\\s+top|sweater|jumper|hoodie|cardigan|vest|waistcoat|tunic|kurta|jersey|dress|gown|skirt|saree|sari|robe|kimono|poncho|cape|cloak|shawl|suit|tuxedo|uniform|overalls|dungarees|jumpsuit|apron|scrubs|armou?r|trousers|pants|jeans|shorts|leggings|tights|dhoti|boots?|shoes?|sneakers?|sandals?|slippers?|socks?|gloves?|mittens?|scarf|tie|bowtie|bow|collar|bandana|belt|sash|hat|cap|beanie|helmet|hood|crown|tiara|headband|turban|hijab|veil|headscarf|glasses|sunglasses|spectacles|goggles|eyepatch|monocle|mask|necklace|locket|pendant|earrings?|bracelet|wristwatch|watch|ring|ribbon|backpack|satchel|badge|costume|outfit|pajamas?|pyjamas?|flight\\s+suit)'
const DIZ_PECA = new RegExp('(?<![\\p{L}])' + PECA + '(?:s|es)?(?![\\p{L}-])', 'iu')
const VERBO_DE_VESTIR = /(?<![\p{L}])(?:wears|wear|wearing|(?:is\s+|are\s+)?dressed\s+in|clad\s+in|dressed\s+for\s+the\s+role\s*:)\s+/iu
const limpaPonta = (s: string) => s.replace(/^[\s,:-]*(?:and\s+)?/iu, '').replace(/[\s,]+(?:and)?$/iu, '').trim()
/** O que o plano repete da ficha: a roupa ("wears a navy coat") ou, em quem não tem roupa, o corpo que a ficha descreve ("has dented blue metal"). null = a ficha não diz nada visível. */
export function roupaDaFicha2512(canonica: unknown, tipo?: unknown): string | null {
  // só o que é DELE: sem a nossa frase de estilo, sem "exactly as the author wrote" e sem o que é filmagem
  const partes = (typeof canonica === 'string' ? canonica : '').split(/[;\n]|\.\s/u).filter((p) => !/^\s*(?:drawn in the film|an? real )/iu.test(p)).map((p) => p.replace(/,?\s*exactly as the author wrote:?/giu, '').replace(/["“”<>@]/gu, ''))
  for (const p of partes) {
    const m = VERBO_DE_VESTIR.exec(p)
    if (!m) continue
    const r = limpaPonta(p.slice(m.index + m[0].length).split(/,\s*(?:complemented|accented|paired|along|with|exuding|giving|(?:he|she|it|they)|and\s+(?:has|holds|carries))(?![\p{L}])/iu)[0]).slice(0, 220)
    if (r.length >= 4 && !/^(?:no|nothing)(?![\p{L}])/iu.test(r)) return 'wears ' + r
  }
  const itens: string[] = [] // sem o verbo: a descrição vira pedaços ("her 30s", "red hair", "a navy coat") e só fica o pedaço que traz uma peça
  for (const p of partes) {
    const depois = /appearance anchors?\s*:/iu.test(p) ? p.replace(/^.*?appearance anchors?\s*:/iu, '') : /\s(?:with|in)\s([^]*)$/iu.exec(p)?.[1] ?? ''
    const coresJuntas = depois.replace(/(?<![\p{L}])(\p{L}+)\s+and\s+(?=\p{L}+\s+\p{L})/giu, (t, a: string) => (CORES.has(a.toLowerCase()) ? a + ' & ' : t))
    for (const x of coresJuntas.split(/,\s*|\s+(?:and|with|in)\s+/iu)) {
      const corte = /\s\p{L}+ly\s/u.exec(x), y = limpaPonta(corte && DIZ_PECA.test(x.slice(0, corte.index)) ? x.slice(0, corte.index) : x) // "pajama set groggily swipes…": a ação sai; "a brightly colored jacket" fica
      if (DIZ_PECA.test(y) && !/(?<![\p{L}])(?:no|without|has)\s/iu.test(y) && !/(?<![\p{L}])(?:hair|knot|bun|buns|braids?|ponytail|pigtails|curls|bangs|beard|mou?stache|eyes|fur|feathers|plumage|mane|tail)$/iu.test(y) && !(tipo === 'animal' && /(?<![\p{L}])(?:coat|crown|hood|ring)$/iu.test(y))) itens.push(y.replace(/ & /g, ' and '))
    }
  }
  if (itens.length) return 'wears ' + [...new Set(itens)].slice(0, 5).join(' and ').slice(0, 220)
  const corpo = limpaPonta(/(?<![\p{L}])with\s+([^,.;\n]{4,160})$/iu.exec((partes[0] ?? '').trim())?.[1] ?? '') // sem vírgula por dentro: é assim que o nosso escritor faz a ficha de bicho e de objeto
  return tipo !== 'humano' && corpo.length >= 4 && !/anatomy/iu.test(corpo) ? 'has ' + corpo : null
}
const CORES = new Set('black white red blue green yellow orange purple pink brown gray grey gold golden silver navy cream beige teal'.split(' '))
export type FichaNoQuadro2512 = { nome?: unknown; genero?: unknown; tipo?: unknown; canonica?: unknown } | null
const ORDEM = ['first', 'second'] as const
/** Como o motor chama a pessoa de nome famoso: pela imagem dela. */
export function semONome2512(k: 0 | 1, f: FichaNoQuadro2512): string {
  const c = String(f?.canonica ?? '').split(/[.;]/)[0]
  const quem = f?.tipo === 'animal' ? 'animal' : f?.tipo === 'criatura' ? 'character' : f?.genero === 'woman' || /(?<![\p{L}])(?:woman|female|lady)(?![\p{L}])/iu.test(c) ? 'woman' : f?.genero === 'man' || /(?<![\p{L}])(?:man|male|gentleman)(?![\p{L}])/iu.test(c) ? 'man' : 'person'
  return `the ${quem} in the ${ORDEM[k]} reference image`
}
const maiuscula = (s: string) => s.replace(/(^|[.!?:]\s+)(\p{Ll})/gu, (_m, a: string, b: string) => a + b.toUpperCase())
/** No cabeçalho: "the first reference image shows a woman", e a frase da voz começa com maiúscula. */
export const cabecaSemNome2512 = (cabeca: string): string => cabeca.replace(/image shows the (\p{L}+) in the (?:first|second) reference image/gu, (_m, s: string) => `image shows ${s === 'animal' ? 'an' : 'a'} ${s}`).replace(/(VOICES: |\. )the(?= \p{L}+ in the (?:first|second) reference image speaks)/gu, '$1The')
/** O texto do plano sem o nome famoso, em qualquer caixa e em qualquer parte dele. "Alice's blue coat" vira "the first reference woman's blue coat": inglês certo, com tudo o que vem depois. */
export function trocarNome2512(texto: string, nome: string, por: string): string {
  const [, quem, ordem] = /^the (\p{L}+) in the (first|second) reference image$/u.exec(por) ?? [, 'person', 'first']
  return maiuscula(texto.replace(doNome(nome, "['’][sS]"), `the ${ordem} reference ${quem}'s`).replace(doNome(nome), por))
}
/** A câmera do último plano "moves through the scene while the light visibly changes": com gente falando, ela perde alguém no caminho. No falado, fica parada. */
export const FINAL_FALADO_2512 = 'Final shot: the camera holds steady on the speakers and the action completes on screen.'
export const semCameraQueAnda2512 = (texto: string): string => texto.split(FRASE_DO_FINAL).join(FINAL_FALADO_2512)
/** Roupa e quadro de quem aparece neste plano, na ordem das referências. */
export function quadroDoPlano2512(quem: ReadonlyArray<{ nome: string; roupa: string | null }>): string {
  const roupas = quem.filter((q) => q.roupa).map((q) => `${maiuscula(q.nome)} ${q.roupa}, the same ${/^wears/.test(q.roupa ?? '') ? 'clothes' : 'look'} in every shot.`)
  const quadro = quem.length === 2
    ? `${maiuscula(quem[0].nome)} and ${quem[1].nome} stay in frame together from the first instant to the last instant of this shot, each on the same side.`
    : quem.length === 1 ? `${maiuscula(quem[0].nome)} stays in frame from the first instant to the last instant of this shot.` : ''
  return [...roupas, quadro].filter(Boolean).join(' ')
}
