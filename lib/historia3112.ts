import { falasRotuladas2512 } from './escritorDoFilme2512'
import { ideiaEmLista2512 } from './roteiroTresPartes2512'
import { contarLetras3112 } from './roteiroPorLetras3112'
import { LANGUAGE_NAMES, narrationWordCount, detectNarrationLanguage, type NarrationLanguage } from './textLanguage'
import { lerLingua2612 } from './linguaDoTexto2612'
import { dominantScript, previaNarrationLanguage } from './scenePreviewLanguage'
import { detectPastedScript } from './pastedScript'
import { narracaoPronta2812 } from './narracaoPronta2812'
import { temMenor, seguroComMenor } from './safety/resgate3112'
import { figuraNoDialogo2511, travaDeUmPersonagem2412, menorNaIdeiaDoCliente2412, menorNoDialogo2511 } from './cinematic/escritorDeDialogo2511'
import { idadeDeOutraEscrita2512 } from './cinematic/idadePresa2512'
import { decideSexualContentRefusal } from './contentPolicy/sexualContent'
import { looksLikeModelRefusal } from './modelRefusal'

export const HISTORIA_3112: 'off' | 'internal' | 'public' = 'internal'

const sistema = `You write the narration of a 15-second film told in three shots, one spoken line over each shot.
Fill the fields in this order.
kind: "story" when the idea can be told as something that happens to a character. "other" when it asks for facts, tips, a how-to, news, an advertisement, a prayer, a speech or advice: then leave every other field empty.
why: the secret of the story in one plain sentence: the small, warm, funny or strange reason behind what we see. Something a person could really do. Never a general feeling.
object: the one thing the story turns on.
l1, l2, l3: 12 to 16 words each, 40 to 45 words together. Write them in the language named in LANGUAGE, as a native speaker would say it out loud. Write every other field in English.
l1: the character does something that does not add up.
l2: it gets stranger, or somebody gets it wrong. Do not explain.
l3: the secret walks in: one action or one arrival that answers l1. Nothing after it.
Tell it like a person telling a friend: present tense, short words, a little humor or tenderness, no poetry. Keep the role the idea gives ("the baker"); no invented names.
Most secrets are about people. Do not bring in an animal unless the idea has one.
Filmable: one place, one or two objects, simple actions. Nothing that must be read on screen: no letters, notes, names, labels, signs or dates, unless the idea has them. No children, sons or daughters unless the idea has them. Things behave as in real life unless the idea is fantasy.
Never name the meaning. Do not use: symbol, honor, legacy, memory, tradition, eternal, hope, reminder, history, past, silence, echo, forgotten, timeless, love. No question marks.
s1, s2, s3: what the camera sees in each shot, 10 to 16 words each: who (same looks every time), doing what, where, light.

Examples of the level we want (never reuse their plots):
IDEA: A woman sets two plates every night
why: Her upstairs neighbor is too proud to say he has nothing to eat.
l1: She lives alone, but every single night she cooks for two and sets two plates.
l2: Then she burns the rice on purpose and complains about it loudly through the ceiling.
l3: The old man upstairs comes down, grumbling, sits in his usual chair and finishes all of it.
IDEA: A tailor makes a coat nobody ordered
why: It is for the man who sleeps in his doorway and would never accept a gift.
l1: The tailor cuts his very best wool for a winter coat that nobody has ordered.
l2: He sews one button on crooked, steps back, and sadly tells everyone the coat is ruined.
l3: That night he throws it out by the door, and the man who sleeps there puts it on.
IDEA: A pilot who never lands
why: He waits for the storm to leave the village below so he can drop the bread.
l1: The pilot circles the same dark valley for the third hour with his engine coughing.
l2: He has not eaten all day, though the seat behind him is full of warm bread.
l3: The clouds open, he drops down low, and the whole village runs out with baskets.
Answer only JSON.`

const schema = {"type":"object","additionalProperties":false,"required":["kind","why","object","l1","l2","l3","s1","s2","s3"],"properties":{"kind":{"type":"string","enum":["story","other"]},"why":{"type":"string"},"object":{"type":"string"},"l1":{"type":"string"},"l2":{"type":"string"},"l3":{"type":"string"},"s1":{"type":"string"},"s2":{"type":"string"},"s3":{"type":"string"}}}

const rotulo = /^([ \t]*(?:HOOK|MICRO REWARD ?[123]|ESCALATION|RHYTHM|PAYOFF)[ \t]*(?:\([^\r\n)]*\))?[ \t]*:[ \t]*)\[(?![ \t]*Pexels[ \t]*:)([^\[\]\r\n]+)\]/gim

export function marcarCenas3112(script: string) {
  return script.replace(rotulo, (original, inicio, cena) => cena.trim() ? inicio + '[Pexels: ' + cena.trim() + ']' : original)
}

const literal = /\b(?:my (?:own )?words|my (?:script|text)|read this|say exactly|exact (?:words|text)|exactly as written|word[ -]for[ -]word|verbatim|do not (?:change|rewrite)|minhas (?:próprias )?palavras|meu texto|palavras exatas|palavra por palavra|sem alterar|mis palabras|palabra por palabra)\b/i
const aspas = /["“«„「『‘][^"”»“」』’]+["”»“」』’]|(?<![\p{L}\p{N}])'.+?'(?![\p{L}\p{N}])/u
const marcas = /\[\s*(?:pexels|hook|micro reward|payoff)\b|(?:^|\s)(?:HOOK|MICRO REWARD ?\d*|ESCALATION|RHYTHM|PAYOFF)\s*(?:\(|:|$)/im
const noticia = /\b(?:news|headlines?|breaking news|current events|not[ií]cias?|manchetes?|actualidad|atualidades|nouvelles du jour|nachrichten)\b/i

export function entraHistoria3112(body: Record<string, unknown>, ideia: string, segundos: number, casa: boolean, colado: boolean, modo: typeof HISTORIA_3112 = HISTORIA_3112) {
  if (modo !== 'public' && !(modo === 'internal' && casa && body.historia_3112 === true)) return false
  if (segundos !== 15 || body.voice_mode === 'characters' || colado || body.forceAuthoring ||
      body.series_text_parent || body.returning || body.revisao_3012 === 'colado' ||
      String(body.script_mode).toLowerCase() === 'verbatim' || body.news || body.news_topic || body.source === 'news') return false
  if (!ideia || Array.from(ideia).length > 160 || narrationWordCount(ideia) > 30) return false
  return !marcas.test(ideia) && !falasRotuladas2512(ideia) && !/^\s*(?:[\p{Lu}][\p{L}'’-]*|narrator|narrador|voiceover)\s*[:：]\s*\S/mu.test(ideia) && !ideiaEmLista2512(ideia) &&
    !/^\s*(?:[-*•]|\d+[.)])\s+/m.test(ideia) && !aspas.test(ideia) && !noticia.test(ideia) &&
    !literal.test(ideia.replace(/\s+/g, ' ')) && !narracaoPronta2812(ideia) && !detectPastedScript(ideia, true).pasted
}

type Faixa = { min: number; max: number }
type Pedido = {
  ideia: string
  lingua: NarrationLanguage
  faixa: Faixa
  prazoMs: number
  chamar: (corpo: Record<string, unknown>, ms: number, signal: AbortSignal) => Promise<string | null>
  conferir?: (script: string, ms: number, menor: boolean, signal: AbortSignal) => Promise<string | null>
  signal?: AbortSignal
}
const inicioDoRelato = () => ({ ok: false, motivo: 'atual_primeiro', ms: 0, tentativas: 0, palavras: 0, letras: 0, proibidas: 0 })
type Relato = ReturnType<typeof inicioDoRelato>

function idioma(texto: string, lingua: NarrationLanguage) {
  if (dominantScript(texto)) return previaNarrationLanguage(lingua, texto)
  const lida = lerLingua2612(texto)
  return lida.lingua ?? (lida.ingles ? 'en' : detectNarrationLanguage(texto).language)
}

function ler(raw: string | null) {
  try {
    const dados = JSON.parse(raw ?? '') as Record<keyof typeof schema.properties, string>
    const campos = Object.keys(schema.properties) as (keyof typeof dados)[]
    if (!dados || Object.keys(dados).length !== campos.length || campos.some(k => typeof dados[k] !== 'string')) return null
    if (dados.kind === 'other') return dados
    if (dados.kind !== 'story' || campos.some(k => !dados[k].trim())) return null
    return dados
  } catch { return null }
}

// No diálogo, só escrever em outro alfabeto já impede o personagem de falar.
// Na narração, ler também as idades e os termos de menor na escrita original.
const menorNarrado = (texto: string) => temMenor(texto, t =>
  menorNaIdeiaDoCliente2412(t.replace(/(?=\p{L})(?!\p{Script=Latin})./gu, ' ')) ||
  idadeDeOutraEscrita2512(t) || menorNoDialogo2511('', t))

const tetoLetras = 250 // voz de 15 s medida em 31/12, contando espaços e pontuação
export async function escreverHistoria3112(p: Pedido, relato: Relato = inicioDoRelato()) {
  const inicio = Date.now(), resta = () => p.prazoMs - (Date.now() - inicio)
  const controle = new AbortController()
  const fim = (motivo: string, script: string | null = null) => ({
    script, historia: { ...relato, ok: !!script, motivo, ms: Date.now() - inicio },
  })
  let timer: ReturnType<typeof setTimeout> | undefined
  const parar = () => controle.abort()
  const executar = async () => {
    const { ideia, lingua, faixa } = p
    const mensagens = [{ role: 'system', content: sistema }, { role: 'user', content: 'LANGUAGE: ' + LANGUAGE_NAMES[lingua] + '\nIDEA: ' + ideia }]
    for (let i = 0; i < 2; i++) {
      const ms = resta()
      if (ms <= 0 || controle.signal.aborted) return fim('prazo')
      relato.tentativas++
      const raw = await p.chamar({
        model: 'gpt-6-luna', reasoning_effort: 'none', max_completion_tokens: 900,
        response_format: { type: 'json_schema', json_schema: { name: 'historia_3112', strict: true, schema } },
        messages: [...mensagens],
      }, ms, controle.signal)
      if (resta() <= 0 || controle.signal.aborted) return fim('prazo')
      const d = ler(raw)
      if (!d) return fim('json')
      if (d.kind === 'other') return fim('other')
      const linhas = [d.l1, d.l2, d.l3].map(t => t.trim()), cenas = [d.s1, d.s2, d.s3].map(t => t.trim())
      if ([...linhas, ...cenas].some(t => /[\r\n\[\]]/.test(t))) return fim('formato')
      const fala = linhas.join(' ')
      relato.palavras = narrationWordCount(fala, lingua)
      relato.letras = contarLetras3112(fala)
      relato.proibidas = (fala.match(/\b(?:symbol|honor|legacy|memory|tradition|eternal|hope|reminder|history|past|silence|echo|forgotten|timeless|love)\b/gi) ?? []).length
      const script = ['HOOK', 'MICRO REWARD 1', 'PAYOFF'].map((r, j) => r + ': [Pexels: ' + cenas[j] + '] ' + linhas[j]).join('\n')
      if ([...linhas, ...cenas, script].some(looksLikeModelRefusal)) return fim('recusa')
      if (decideSexualContentRefusal(script).refuse) return fim('sexual')
      if (figuraNoDialogo2511('', script) || travaDeUmPersonagem2412(script)) return fim('figura')
      const menor = menorNarrado(ideia)
      if ((!menor && menorNarrado(script)) || (menor && (!seguroComMenor(script, lingua) || !seguroComMenor(ideia, lingua)))) return fim('menor')
      if (idioma(fala, lingua) !== lingua || linhas.some(t => {
        const l = idioma(t, lingua)
        return l && l !== lingua
      })) return fim('lingua')
      const compacto = ['zh', 'yue', 'ja', 'th'].includes(lingua)
      const tamanhos = linhas.map(t => compacto ? contarLetras3112(t) : narrationWordCount(t, lingua))
      if (relato.palavras < faixa.min || relato.palavras > faixa.max || relato.letras > tetoLetras) {
        if (i || resta() < 1500) return fim('tamanho')
        mensagens.push({ role: 'assistant', content: raw! }, { role: 'user', content:
          'You wrote ' + relato.palavras + ' words (' + relato.letras + ' characters). Rewrite with ' +
          faixa.min + ' to ' + faixa.max + ' words total, at most 250 characters including spaces.' })
        continue
      }
      if (tamanhos.some(n => n < 8 || n > 19)) return fim('linha')
      if (controle.signal.aborted || resta() <= 0) return fim('prazo')
      const motivo = await p.conferir?.(script, resta(), menor, controle.signal)
      if (controle.signal.aborted || resta() <= 0) return fim('prazo')
      return motivo ? fim(motivo) : fim('ok', script)
    }
    return fim('tamanho')
  }
  try {
    if (p.signal?.aborted || resta() <= 0) return fim('prazo')
    p.signal?.addEventListener('abort', parar, { once: true })
    const limite = new Promise<ReturnType<typeof fim>>(resolve => {
      controle.signal.addEventListener('abort', () => resolve(fim('prazo')), { once: true })
      timer = setTimeout(parar, resta())
    })
    return await Promise.race([executar(), limite])
  } catch { return fim('erro') }
  finally {
    clearTimeout(timer)
    p.signal?.removeEventListener('abort', parar)
  }
}

// Só uma história já conferida pode interromper a escrita normal. Uma reprovação
// não decide a corrida.
// Se a normal chega primeiro, a história ainda tem este tempo para fechar.
export async function disputar3112<T>(pedido: Pedido, atual: (signal: AbortSignal) => Promise<T>, toleranciaMs = 1500) {
  const inicio = Date.now(), relato = inicioDoRelato()
  const antigo = new AbortController(), nova = new AbortController()
  const normal = atual(antigo.signal).then(completion => ({ completion }), erro => ({ erro }))
  const historia = escreverHistoria3112({ ...pedido, signal: nova.signal }, relato)
  try {
    const primeiro = await Promise.race([normal, historia])
    if ('completion' in primeiro) {
      let relogio: ReturnType<typeof setTimeout> | undefined
      const espera = new Promise<null>(resolve => { relogio = setTimeout(() => resolve(null), toleranciaMs) })
      const tarde = await Promise.race([historia, espera])
      clearTimeout(relogio)
      if (tarde?.script) return { ...tarde, completion: null }
      return { ...primeiro, historia: tarde?.historia ?? { ...relato, ms: Date.now() - inicio }, script: null }
    }
    // Sem resposta normal a preservar, a história ainda pode salvar o pedido.
    const resultado = 'erro' in primeiro ? await historia : primeiro
    if (resultado.script) {
      antigo.abort('historia_3112')
      return { ...resultado, completion: null }
    }
    const reserva = await normal
    if ('erro' in reserva) throw reserva.erro
    return { ...reserva, ...resultado }
  } finally { nova.abort() }
}
