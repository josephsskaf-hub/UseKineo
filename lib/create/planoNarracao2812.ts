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

type Modo = 'off' | 'internal' | 'public'
export const NARRACAO_PRONTA_2812: Modo = 'internal'
export function lerNarracao2812(texto: string, email: string | null | undefined, modo: Modo = NARRACAO_PRONTA_2812) {
  return modo === 'public' || (modo === 'internal' && contaDaCasaExata(email)) ? narracaoPronta2812(texto) : null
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
const NEGATIVA = /^(?:do not|don['’]t|never|avoid|no|não|nao|ne pas|nicht|sem|without)\b/iu
const TEXTO_OU_SOM = /\b(?:captions?|subtitles?|legendas?|subt[ií]tulos?|sous-titres?|untertitel|text[os]?|titles?|t[ií]tulos?|logos?|logotipo|watermarks?|marca d['’ ]?[aá]gua|labels?|r[oó]tulos?|typography|sfx|vfx|effects?|efeitos?|efectos?|sound\w*|audio|áudio|som|sonido|music\w*|música|voices?|voice[- ]?over|narrat\w*|locu[cç][aã]o|voz|dialogue)\b/iu
const PRODUCAO = /\b(?:format[os]?|aspect|ratio|portrait mode|vertical|horizontal|duration|dura[cç][aã]o|duraci[oó]n|platforms?|plataforma|tiktok|youtube|instagram|reels?|shorts|styles?|estilo|cinematic|anima[çct]\w*|anime|photoreal\w*|palette|colou?rs?|camera\w*|c[âá]mera|cámara|lens|zoom|panning|transitions?|resolution|fps|ai-generated|reenactments?)\b|\d\s*[:x]\s*\d|\d+\s*[- ]?(?:s|sec\w*|segundos?|min\w*|fps|k)\b/iu
function pistas(direcao: string): string[] {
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
const raizes = (t: string): Set<string> => new Set((t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/[\p{L}\p{N}]{3,}/gu) ?? []).filter(p => !COMUNS.has(p)).map(p => p.replace(/(?:ing|ed|es|s)$/u, '')).filter(p => p.length > 2))
/** Cada imagem pedida vai para a parte da fala que trata dela, sem trocar a ordem da pessoa. A conta olha a lista INTEIRA: a bicicleta não pula para o fim só porque lá ela é "vermelha",
 *  empurrando o policial e o ladrão. Vale mais casar mais imagens; depois, cobrir mais partes; depois, repartir por igual. A que não divide palavra com a fala fica entre as vizinhas. */
export function casarPistas2812(visuais: readonly string[], falas: readonly string[]): string[][] {
  const partes: string[][] = falas.map(() => [])
  if (!visuais.length || !falas.length) return partes
  const R = falas.map(raizes), ultima = falas.length - 1
  let melhor = falas.map(() => 0)
  const veio: number[][] = []
  visuais.forEach((v, i) => {
    const rv = raizes(v), meio = (i + 0.5) * falas.length / visuais.length - 0.5
    const agora: number[] = [], de: number[] = []
    let anterior = -1
    for (let k = 0; k <= ultima; k++) {
      // a melhor chegada até aqui: na mesma parte, ou vindo de uma parte de trás (abrir parte nova vale um pouco)
      if (i && (anterior < 0 || melhor[k - 1] >= melhor[anterior])) anterior = k ? k - 1 : -1
      const nova = i ? (anterior >= 0 ? melhor[anterior] + 0.3 : -Infinity) : 0.3, mesma = i ? melhor[k] : -Infinity
      const comuns = [...rv].filter(r => R[k].has(r)).length
      de[k] = i && mesma >= nova ? k : anterior
      agora[k] = Math.max(mesma, nova) + (comuns ? 1 + 0.1 * Math.min(4, comuns - 1) : 0) - 0.01 * Math.abs(k - meio)
    }
    melhor = agora
    veio.push(de)
  })
  let k = melhor.indexOf(Math.max(...melhor))
  const lugar: number[] = []
  for (let i = visuais.length - 1; i >= 0; i--) { lugar[i] = k; k = veio[i][k] }
  visuais.forEach((v, i) => partes[lugar[i]].push(v))
  // Parte sem imagem recebe uma da vizinha do lado que tem mais de uma. Só do lado: a imagem que já achou a fala dela não atravessa o filme para tapar buraco.
  for (let passo = 0; passo < falas.length; passo++) partes.forEach((p, k) => {
    if (p.length) return
    if ((partes[k - 1]?.length ?? 0) > 1) p.push(partes[k - 1].pop()!)
    else if ((partes[k + 1]?.length ?? 0) > 1) p.push(partes[k + 1].shift()!)
  })
  return partes
}

function marcar(script: string, direcao: string, segundos: number) {
  const visuais = pistas(direcao)
  // clipCountForDuration no cinematic usa ceil(d / 9). Acima dessa quantidade o
  // leitor amostra os blocos por índice e descartaria também a fala do bloco pulado.
  const cenas = resolveVerbatimSegments({ segments: [], narration: script }, segundos === 15 ? SEEDANCE_SHORT_CLIPS : Math.ceil(segundos / 9))
  const casadas = casarPistas2812(visuais, cenas.map(c => c.voiceover))
  const marcado = cenas.map(({ voiceover, pexelsQuery }, i) => {
    const pista = casadas[i].join(', ') || pexelsQuery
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
  function entregar(targetSeconds: number, script: string, plano: string | null, falaSegundos?: number) {
    const palavras = narrationWordCount(fala, language), words = narrationWordCount(script, language)
    // A direção já está separada da fala. Uma ordem de desenho pode vir depois da letra 600.
    const desenho = pedidoDeDesenhoDaIdeia(direcao, direcao.length)
    return {
      resposta: { script, targetSeconds, words, pastedScript: true, alreadyStructured: true,
        narracaoPronta: { plano, direcao, language, ...(script === fala ? {} : { inteira: fala }),
          ...(desenho ? { look: suggestedFilmLook(desenho) } : {}), ...(falaSegundos ? { falaSegundos } : {}) } },
      evento: { como, palavras_dela: palavras, palavras_no_roteiro: words, mantidas_pct: Math.round(10000 * words / palavras) / 100 },
    }
  }

  // A régua da tela e a do filme leem o roteiro marcado, inclusive a persona e o Speed.
  const ofertas = botoes.map(s => {
    const plano = marcar(fala, direcao, s)
    return { s, plano, ...medir(plano ?? fala, s, engine, language) }
  })
  const proximas = ofertas.filter(o => o.cabe).sort((a, b) => Math.abs(a.s - alvo) - Math.abs(b.s - alvo))
  const normal = proximas.find(o => o.natural)
  if (normal) return entregar(normal.s, fala, normal.plano)

  // Menor botão que enche, com a menor mudança de velocidade possível. A diretiva
  // fica fora do texto da pessoa e passa pelo mesmo parser que alimenta as legendas.
  for (const { s, plano, curta, longa } of ofertas) {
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
  if (ofertas.every(o => o.curta && !o.longa)) return null

  const maior = ofertas[ofertas.length - 1]
  if (maior.s === 15 && maior.longa) {
    const trecho = cortar(fala, 15, maior.tempo, engine, language)
    const plano = trecho && marcar(trecho, direcao, 15)
    if (trecho && plano && medir(plano, 15, engine, language).cabe) return entregar(15, trecho, plano)
  }
  // O texto indivisível volta à caixa. No pago a tela oferece as duas partes antes de filmar.
  return entregar(maior.s, fala, null, maior.longa && maior.s > 15 ? maior.tempo : undefined)
}
