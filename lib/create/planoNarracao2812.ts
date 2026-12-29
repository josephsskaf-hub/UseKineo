import { contaDaCasaExata } from '@/lib/internalAccounts'
import { narracaoPronta2812, type NarracaoPronta2812 } from '@/lib/narracaoPronta2812'
import { falaNaReguaDaTela, reguaDoServidorNaTela, type ContadorMotor } from '@/lib/contadorVoz'
import { CAPACIDADE_NATURAL_DA_VOZ_1112, recusaPorFalaMaior1112 } from '@/lib/durationFollowsScript'
import { SEEDANCE_SHORT_CLIPS, supportedDurationsFor } from '@/lib/durationByEngine'
import { STANDARD_DURATIONS } from '@/lib/standardDurations'
import { minCoverageFor } from '@/lib/narrationFit'
import { narrationWordCount, type NarrationLanguage } from '@/lib/textLanguage'
import { segundosDaVoz2512, vozCabeNo15 } from '@/lib/create/vozDeVerdade2512'
import { letrasEnchem } from '@/lib/create/falaDoFilmeGratis'
import { cortarPorFrases2712, frasesDaFala2712 } from '@/lib/cinematic/cortarPorFrases2712'
import { resolveVerbatimSegments } from '@/lib/cinematic/verbatimBeats'
import { pedidoDeDesenhoDaIdeia } from '@/lib/cinematic/textoDoLook2712'
import { suggestedFilmLook } from '@/lib/cinematic/filmLook2511'
import { parseSpeed, parseUserScript } from '@/lib/scriptParser'
import { VISUAL_CUE_MAX } from '@/lib/growth/planoDoFilme'
import { ANALYZE_PROMPT_MAX_CHARS } from '@/lib/analyzeLimits'
import { narracaoAtiva2912, ritmo2912, vozIngles2912, type ModoNarracao } from './ritmoNarracao2912'
export { NARRACAO_PRONTA_2812 } from './ritmoNarracao2912'

export function lerNarracao2812(texto: string, email: string | null | undefined, modo?: ModoNarracao) {
  return narracaoAtiva2912(contaDaCasaExata(email), modo) ? narracaoPronta2812(texto) : null
}

function motor(valor: unknown): ContadorMotor {
  const nome = typeof valor === 'string' ? valor.replace(/^cinematic_/, '') : ''
  switch (nome) {
    case 'fast': case 'kling': case 'sora': case 'veo': case 'hollywood': case 'h3':
    case 'h3max': case 'omni': case 's25': return nome
    default: return 'seedance'
  }
}

// A fala precisa encher o botão e respeitar o teto da voz. A persona pode mudar ao chegar a 15 s.
function medir(script: string, seconds: number, engine: ContadorMotor, language: NarrationLanguage) {
  const regua = reguaDoServidorNaTela({ engine, script, language, seconds })
  const fala = falaNaReguaDaTela(script, regua)
  const piso = seconds * minCoverageFor(seconds)
  const previsto = segundosDaVoz2512(script, language, 'meio') ?? fala
  const longa = !!recusaPorFalaMaior1112({ speechSeconds: Math.max(fala, previsto), requestedSeconds: seconds, duracoes: [seconds] }) ||
    (seconds === 15 && !vozCabeNo15(script, language, 1))
  const curta = fala < piso && !(seconds === 15 && engine === 'seedance' &&
    letrasEnchem(parseUserScript(script).narration, piso * Math.min(1, parseSpeed(script) ?? 1), language))
  const tempo = Math.max(fala, previsto)
  return { longa, curta, cabe: !longa && !curta, tempo, natural: tempo <= seconds * CAPACIDADE_NATURAL_DA_VOZ_1112 }
}

// A primeira tentativa conserva também a abertura. Se as duas pontas não cabem juntas,
// reserve o fim e experimente acrescentar frases inteiras, sempre na ordem original.
function cortar(fala: string, segundos: number, tempo: number, engine: ContadorMotor, language: NarrationLanguage) {
  const tentativa = cortarPorFrases2712({ falas: [fala], segundos: tempo * 15 / segundos, language })?.[0]
  if (tentativa && medir(tentativa, segundos, engine, language).cabe) return tentativa
  const frases = frasesDaFala2712(fala, language)
  const fim = frases.pop()
  if (!fim || medir(fim, segundos, engine, language).longa) return null
  let inicio = ''
  for (const frase of frases) {
    const proxima = inicio + frase + ' '
    if (!medir(proxima + fim, segundos, engine, language).longa) inicio = proxima
  }
  return inicio + fim
}

const espacos = (s: string) => s.replace(/\s+/gu, ' ').trim()
// Cada pista acompanha a fala que vem DEPOIS dela no parser usado pelo plano e pelo filme.
const ORDEM_VISUAL = /^(?:show|include|display|cut to|mostre|inclua|muestra|incluye|montrez?|zeige?|mostra|toon|pokaż|покажи(?:те)?|göster|tampilkan|दिखाएँ|اعرض|أظهر|visuals?|images?|imagens|shots?|footage|(?:scene|cena|escena|scène|szene|scena|сцена)\s*\d+)\s*[:：-]?\s+/iu
const NEGATIVA = /^(?:do not|don['’]t|never show|avoid|no|não|nao|ne pas|nicht|sem|without)\b/iu
const TEXTO_OU_SOM = /\b(?:captions?|subtitles?|legendas?|subt[ií]tulos?|sous-titres?|untertitel|text[os]?|titles?|t[ií]tulos?|logos?|logotipo|watermarks?|marca d['’ ]?[aá]gua|labels?|r[oó]tulos?|typography|sfx|vfx|effects?|efeitos?|efectos?|sound(?!\s+engineers?\b)\w*|audio|áudio|som|sonido|music(?:al)?|música|voices?|voice[- ]?over|narrat\w*|locu[cç][aã]o|voz|dialogue)\b/iu
const PRODUCAO = /\b(?:format[os]?|aspect|ratio|portrait mode|vertical|horizontal|duration|dura[cç][aã]o|duraci[oó]n|platforms?|plataforma|tiktok|youtube|instagram|reels?|shorts|styles?|estilo|cinematic|anima[çct]\w*|anime|photoreal\w*|palette|colou?rs?|camera\w*|c[âá]mera|cámara|lens|zoom|panning|transitions?|resolution|fps|ai-generated|reenactments?)\b|\d\s*[:x]\s*\d|\d+\s*[- ]?(?:s|sec\w*|segundos?|min\w*|fps|k)\b/iu
export function pistas(direcao: string): string[] {
  const visuais = new Map<string, string>()
  for (const linha of direcao.split(/[\r\n;!?。؟]+|\.(?:\s+|$)/u)) {
    const ordem = espacos(linha.replace(/^[\s•*–—-]+/u, ''))
    if (!ORDEM_VISUAL.test(ordem)) continue
    // Descarte a ordem negativa antes de abrir sua lista ("Do not show A, B").
    for (const item of ordem.replace(ORDEM_VISUAL, '').split(/[,،]|\s+(?:and|e|y|et|und)\s+/iu)) {
      const pista = espacos(item.replace(/[[\]]/gu, ' ')).replace(/^(?:and|e|y|et|und)\s+/iu, '').replace(ORDEM_VISUAL, '')
      if (NEGATIVA.test(pista)) break
      if (!/\p{L}/u.test(pista) || TEXTO_OU_SOM.test(pista) || PRODUCAO.test(pista) || /^(?:use|label|add|finish|make|create)\b/i.test(pista)) continue
      const chave = pista.toLowerCase()
      if (!visuais.has(chave)) visuais.set(chave, pista)
    }
  }
  return [...visuais.values()]
}

const COMUNS = new Set('the and for with from into over his her their its are was were been being that this these those than then there here who which whose show shows one two scene scenes reveal dramatic moving old new que com uma uno una por para los las del des les une dans pour avec der die das und ein eine mit von'.split(' '))
/** "scientists working" e "Scientists linked" têm a mesma raiz. Só para casar, nunca para mostrar. */
export const raizes = (t: string): Set<string> => new Set((t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/[\p{L}\p{N}]{3,}/gu) ?? []).filter(p => !COMUNS.has(p)).map(p => p.replace(/(?:ing|ed|es|s)$/u, '')).filter(p => p.length > 2))
/** Cada imagem pedida vai para uma parte da fala, na ordem da pessoa. As partes duram quase o mesmo, então a lista se reparte por igual: com seis imagens e três partes, duas em cada
 *  uma ("o forno, o termômetro, a massa, a tigela, o bolo pronto, a fatia"). O que não divide certo se decide pelo assunto: a imagem a mais fica com a parte com que divide palavras. Com menos
 *  imagens que partes, cada imagem tem a sua parte, onde a fala mais trata dela. */
export function casarPistas2812(visuais: readonly string[], falas: readonly string[]): string[][] {
  const partes: string[][] = falas.map(() => []), n = visuais.length, k = falas.length
  if (!n || !k) return partes
  type Passo = { soma: number; onde: number[] } | null
  const R = falas.map(raizes), cobre = n >= k, teto = Math.ceil(n / k), melhor = (l: Passo[]): Passo => l.reduce<Passo>((a, b) => (b && (!a || b.soma > a.soma) ? b : a), null)
  const valor = (i: number, j: number) => {
    const comuns = [...raizes(visuais[i])].filter(x => R[j].has(x)).length
    return (comuns ? 1 + 0.1 * Math.min(4, comuns - 1) : 0) - 0.01 * Math.abs(j - ((i + 0.5) * k / n - 0.5))
  }
  const mais = (a: Passo, i: number, j: number): Passo => (a ? { soma: a.soma + valor(i, j), onde: [...a.onde, j] } : null)
  // passos[j][c]: a melhor soma com a imagem da vez na parte j, sendo ela a imagem c + 1 dali
  let passos: Passo[][] = falas.map((_, j) => [!cobre || j === 0 ? { soma: valor(0, j), onde: [j] } : null])
  for (let i = 1; i < n; i++) passos = falas.map((_, j) => [mais(melhor((cobre ? passos.slice(Math.max(0, j - 1), j) : passos.slice(0, j)).flat()), i, j), ...passos[j].slice(0, teto - 1).map(a => mais(a, i, j))])
  melhor(cobre ? passos[k - 1] : passos.flat())?.onde.forEach((j, i) => partes[j].push(visuais[i]))
  return partes
}

export function vetoVisual2912(direcao: string) {
  const pedidos = new Set(pistas(direcao).map(v => v.toLowerCase()))
  const negativas = direcao.split(/[.!?;\r\n]+/).flatMap(linha => {
    const ordem = linha.replace(/^[\s•*–—-]+/u, '').match(/^(?:do not|don['’]t|never show|avoid|no|without)\s+(?:(?:show|include|display|add|use|depict)\s+)?(.+)/i)
    return ordem ? [ordem[1].replace(/\b\w+['’]s\s+|\bon screen\b|\buntil\b.*/gi, '')] : []
  })
  const proibidas = raizes(negativas.join(' '))
  const cartao = /\b(?:(?:title|end|closing|final)\s+(?:card|screen|slide)|the end\b(?!\s+of)|on.screen text|text overlay)\b/i
  return (x: string) => !pedidos.has(x.toLowerCase()) && (cartao.test(x) ||
    [...raizes(x)].some(r => proibidas.has(r) || (r.endsWith('y') && proibidas.has(r.slice(0, -1)))))
}

function marcar(script: string, direcao: string, segundos: number, veto?: (x: string) => boolean) {
  const visuais = pistas(direcao)
  // Plano de reserva, uma pista por cena intermediária.
  const cenas = resolveVerbatimSegments({ segments: [], narration: script }, segundos === 15 ? SEEDANCE_SHORT_CLIPS : Math.ceil(segundos / 9))
  const casadas = casarPistas2812(visuais, cenas.map(c => c.voiceover))
  const marcado = cenas.map(({ voiceover, pexelsQuery }, i) => {
    const pista = casadas[i].join(', ') || (veto?.(pexelsQuery) ? 'cinematic documentary scene' : pexelsQuery)
    return '[Pexels: ' + pista.slice(0, VISUAL_CUE_MAX) + '] ' + voiceover
  }).join('\n\n')
  const lido = parseUserScript(marcado)
  // Nem uma rubrica interpretada pelo parser, nem um marcador da própria fala pode sumir em silêncio.
  return espacos(lido.narration) === espacos(script) && espacos(lido.segments.map(s => s.voiceover).join(' ')) === espacos(script)
    ? marcado : null
}

export function planoNarracao2812(pronta: NarracaoPronta2812, alvo: number, motorPedido: unknown, language: NarrationLanguage, opcoes?: unknown, limite?: number | null) {
  const { fala, direcao, como } = pronta
  const engine = motor(motorPedido)
  const tabela = engine === 'seedance' ? STANDARD_DURATIONS : supportedDurationsFor(engine)
  const botoes = tabela.filter(s => (limite == null || s <= limite) &&
    (Array.isArray(opcoes) ? opcoes.includes(s) : alvo !== 15 || s === 15)).sort((a, b) => a - b)
  if (!botoes.length) return null
  type Escolha = { fim: number; corte: { script: string; plano: string } | null }
  function entregar(targetSeconds: number, script: string, plano: string | null, falaSegundos?: number, escolha?: Escolha) {
    const palavras = narrationWordCount(fala, language), words = narrationWordCount(script, language)
    // A direção já está separada da fala. Uma ordem de desenho pode vir depois da letra 600.
    const desenho = pedidoDeDesenhoDaIdeia(direcao, direcao.length)
    return {
      resposta: { script, targetSeconds, words, pastedScript: true, alreadyStructured: true,
        narracaoPronta: { plano, direcao, language, ...(pronta.fora && { fora: pronta.fora }), ...(escolha && { escolha }), ...(script === fala ? {} : { inteira: fala }),
          ...(desenho ? { look: suggestedFilmLook(desenho) } : {}), ...(falaSegundos ? { falaSegundos } : {}) } },
      evento: { como, palavras_dela: palavras, palavras_no_roteiro: words, mantidas_pct: Math.round(10000 * words / palavras) / 100 },
    }
  }

  const ingles = engine === 'seedance' && language === 'en'
  if (/\*\*|\[[^\]]*\]|(?:^|\s)#\S|^\s*-\s/imu.test(fala)) return null
  if (!ingles && fala.length > ANALYZE_PROMPT_MAX_CHARS) return null
  const tempo = vozIngles2912(fala)
  const comRitmo = (plano: string, speed: number) => speed === 1 ? plano : 'Speed: ' + speed + '\n' + plano
  const ofertas = botoes.map(s => {
    const plano = marcar(fala, direcao, s, ingles && s > 15 ? vetoVisual2912(direcao) : undefined)
    if (ingles && s > 15) {
      const ritmo = ritmo2912(tempo, s)
      return { s, plano, ritmo, tempo, longa: tempo > s * CAPACIDADE_NATURAL_DA_VOZ_1112, curta: tempo < s * 0.945, cabe: !!ritmo, natural: ritmo?.ordem === 1 }
    }
    return { s, plano, ...medir(plano ?? fala, s, engine, language) }
  })
  const proximas = ofertas.filter(o => o.cabe && o.plano).sort((a, b) => Math.abs(a.s - alvo) - Math.abs(b.s - alvo))
  const normal = proximas.find(o => o.natural)
  if (normal) return entregar(normal.s, fala, normal.plano)

  const alternativas = proximas.flatMap(o => 'ritmo' in o && o.ritmo && o.plano ? [{ ...o.ritmo, s: o.s, plano: o.plano }] : [])
    .sort((a, b) => a.ordem - b.ordem || a.ajuste - b.ajuste) // sort estável preserva a distância ao pedido
  const melhor = alternativas[0]
  if (melhor) return entregar(melhor.s, fala, comRitmo(melhor.plano, melhor.speed))
  for (const { s, plano, curta, longa } of ofertas) {
    if (ingles && s > 15) continue
    if (!plano || longa || !curta) continue
    for (let centesimos = 99; centesimos >= 88; centesimos--) {
      const calmo = 'Speed: ' + centesimos / 100 + '\n' + plano
      const medida = medir(calmo, s, engine, language)
      if (medida.longa) break
      if (medida.cabe) return entregar(s, fala, calmo)
    }
  }
  // A tolerância do motor ainda pode salvar uma fala inteira entre dois botões.
  if (proximas.length) return entregar(proximas[0].s, fala, proximas[0].plano)
  const maior = ofertas[ofertas.length - 1]
  const quinze = ofertas.find(o => o.s === 15)
  const trinta = ofertas.find(o => o.s === 30 && o.curta && !o.longa)
  if (quinze && trinta && narrationWordCount(fala, language) < 30) {
    if (!ingles || pronta.fora) return null
    const r = entregar(15, fala, null)
    return { ...r, resposta: { ...r.resposta, faltam: 30 - r.resposta.words } }
  }
  if (quinze && (maior.s === 15 && quinze.longa || (engine === 'seedance' && trinta?.plano))) {
    const trecho = quinze.longa && cortar(fala, 15, quinze.tempo, engine, language)
    const plano = trecho && marcar(trecho, direcao, 15)
    const corte = trecho && plano && medir(plano, 15, engine, language).cabe ? { script: trecho, plano } : null
    if (trinta?.plano) return entregar(30, fala, comRitmo(trinta.plano, 0.88), undefined,
      { corte, fim: Math.max(0, Math.round(30 - trinta.tempo / 0.88)) })
    if (corte) return entregar(15, corte.script, corte.plano)
  }
  if (maior.s === 15 || !maior.longa || pronta.fora) return null
  // O texto indivisível volta à caixa. No pago a tela oferece as duas partes antes de filmar.
  return entregar(maior.s, fala, null, maior.longa && maior.s > 15 ? maior.tempo : undefined)
}
