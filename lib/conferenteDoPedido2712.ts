// CONFERENTE-DO-PEDIDO-2712 — o que a pessoa pediu está no texto que vai ao motor? No último passo antes do envio, um leitor barato lê as duas coisas, cena por cena, e copia as palavras. O CÓDIGO confere as
// cópias, decide e escreve. Falta: a frase da pessoa volta para a cena. Contradiz: sai a parte que é nossa. Leitura que falha ou passa do prazo: o envio sai como hoje.
//
// Por que existe: o juiz_plano_v3 (lib/juizDoPlanoV3.ts) lê o texto final, mas depois do envio, compara com o nosso roteiro e só vê contradição. O que some entre a ideia da pessoa e o texto do motor não aparecia
// para ninguém. Aqui o pedido é a ideia inteira; quando a pessoa colou o roteiro, é o roteiro dela. A fala de cada cena diz que momento do pedido aquela cena conta.
//
// Nada é inventado: o que entra na cena são palavras que já existem (as da pessoa, ou as da fala do filme), em inglês, que é a língua do texto do motor. Em outra língua, só fica registrado.
// Módulo puro, fora a chamada ao leitor. A sonda que o mede em filmes já feitos mora em lib/conferenteSonda2712.ts.
import { citacaoNoTexto } from '@/lib/juizDoPlano'
import { ROTEADOR_DA_FAL_2512 } from '@/lib/semCreditoOpenAI2512'
import { LEITORES_2712, type Leitor2712 } from '@/lib/cinematic/olhoDaFal2712'

export const CONFERENTE_2712_VERSAO = 'conferente_do_pedido_2712_v1'
export const CONFERENTE_2712_EVENTO = 'conferente_do_pedido'
export type ModoConferente2712 = 'off' | 'registra' | 'internal' | 'public'
/** 'registra' = na conta da casa ele lê e grava os números, e o texto do motor não muda: na primeira medida acusou filme bom quase tanto quanto ruim. 'internal' = age, só na casa. 'off' = nenhuma leitura. */
export const CONFERENTE_DO_PEDIDO_2712: ModoConferente2712 = 'registra'
/** O texto do motor pode mudar? O ensaio sem gasto mostra as duas versões em qualquer modo. */
export const conferenteAge2712 = (modo: ModoConferente2712 = CONFERENTE_DO_PEDIDO_2712): boolean => modo === 'internal' || modo === 'public'
export const LEITOR_DO_CONFERENTE_2712: Leitor2712 = 'openai/gpt-6-luna'
export const PRAZO_DO_CONFERENTE_2712_MS = 4_000
/** A casa pode desligar num pedido (`conferente_2712: false`); no ensaio "como cliente", que não leva nenhuma chave da casa, só liga pedindo (`true`). */
export const conferenteLigado2712 = (o: { casa: boolean; comoCliente?: boolean; pedido?: unknown }, modo: ModoConferente2712 = CONFERENTE_DO_PEDIDO_2712): boolean =>
  modo === 'public' ? !(o.casa && o.pedido === false) : (modo === 'internal' || modo === 'registra') && o.casa && (o.comoCliente ? o.pedido === true : o.pedido !== false)

export type OQue2712 = 'quem' | 'acao' | 'objeto' | 'lugar' | 'estilo'
const O_QUE: Record<string, OQue2712> = { who: 'quem', action: 'acao', object: 'objeto', place: 'lugar', look: 'estilo' }
/** junta = a fala é do filme inteiro: não se sabe que pedaço dela é desta cena. */
export interface CenaDoPedido2712 { fala: string; prompt: string; junta?: boolean }
export interface PedidoDoFilme2712 { tipo: 'ideia' | 'roteiro'; texto: string; cenas: readonly CenaDoPedido2712[] }
/** plano 0 = o filme inteiro. ingles = as palavras copiadas já são inglês, a língua do texto do motor: só elas podem entrar nele. aqui e noFilme: quanto do que foi pedido já está no texto desta cena, e no da
 * outra cena que mais tem (0 a 1). */
export interface Acusacao2712 { plano: number; oQue: OQue2712; como: 'falta' | 'contradiz'; fonte: 'pedido' | 'fala'; ingles: boolean; pedido: string; texto: string; aqui: number; noFilme: number }

const PEDIDO_MAX = 4_000, CENA_MAX = 1_800, FALA_MAX = 700, CENAS_MAX = 24
export const SISTEMA_2712 = 'You compare what a customer asked for with the final text of their short AI film. A video model will draw each SHOT from its TEXT alone. '
  + 'You receive the REQUEST and, for each shot, its NARRATION (which moment of the story the shot tells) and its TEXT. '
  + 'For each shot, find the moment that its NARRATION tells and list what the REQUEST says a viewer must SEE at that moment: "who" (a person, animal or creature), "action" (what they do, with its result), "object" (a key thing that is used, held or shown), "place", "look" (the visual style of the film). At most 4 per shot, fewer when the REQUEST says less. When the REQUEST gives no detail for that moment, use what the NARRATION names that can be seen. '
  + 'Do not list feelings, thoughts, comparisons, sound, music, voice, captions, written text, duration, format or camera. '
  + 'For each one write, in this order: "shot"; "what"; "asked": the exact words, copied from the REQUEST (or from the NARRATION), 2 to 15 words; "english": the same in plain English, 2 to 10 words (when "asked" is already English, repeat it unchanged); "text": the words of the TEXT of that shot that come closest to it, copied exactly, up to 12 words, or ""; "status": "shown" when the TEXT of that shot says it in any words, "contradicted" when the TEXT says something that cannot be true together with it, "missing" when the TEXT does not say it. '
  + 'Other words for the same thing are "shown". A detail that matters little to the story is not worth listing. When you are not sure, answer "shown". '
  + 'Last, for the whole film, with "shot": 0, list the main character and the main event of the REQUEST; they are "missing" only when no shot shows them. '
  + 'Return JSON only: {"items":[{"shot":1,"what":"action","asked":"gives his last loaf to a boy","english":"gives his last loaf to a boy","text":"hands the bread to a child","status":"shown"}]}'

const limpa = (s: unknown): string => String(s ?? '').replace(/\s+/g, ' ').trim()
export function perguntaDoConferente2712(e: PedidoDoFilme2712): string {
  return `REQUEST${e.tipo === 'roteiro' ? ' (the customer wrote the whole script)' : ''}:\n${limpa(e.texto).slice(0, PEDIDO_MAX)}\n\n` + e.cenas.slice(0, CENAS_MAX).map((c, i) => `SHOT ${i + 1}\nNARRATION${c.junta ? ' (of the whole film; find the part that fits this shot)' : ''}: ${limpa(c.fala).slice(0, FALA_MAX) || '(none)'}\nTEXT: ${limpa(c.prompt).slice(0, CENA_MAX)}`).join('\n\n')
}
/** Quatro coisas por cena, com folga. */
export const tokensDoConferente2712 = (cenas: number): number => Math.min(6_000, 500 + 320 * Math.max(1, Math.min(cenas, CENAS_MAX)))

// ═══ As contas do código ═══
const VAZIAS = new Set('the and with her his him she they their its into onto near over under that this these those for our your out off then than while when where who what which are was were has have had been being but can will would should about there here some any all one just very like make made create show shows showing video videos film films short scene scenes shot shots story image character characters named called from'.split(' '))
/** "gives", "giving" e "give" são a mesma palavra; "loaves" e "loaf" também. */
const tronco = (w: string): string => { if (/^(?:loa|wol|kni|shel|thie|el|hal|cal|scar|wi)ves$/u.test(w)) return w.replace(/ves$/u, 'f'); const t = (w.length > 4 ? w.replace(/(?:ing|ed|es|s)$/u, '') : w.replace(/s$/u, '')).replace(/([b-df-hj-np-tv-z])\1$/u, '$1'); return t.length > 3 ? t.replace(/e$/u, '') : t }
const conteudo = (t: string): string[] => [...new Set((t.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []).filter((w) => !VAZIAS.has(w)).map(tronco))]
const parteNo = (pedido: readonly string[], texto: string): number => { const t = new Set(conteudo(texto)); return pedido.length ? pedido.filter((w) => t.has(w)).length / pedido.length : 0 }
/** Quanto das palavras prova que a coisa já está no texto. De quem e do objeto, metade: "a cold boy" está em "a boy in a thin sweater". */
const JA_ESTA: Record<OQue2712, number> = { quem: 0.5, objeto: 0.5, acao: 0.6, lugar: 0.6, estilo: 0.5 }

export interface Conferencia2712 { itens: number; /** a língua em que a pessoa escreveu, pelas cópias do leitor */ ingles: boolean; acusacoes: Acusacao2712[]; descartadas: number }
/** A resposta do leitor, conferida palavra por palavra. null = não é uma resposta. */
export function conferirPedido2712(bruto: unknown, e: PedidoDoFilme2712): Conferencia2712 | null {
  const l = bruto && typeof bruto === 'object' ? (bruto as { items?: unknown }).items : null
  if (!Array.isArray(l)) return null
  const acusacoes: Acusacao2712[] = []
  let descartadas = 0, emIngles = 0
  for (const x of l as Array<Record<string, unknown> | null>) {
    const n = Number(x?.shot), cena = Number.isInteger(n) ? e.cenas[n - 1] : undefined, oQue = O_QUE[String(x?.what)], pedido = limpa(x?.asked), texto = limpa(x?.text), status = x?.status
    const palavras = conteudo(pedido), dito = limpa(x?.english), ingles = palavras.length > 0 && parteNo(palavras, dito) >= 0.6
    if (ingles) emIngles++
    if (status === 'shown') continue
    const fonte = citacaoNoTexto(pedido, e.texto) ? 'pedido' as const : cena && citacaoNoTexto(pedido, cena.fala) ? 'fala' as const : null
    const ditas = conteudo(dito), nivel = (t: string): number => Math.max(parteNo(palavras, t), parteNo(ditas, t)) // o pedido em outra língua só casa com o texto do motor pela versão em inglês
    const aqui = cena ? nivel(cena.prompt) : 0, noFilme = Math.max(0, ...e.cenas.filter((_, i) => i !== n - 1).map((c) => nivel(c.prompt)))
    const vale = (n === 0 || !!cena) && !!oQue && fonte !== null && palavras.length >= (oQue === 'acao' || oQue === 'lugar' ? 2 : 1) && pedido.split(' ').length <= 25
      && (n === 0 ? status === 'missing' && (oQue === 'quem' || oQue === 'acao') : status === 'missing' || status === 'contradicted')
      // "falta" do que o texto da cena diz, ou do que outra cena mostra, não é falta. O estilo tem de estar em cada cena
      && (status === 'missing' ? aqui < JA_ESTA[oQue] && (oQue === 'estilo' || noFilme < JA_ESTA[oQue]) : texto.length >= 3 && citacaoNoTexto(texto, cena!.prompt) && nivel(texto) < 1)
    if (!vale) { descartadas++; continue }
    if (acusacoes.some((a) => a.plano === n && a.oQue === oQue)) continue
    const como = status === 'missing' ? 'falta' as const : 'contradiz' as const
    acusacoes.push({ plano: n, oQue, como, fonte: fonte!, ingles, pedido, texto: como === 'falta' ? '' : texto, aqui, noFilme })
  }
  return { itens: l.length, ingles: emIngles * 2 >= l.length && l.length > 0, acusacoes, descartadas }
}

// ═══ A frase da pessoa: só recorte, nenhuma palavra nova ═══
const ROTULO = /^[\s*#>•–—-]*(?:[[(]?\d+:\d+\s*[-–—]\s*\d+:\d+[\])]?\s*[:.–—-]?\s*|[[(]?\d+(?:\.\d+)?\s*s?\s*[-–—]\s*\d+(?:\.\d+)?\s*(?:s|secs?|seconds?)\b[\])]?\s*[:.–—-]?\s*|(?:(?:final|last|first|next|opening|closing) )?(?:scene|shot|part|clip|beat|frame|panel|act|step|hook|intro|payoff|outro|ending|opening|micro reward|visuals?|action|video|idea|story|plot|prompt|concept|description)\s*(?:\d+|[ivx]+|one|two|three|four|five)?\s*(?:\([^)]*\))?\s*(?:[:.)]|\s[–—-]\s)\s*|\d+\s*[.):]\s+|\[\s*pexels\s*[:–-]\s*|[[\]]\s*)/iu
/** "Make a 15-second video of …": a ordem é para nós, o resto é a cena. */
const ORDEM = /^(?:please[,\s]+)?(?:(?:can|could) you (?:please )?|i(?:'d| would)? (?:want|need|like)(?: you)?(?: to)? |let'?s )?(?:make|create|generate|produce|do|give me|write|film|animate|show)(?: me)? (?:(?:an?|the|some|one) )?(?:[\p{L}\p{N}'’:-]+,? ){0,8}?(?:videos?|films?|movies?|shorts?|clips?|reels?|animations?|cartoons?|stor(?:y|ies)|scenes?|ads?|commercials?|episodes?|trailers?)\b(?: (?:of|about|on|where|in which|that (?:shows?|tells?)(?: the story of)?|showing|featuring|starring|with|for))?[:,\s]+/iu
const ORDEM_CURTA = /^(?:please[,\s]+)?(?:i(?:'d| would)? (?:want|need|like)(?: to see)?|make|create|generate|show|draw|animate|film) (?=(?:an?|the|two|three|four|some|my|his|her|their)\s)/iu
/** O que fala do vídeo, e não da cena. */
const PRODUCAO = /\b(?:captions?|subtitles?|music|soundtrack|sound effects?|sfx|voice-?overs?|voices?|narrat\p{L}*|hashtags?|aspect ratio|vertical|horizontal|9:16|16:9|1080p|4k|hd|fps|seconds?|secs?|minutes?|tiktok|youtube|instagram|viral|cta|watermark|styled?|realistic|photoreal\p{L}*|cinematic|animated|animation|cartoon|3d|2d|anime|camera|close-?ups?|zoom\p{L}*|slow motion|pov)\b/iu
/** Fala, letreiro, negação e endereço não voltam: viram texto na tela, ou aparecem só por terem sido citados. */
const NAO_VOLTA = /["“”«»<>@{}]|https?:|\b(?:no|not|without|never|nobody|nothing|saying|says|said|asks|asked|told|tells|text|words?|letters|lettering|written|sign(?:s|age)?|logo\w*)\b|n['’]t\b/iu
/** O que o planejador abranda de propósito não volta pela porta dos fundos: o motor recusa o filme inteiro. */
const PESADO = /\b(?:blood\w*|gore|corpses?|dead bod(?:y|ies)|murder\w*|kill\w*|assassin\w*|shoot\w*|shot (?:dead|him|her|them)|stab\w*|suicid\w*|tortur\w*|abus\w*|weapons?|guns?|rifles?|pistols?|nude|nudity|naked|sex\w*|porn\w*|rap(?:e|ed|ist)|cocaine|heroin|drugs?|kiss\w*|underwear|bikinis?)\b/iu
const PALAVRAS = (t: string): number => (t.match(/[\p{L}\p{N}'’-]+/gu) ?? []).length
const semRotulo = (t: string): string => { let s = t.trim(); for (let i = 0; i < 4; i++) { const m = ROTULO.exec(s); if (!m || !m[0]) break; s = s.slice(m[0].length).trim() } return s.replace(/^[\s*_#>•]+|[\s*_]+$/gu, '').replace(ORDEM, '').replace(ORDEM_CURTA, '').replace(/\]\s*$/u, '').trim() }
const boaParaACena = (t: string): boolean => !NAO_VOLTA.test(t) && !PRODUCAO.test(t) && !PESADO.test(t)
const comoFrase = (t: string): string => { const s = t.replace(/^[\s,;:–—-]+|[\s,;:.!?…–—-]+$/gu, '').replace(/^(?:(?:and|but|then|so|when|while|suddenly|finally|there is|there are|there's)[,\s]+)+(?=\S)/iu, '').trim(); return s ? s.charAt(0).toUpperCase() + s.slice(1) : '' }
const frasesDoTexto = (texto: string): string[] => String(texto ?? '').split(/\n+|(?<=[^.\d][.!?…])\s+|(?<=\])\s+|\s+(?=\[)/u).map(semRotulo).filter(Boolean)
/** "then rides the wave", "holding a lamp": a parte que começa em minúscula sem artigo, dono ou número não diz quem é. */
const SEM_SUJEITO = /^(?:(?:and|then|but|while)\s+)*(?!(?:an?|the|his|her|its|their|my|our|he|she|it|they|we|one|two|three|four|five|some|many|several|another|every|each|both)\b)\p{Ll}/u
/** A frase do texto que contém o que foi pedido, sem o rótulo, a ordem e o que fala do vídeo. null = não há frase que se possa devolver. */
export function fraseDoTexto2712(pedido: string, texto: string): string | null {
  const alvo = conteudo(pedido)
  if (!alvo.length) return null
  const frases = frasesDoTexto(texto)
  const melhor = frases.map((f) => ({ f, n: parteNo(alvo, f) })).filter((x) => x.n >= 0.85).sort((a, b) => b.n - a.n || a.f.length - b.f.length)[0]?.f
  if (!melhor) return null
  // as partes entre vírgulas: a que traz o pedido e as vizinhas, até a que fala do vídeo ou não pode voltar. Frase comprida é mais do que cabe numa cena: só a parte do pedido, e a da frente se faltar o sujeito
  const partes = melhor.split(/(?<=[,;])\s+|\s+[–—-]\s+/u), dentro = partes.map((p) => parteNo(alvo, p) > 0)
  let i = dentro.indexOf(true), j = dentro.lastIndexOf(true)
  if (i < 0 || !partes.slice(i, j + 1).every(boaParaACena)) return null
  const junto = (a: number, b: number): string => partes.slice(a, b + 1).join(' ')
  let a = i, b = j
  while (a > 0 && boaParaACena(partes[a - 1])) a--
  while (b < partes.length - 1 && boaParaACena(partes[b + 1])) b++
  if (PALAVRAS(junto(a, b)) <= 24) { i = a; j = b } else if (i > 0 && boaParaACena(partes[i - 1]) && SEM_SUJEITO.test(partes[i]) && PALAVRAS(junto(i - 1, j)) <= 30) i--
  const s = comoFrase(junto(i, j))
  return PALAVRAS(s) >= 3 && PALAVRAS(s) <= 45 && parteNo(alvo, s) >= 0.85 && boaParaACena(s) ? s : null
}
/** Quem, o quê ou onde: as próprias palavras do pedido, curtas. */
function coisaDoTexto2712(pedido: string): string | null { const s = comoFrase(semRotulo(pedido)), n = PALAVRAS(s); return n >= 1 && n <= 15 && conteudo(s).length > 0 && boaParaACena(s) ? s.replace(/^(?:An?|The|His|Her|Their|My|In|On|At|Inside|Under|Near|Two|Three|Four|Some)(?=\s)/u, (x) => x.toLowerCase()) : null }

// ═══ Em que cena ela entra ═══
// O leitor pode acertar a falta e errar a cena: "Scene 1: a fox opens the box. Scene 2: an owl lights a candle.", com a coruja apontada na cena 1. Quando o texto da pessoa numera as cenas, é o número que manda.
const INICIO = String.raw`(?:^|\n|(?<=[.!?…\])"”])[ \t])[*#>•–— \t-]*` // uma classe só: "-----" de um texto colado não pode virar busca sem fim
const ROTULOS_DE_CENA: ReadonlyArray<{ re: RegExp; em_ordem: (m: RegExpMatchArray[]) => boolean }> = [
  { re: new RegExp(INICIO + String.raw`(?:scene|shot|part|clip|frame|panel|beat|cena|escena|szene|scène)\s*#?\s*(\d{1,2})\b[ \t]*(?:[(\[][^)\]\n]{0,40}[)\]])?[ \t]*[:.)–—-]`, 'giu'), em_ordem: (m) => m.every((x, i) => Number(x[1]) === i + 1) },
  { re: new RegExp(INICIO + String.raw`[(\[]?(\d{1,3}(?:[:.]\d{1,2})?)\s*s?\s*[–—-]\s*(?:\d{1,3}(?:[:.]\d{1,2})?)\s*(?:s|secs?|seconds?)?[)\]]?[ \t]*[:–—-]?(?=[ \t]+\S)`, 'giu'), em_ordem: (m) => m.every((x, i) => /[s:)\]]/iu.test(x[0].trim()) && (i ? segundos(x[1]) > segundos(m[i - 1][1]) : segundos(x[1]) === 0)) },
  { re: new RegExp(INICIO + String.raw`(\d{1,2})[.)][ \t]+(?=\S)`, 'giu'), em_ordem: (m) => m.every((x, i) => Number(x[1]) === i + 1) },
  { re: /(?:^|\n)[ \t]*(hook|micro reward(?: \d)?|payoff)[ \t]*:/giu, em_ordem: (m) => /hook/iu.test(m[0][1]) && /payoff/iu.test(m[m.length - 1][1]) && m.slice(1, -1).every((x) => /micro/iu.test(x[1])) },
]
const segundos = (t: string): number => { const [a, b] = t.split(':'); return b === undefined ? Number(a) : Number(a) * 60 + Number(b) }
/** As cenas que a pessoa numerou, na ordem. null = o texto não numera as cenas, ou numera de um jeito que não fecha. */
export function cenasNumeradas2712(texto: string): string[] | null {
  for (const { re, em_ordem } of ROTULOS_DE_CENA) {
    const m = [...String(texto ?? '').matchAll(re)]
    if (m.length >= 2 && em_ordem(m)) return m.map((x, i) => texto.slice((x.index ?? 0) + x[0].length, m[i + 1]?.index ?? texto.length))
  }
  return null
}
const igualado = (t: string): string => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
/** A cena do filme que recebe o que a pessoa pediu; null = há dúvida, e nada muda.
 *  Texto com cenas numeradas: a do número, se cada número cai numa cena só (pela fala da parte; ou, na ideia, quando há tantas cenas quanto números). O que o leitor apontou não conta.
 *  Texto corrido: a cena cuja fala diz as mesmas palavras, quando é uma só. Senão, a que o leitor apontou, se a fala dela tem alguma palavra da frase e a de outra não disser que é dela (na ação, duas palavras a
 *  mais; em quem, no objeto e no lugar, metade das palavras lá e nenhuma aqui). Com frase parecida no pedido ("a fox opens the red box", "an owl opens the blue box"), a fala da cena tem de ganhar de todas. E quem
 *  escreve uma frase por cena conta na ordem. */
export function cenaCerta2712(a: Pick<Acusacao2712, 'plano' | 'oQue' | 'fonte' | 'pedido'>, frase: string, e: PedidoDoFilme2712): number | null {
  if (a.fonte === 'fala') return a.plano // as palavras já foram achadas na fala desta cena
  const partes = cenasNumeradas2712(e.texto), falas = e.cenas.map((c) => igualado(c.fala))
  if (partes) {
    const dela = partes.flatMap((p, i) => (citacaoNoTexto(a.pedido, p) ? [i] : []))
    if (dela.length > 1) return null
    if (dela.length === 1) {
      const fala = igualado(partes[dela[0]].replace(/\[[^\]]*\]/gu, ' ')), nas = fala.length >= 8 ? falas.flatMap((f, i) => (f && (f.includes(fala) || (f.length >= 8 && fala.includes(f))) ? [i + 1] : [])) : []
      return nas.length === 1 ? nas[0] : nas.length === 0 && partes.length === e.cenas.length ? dela[0] + 1 : null
    } // está fora das cenas numeradas (a lista de personagens, o começo): vale a regra do texto corrido
  }
  // a fala de UMA cena diz as mesmas palavras (o roteiro colado sem número é isto): é dela, aponte o leitor onde apontar
  const ditas = e.cenas.flatMap((c, i) => (citacaoNoTexto(a.pedido, c.fala) ? [i + 1] : []))
  if (ditas.length === 1) return ditas[0]
  const alvo = conteudo(a.pedido), todas = frasesDoTexto(e.texto), outras = todas.filter((f) => parteNo(alvo, f) < 0.85)
  if (a.oQue === 'acao') { // tantas frases quanto cenas, ou mais: a pessoa contou na ordem, e a ação apontada longe do lugar dela é dúvida
    const contam = todas.filter((f) => PALAVRAS(f) >= 3 && boaParaACena(f)), s = contam.findIndex((f) => parteNo(alvo, f) >= 0.85), cenas = e.cenas.length
    if (s >= 0 && contam.length >= cenas && (contam.length === cenas ? s + 1 !== a.plano : Math.abs(((s + 0.5) / contam.length) * cenas + 0.5 - a.plano) > 1)) return null
  }
  const parecida = outras.some((f) => parteNo(alvo, f) >= 0.4), dela = conteudo(frase)
  const provas = falas.map((f) => { const t = new Set(conteudo(f)); return dela.filter((w) => t.has(w)).length }), minha = provas[a.plano - 1] ?? 0, maior = Math.max(0, ...provas.filter((_, i) => i !== a.plano - 1))
  return (parecida ? minha > maior : a.oQue === 'acao' ? (minha > 0 || !outras.length) && maior < minha + 2 : minha > 0 || maior * 2 < dela.length) ? a.plano : null
}

// ═══ O que muda na cena ═══
/** poe = o que entra na frente da ação; tira = a frase, ou a cláusula, nossa e inteira, que sai. Palavra solta não se troca: remendar por dentro estraga a frase ("covered" virou "coveblue"). */
export interface Edicao2712 { plano: number; oQue: OQue2712; como: 'falta' | 'contradiz'; poe: string; tira: string | null }
const LINHA = /^(\s*\d+(?:\.\d+)?-\d+(?:\.\d+)?\s*s\s*(?:\([^)]*\))?:?\s*)([\s\S]*)$/u
const FIM_DO_MIOLO = /(?:photorealistic,\s*ultra-detailed,\s*)?\bno (?:readable text|legible words)\b|Mouth closed, no speaking|Same characters where present/iu
const CLAUSULA = /\b(?:Identity|Visible(?:, seen from behind)?|Place|Setting|Period setting|People|Cast|Lighting[^:.]{0,30}):(?:\b(?:Mrs|Mr|Ms|Dr|St|Jr|Sr|Prof)\.|[^.\n])*\.?/gu
const DE_CAMERA = /^(?:Photoreal|3D animated|2D animated|Anime|Illustrated|Black and white noir) film\.?$|^(?:Clear well-lit shot|Medium shot|Wide (?:establishing )?shot|Wide aerial overview|(?:Extreme )?close-?up|Low-angle shot|High-angle shot|Tracking shot|Rear three-quarter view|Ground-level shot|Top-down|Final shot, in continuous motion)[^.]*\.?$/iu
/** A cena vazia de propósito, ou a pessoa que a história diz que sumiu (a ordem fica no fim da linha): ninguém volta para ela. */
const SEM_GENTE = /\bno (?:people|person|human figures?|one|characters?)\b|\bnobody\b|\bempty of people\b/iu, SUMIU = 'Keep the missing subject out of frame'
const FIM_DE_FRASE = /(?<!\b(?:Mrs|Mr|Ms|Dr|St|Jr|Sr|Prof|vs|\p{Lu}))[.!?](?=\s|$)/gu
type Trecho = { de: number; ate: number; texto: string }
const frasesCom = (t: string): Trecho[] => { const fins = [...t.matchAll(FIM_DE_FRASE)].map((m) => (m.index ?? 0) + 1); return [...fins, t.length].map((f, i) => { const a = i ? fins[i - 1] : 0, cru = t.slice(a, f), v = cru.length - cru.trimStart().length; return { de: a + v, ate: f, texto: cru.trim() } }).filter((x) => x.texto) }
function abrir(linha: string): { ini: string; miolo: string; fim: string } | null {
  const m = LINHA.exec(linha)
  if (!m) return null
  const i = m[2].search(FIM_DO_MIOLO), corte = i < 0 ? m[2].length : i
  return { ini: m[1], miolo: m[2].slice(0, corte), fim: m[2].slice(corte) }
}
/** As frases do miolo que contam o que acontece: fora as nossas cláusulas, a câmera e o estilo. */
const daAcao = (miolo: string): Trecho[] => { const nossas = [...miolo.matchAll(CLAUSULA)].map((m) => [m.index ?? 0, (m.index ?? 0) + m[0].length]); return frasesCom(miolo).filter((f) => !DE_CAMERA.test(f.texto) && !nossas.some(([a, b]) => f.de >= a && f.de < b)) }
const RE = (t: string): string => t.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&').replace(/\s+/gu, '\\s+')
/** Onde o trecho está, com palavras inteiras, e em um lugar só. null = não está, ou está em dois lugares e não se sabe de qual o leitor falava. */
function trechoInteiro(texto: string, trecho: string): number | null { const m = trecho ? [...texto.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])${RE(trecho)}(?![\\p{L}\\p{N}])`, 'giu'))] : []; return m.length === 1 ? m[0].index ?? null : null }
const ROTULO_DE = { quem: 'Also in this shot', objeto: 'Key object in this shot', lugar: 'Place' } as const
const ORDEM_DE: readonly OQue2712[] = ['acao', 'quem', 'objeto', 'lugar']

/** O que fazer com cada acusação, na cena certa (cenaCerta2712): no máximo uma ação e uma coisa por cena, e a mesma frase uma vez só no filme. Sem frase pronta, ou estilo (a foto de abertura já saiu nele), nada muda: só fica registrado. */
export function edicoesDoConferente2712(acusacoes: readonly Acusacao2712[], e: PedidoDoFilme2712): Edicao2712[] {
  const saida: Edicao2712[] = [], usadas = new Set<string>()
  const aqui = acusacoes.flatMap((a) => { // a frase e a cena de cada uma, antes da ordem: quem chega primeiro não pode mudar o resultado
    const apontada = e.cenas[a.plano - 1]
    if (a.oQue === 'estilo' || !apontada || !a.ingles) return []
    const frase = a.oQue === 'acao' ? fraseDoTexto2712(a.pedido, a.fonte === 'pedido' ? e.texto : apontada.fala) : coisaDoTexto2712(a.pedido), plano = frase ? cenaCerta2712(a, frase, e) : null
    return frase && plano && e.cenas[plano - 1] && (a.como === 'falta' || plano === a.plano) ? [{ a, frase, plano }] : [] // o que contradiz é o texto da cena apontada: em outra, há conflito
  })
  for (const { a, frase, plano } of aqui.sort((x, y) => x.plano - y.plano || ORDEM_DE.indexOf(x.a.oQue) - ORDEM_DE.indexOf(y.a.oQue) || Number(y.plano === y.a.plano) - Number(x.plano === x.a.plano) || (x.frase < y.frase ? -1 : 1))) {
    const oQue = a.oQue as 'quem' | 'acao' | 'objeto' | 'lugar', cena = e.cenas[plano - 1]
    if (saida.some((x) => x.plano === plano && (x.oQue === 'acao') === (oQue === 'acao')) || usadas.has(frase.toLowerCase())) continue
    const miolo = abrir(`0-1 s: ${cena.prompt}`)?.miolo ?? ''
    const vazia = SEM_GENTE.test(miolo) || cena.prompt.includes(SUMIU)
    if ((oQue === 'acao' || oQue === 'quem') && vazia) continue
    const nada = { plano, oQue, como: a.como, tira: null }, poe = oQue === 'acao' ? `${frase}.` : `${ROTULO_DE[oQue]}: ${frase}.`
    let ed: Edicao2712 | null = null, usada = frase
    if (a.como === 'falta') ed = { ...nada, poe }
    else {
      const dito = a.texto.replace(/[.,;:\s]+$/u, ''), onde = trechoInteiro(miolo, dito), cabe = (de: number, ate: number): boolean => onde !== null && onde >= de && onde + dito.length <= ate // o trecho apontado tem de caber numa frase só
      const clausula = [...miolo.matchAll(CLAUSULA)].find((m) => cabe(m.index ?? 0, (m.index ?? 0) + m[0].length))?.[0], daFicha = !!clausula && /^(?:Identity|Visible|People|Cast)/u.test(clausula)
      const acao = clausula ? undefined : daAcao(miolo).find((f) => cabe(f.de, f.ate)), dela = !!acao && parteNo(conteudo(dito), e.texto) >= 0.6 // o que contradiz são palavras da própria pessoa, de outro momento da história: fica
      // na ação, entra a frase dela inteira no lugar da nossa inteira; o objeto trocado só tira a nossa se as duas contam a mesma coisa ("hands a silver necklace to a girl", "hands a brass watch to a girl")
      const inteira = oQue === 'acao' ? frase : fraseDoTexto2712(a.pedido, a.fonte === 'pedido' ? e.texto : cena.fala), comuns = acao && inteira ? conteudo(inteira).filter((w) => conteudo(acao.texto).includes(w)).length : 0
      if (clausula) ed = oQue === 'acao' ? { ...nada, poe } : (oQue === 'quem' && daFicha) || (oQue === 'lugar' && !daFicha) ? { ...nada, tira: clausula, poe } : null
      else if (acao && !dela && !vazia && inteira && !usadas.has(inteira.toLowerCase()) && (oQue !== 'objeto' || comuns >= 2)) { ed = { ...nada, tira: acao.texto, poe: `${inteira}.` }; usada = inteira }
    }
    // só conta como usada a frase que entrou de verdade
    if (!ed || mudar(`0-1 s: ${cena.prompt}`, [...saida.filter((x) => x.plano === plano), ed], (t) => t) === mudar(`0-1 s: ${cena.prompt}`, saida.filter((x) => x.plano === plano), (t) => t)) continue
    usadas.add(usada.toLowerCase()); saida.push(ed)
  }
  return saida
}

/** A folha do personagem não vale na cena em que ele é outra pessoa (criança, mais velho). */
const GUARDA_O_ROSTO = /\s*Keep the (?:face and outfit|exact look|look|design)[^.\n]*?(?:reference images?|<IMAGE_REF_\d+>)\.?/giu
function mudar(linha: string, eds: readonly Edicao2712[], limpar: (t: string) => string): string {
  const a = abrir(linha)
  if (!a) return linha
  let { miolo, fim } = a, mudou = false
  for (const ed of eds) {
    if (ed.tira) { const i = trechoInteiro(miolo, ed.tira); if (i === null) continue; miolo = miolo.slice(0, i) + miolo.slice(i + ed.tira.length).replace(/^\s+/u, ''); if (/^(?:Identity|Visible)/u.test(ed.tira)) fim = fim.replace(GUARDA_O_ROSTO, '') }
    const primeira = daAcao(miolo)[0]?.de ?? miolo.length; miolo = `${miolo.slice(0, primeira).replace(/\s*$/u, ' ')}${limpar(ed.poe)} ${miolo.slice(primeira)}`; mudou = true
  }
  return mudou ? `${a.ini}${miolo.trim().replace(/[ \t]{2,}/gu, ' ')} ${fim.trimStart()}`.trimEnd() : linha
}
const TETO_DO_MOTOR = 20_000
/** O texto do motor com as mudanças, linha por linha. `primeiro` = o número da primeira cena deste texto no filme (os blocos). Nada a mudar, ou texto que não se reconhece = o mesmo texto. */
export function comConferente2712(prompt: string, edicoes: readonly Edicao2712[], o: { primeiro?: number; limpar?: (t: string) => string } = {}): string {
  if (!edicoes.length || typeof prompt !== 'string') return prompt
  try {
    let n = (o.primeiro ?? 1) - 1
    const novo = prompt.split('\n').map((l) => { if (!LINHA.test(l)) return l; n++; const eds = edicoes.filter((x) => x.plano === n); return eds.length ? mudar(l, eds, o.limpar ?? ((t) => t)) : l }).join('\n')
    return novo.length <= TETO_DO_MOTOR ? novo : prompt
  } catch { return prompt }
}
/** Quais cenas ficaram diferentes, contadas do começo do filme. */
export const linhasMudadas2712 = (antes: string, depois: string, primeiro = 1): number[] => { const l = (t: string) => t.split('\n').filter((x) => LINHA.test(x)), a = l(antes), d = l(depois); return a.flatMap((x, i) => (x === d[i] ? [] : [primeiro + i])) }

/** A fala do narrador, copiada no fim da linha para o motor saber o momento ("never shown as text"): não é o que a cena mostra, e o leitor a tomaria por isso. */
const DO_NARRADOR = /\s*Story beat \([^)]*\):\s*"[\s\S]*?"(?=\s|$)/gu
/** O texto que foi ao motor, plano por plano: o do Gemini numa lista de linhas "0-4 s (shot 1, hard cut): …", ou o do Kling em `multi_prompt`. */
export function cenasDoEnvio2712(entradas: unknown): string[] {
  return (Array.isArray(entradas) ? entradas : []).flatMap((x) => {
    const e = x && typeof x === 'object' ? x as { prompt?: unknown; multi_prompt?: unknown } : {}
    if (Array.isArray(e.multi_prompt)) return e.multi_prompt.map((m) => limpa((m as { prompt?: unknown } | null)?.prompt)).filter(Boolean)
    if (typeof e.prompt !== 'string') return []
    const linhas = e.prompt.split('\n').map((l) => LINHA.exec(l)?.[2]?.replace(DO_NARRADOR, '')).filter((l): l is string => !!l)
    return linhas.length ? linhas : [limpa(e.prompt)]
  }).filter(Boolean)
}

// ═══ O leitor ═══
/** incerto = o pedido saiu e ninguém disse quanto custou (prazo, rede, erro sem conta): quem soma gasto conta o máximo. */
export interface Leitura2712 { bruto: unknown; usd: number; incerto: boolean; ms: number; erro: string | null }
/** O mais que uma leitura pode custar: tudo o que cabe na pergunta, a uma letra e meia por token (o pior caso é o de quem não escreve em inglês), e a resposta no teto. */
export const custoMaximo2712 = (leitor: Leitor2712, cenas: number): number => { const n = Math.min(Math.max(1, cenas), CENAS_MAX); return (SISTEMA_2712.length / 3 + (PEDIDO_MAX + n * (FALA_MAX + CENA_MAX + 60)) / 1.5) * LEITORES_2712[leitor].entrada + tokensDoConferente2712(n) * LEITORES_2712[leitor].saida }
const numero = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null)
export interface RedeDoConferente2712 { fetchImpl?: typeof fetch; chave?: string; timeoutMs?: number; agora?: () => number; pensa?: 'none' | 'minimal' | 'low' | null }
/** Uma pergunta só de texto pelo roteador da fal, o mesmo do leitor de imagem. Um POST, sem repetir. Nunca lança. */
export async function lerPelaFal2712(leitor: Leitor2712, texto: string, maxTokens: number, deps: RedeDoConferente2712 = {}): Promise<Leitura2712> {
  const agora = deps.agora ?? Date.now, t0 = agora(), chave = deps.chave ?? process.env.FAL_KEY, preco = LEITORES_2712[leitor], pensa = deps.pensa === undefined ? preco.pensa : deps.pensa
  if (!chave) return { bruto: null, usd: 0, incerto: false, ms: 0, erro: 'sem_chave' }
  const ctrl = new AbortController(), relogio = setTimeout(() => ctrl.abort(), deps.timeoutMs ?? PRAZO_DO_CONFERENTE_2712_MS)
  try {
    const r = await (deps.fetchImpl ?? fetch)(ROTEADOR_DA_FAL_2512, { method: 'POST', signal: ctrl.signal, cache: 'no-store', headers: { 'content-type': 'application/json', authorization: `Key ${chave}` }, body: JSON.stringify({
      model: leitor, temperature: 0, max_tokens: maxTokens, response_format: { type: 'json_object' }, ...(pensa ? { reasoning: { effort: pensa } } : {}),
      messages: [{ role: 'system', content: SISTEMA_2712 }, { role: 'user', content: texto }],
    }) })
    const c = await r.json().catch(() => null) as { error?: unknown; choices?: Array<{ finish_reason?: unknown; message?: { content?: unknown } }>; usage?: { cost?: unknown; prompt_tokens?: unknown; completion_tokens?: unknown } } | null
    const contado = numero(c?.usage?.cost), entrada = numero(c?.usage?.prompt_tokens), saida = numero(c?.usage?.completion_tokens), usd = contado ?? (entrada ?? 0) * preco.entrada + (saida ?? 0) * preco.saida, incerto = contado === null && (entrada === null || saida === null), dito = c?.choices?.[0]?.message?.content, ms = agora() - t0
    if (!r.ok || c?.error || typeof dito !== 'string') return { bruto: null, usd, incerto, ms, erro: r.ok ? 'sem_resposta' : `http_${r.status}` }
    try { return { bruto: JSON.parse(dito.replace(/^\s*```(?:json)?\s*|\s*```\s*$/gu, '')), usd, incerto, ms, erro: null } } catch { return { bruto: null, usd, incerto, ms, erro: c?.choices?.[0]?.finish_reason === 'length' ? 'cortada' : 'nao_e_json' } }
  } catch { return { bruto: null, usd: 0, incerto: true, ms: agora() - t0, erro: ctrl.signal.aborted ? 'prazo' : 'rede' } } finally { clearTimeout(relogio) }
}

export interface Relato2712 { versao: string; leitor: Leitor2712; pedido: 'ideia' | 'roteiro'; ingles: boolean; planos: number; itens: number; descartadas: number; acusacoes: Array<{ plano: number; o_que: OQue2712; como: 'falta' | 'contradiz'; fonte: 'pedido' | 'fala'; ingles: boolean; aqui: number; no_filme: number; /** a cena que recebe a frase; null = só fica registrada */ entra_no: number | null; pronta: boolean }>; ms: number; usd: number; custo_incerto: boolean; erro: string | null }
const cem = (n: number): number => Math.round(n * 100) / 100
/** A leitura inteira de um filme: o que muda, e o relato, que só tem números. Nunca lança. */
export async function lerPedidoDoFilme2712(e: PedidoDoFilme2712, o: RedeDoConferente2712 & { leitor?: Leitor2712 } = {}): Promise<{ edicoes: Edicao2712[]; relato: Relato2712 }> {
  const leitor = o.leitor ?? LEITOR_DO_CONFERENTE_2712, relato: Relato2712 = { versao: CONFERENTE_2712_VERSAO, leitor, pedido: e.tipo, ingles: false, planos: e.cenas.length, itens: 0, descartadas: 0, acusacoes: [], ms: 0, usd: 0, custo_incerto: false, erro: null }
  try {
    if (!limpa(e.texto) || !e.cenas.length) return { edicoes: [], relato: { ...relato, erro: 'sem_texto' } }
    const r = await lerPelaFal2712(leitor, perguntaDoConferente2712(e), tokensDoConferente2712(e.cenas.length), o), c = r.bruto === null ? null : conferirPedido2712(r.bruto, e)
    if (!c) return { edicoes: [], relato: { ...relato, ms: r.ms, usd: r.usd, custo_incerto: r.incerto, erro: r.erro ?? 'fora_do_formato' } }
    // "pronta" se mede sozinha: esta acusação teria o que pôr na cena, mesmo que outra tenha entrado no lugar
    return { edicoes: edicoesDoConferente2712(c.acusacoes, e), relato: { ...relato, ingles: c.ingles, itens: c.itens, descartadas: c.descartadas, ms: r.ms, usd: r.usd, custo_incerto: r.incerto, acusacoes: c.acusacoes.map((a) => { const entra_no = edicoesDoConferente2712([a], e)[0]?.plano ?? null; return { plano: a.plano, o_que: a.oQue, como: a.como, fonte: a.fonte, ingles: a.ingles, aqui: cem(a.aqui), no_filme: cem(a.noFilme), entra_no, pronta: entra_no !== null } }) } }
  } catch { return { edicoes: [], relato: { ...relato, erro: 'inesperado' } } }
}
