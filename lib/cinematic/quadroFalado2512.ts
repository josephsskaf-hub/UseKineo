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
const COMUNS = { ela: ['Nora', 'Claire', 'Ruth', 'Diane'], ele: ['Owen', 'Mark', 'Paul', 'Glenn'] } as const
type Falado = { falantes: string[]; secoes: Array<{ cue: string; falas: Array<{ nome: string; fala: string }> }> }
/** O nome famoso que o ESCRITOR inventou vira um nome comum, na marca, no rótulo e na fala. O que está na ideia da pessoa não muda. */
export function semNomeFamosoInventado2512<T extends Falado>(d: T, ideia: string): T {
  const usados = new Set(d.falantes.map((n) => n.toLowerCase())), trocas: Array<[string, string]> = []
  for (const n of d.falantes) {
    if (!nomeFamoso2512(n) || inteiro(n, 'iu').test(ideia)) continue
    const lista = n.toLowerCase().split(/[\s-]+/).some((w) => ELAS.has(w)) ? COMUNS.ela : COMUNS.ele
    const novo = lista.find((x) => !usados.has(x.toLowerCase()) && !inteiro(x, 'iu').test(ideia))
    if (novo) { usados.add(novo.toLowerCase()); trocas.push([n, novo]) }
  }
  if (!trocas.length) return d
  const t = (s: string) => trocas.reduce((x, [de, para]) => x.replace(inteiro(de), para), s)
  return { ...d, falantes: d.falantes.map(t), secoes: d.secoes.map((s) => ({ ...s, cue: t(s.cue), falas: s.falas.map((f) => ({ ...f, nome: t(f.nome), fala: t(f.fala) })) })) }
}

/** A roupa que a ficha diz, sem o ponto final nem o acessório contado depois da vírgula. null = a ficha não diz. */
export function roupaDaFicha2512(canonica: unknown): string | null {
  const m = /(?<![\p{L}])(?:wears|wearing|(?:is\s+)?dressed\s+in|clad\s+in)\s+([^.;\n]{4,220})/iu.exec(typeof canonica === 'string' ? canonica : '')
  const r = m?.[1].split(/,\s*(?:complemented|accented|paired|along|with|and\s+(?:has|holds|carries))/iu)[0].replace(/[\s,]+$/u, '').trim() ?? ''
  return r.length >= 4 && !/[<>"@]/.test(r) ? r : null
}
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
/** O texto do plano sem o nome famoso. "Alice's hand" vira "the hand of the woman in the first reference image". */
export function trocarNome2512(texto: string, nome: string, por: string): string {
  const possessivo = new RegExp(`(?<![\\p{L}\\p{N}])${esc(nome)}['’]s\\s+([\\p{L}-]+)`, 'gu')
  return maiuscula(texto.replace(possessivo, (_m, coisa: string) => `the ${coisa} of ${por}`).replace(inteiro(nome), por))
}
/** A câmera do último plano "moves through the scene while the light visibly changes": com gente falando, ela perde alguém no caminho. No falado, fica parada. */
export const FINAL_FALADO_2512 = 'Final shot: the camera holds steady on the speakers and the action completes on screen.'
export const semCameraQueAnda2512 = (texto: string): string => texto.split(FRASE_DO_FINAL).join(FINAL_FALADO_2512)
/** Roupa e quadro de quem aparece neste plano, na ordem das referências. */
export function quadroDoPlano2512(quem: ReadonlyArray<{ nome: string; roupa: string | null }>): string {
  const roupas = quem.filter((q) => q.roupa).map((q) => `${maiuscula(q.nome)} wears ${q.roupa}, the same clothes in every shot.`)
  const quadro = quem.length === 2
    ? `${maiuscula(quem[0].nome)} and ${quem[1].nome} stay in frame together from the first instant to the last instant of this shot, each on the same side.`
    : quem.length === 1 ? `${maiuscula(quem[0].nome)} stays in frame from the first instant to the last instant of this shot.` : ''
  return [...roupas, quadro].filter(Boolean).join(' ')
}
