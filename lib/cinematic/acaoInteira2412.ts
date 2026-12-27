// KINEO-ACAO-INTEIRA-NO-GEMINI-2412 — o plano do Gemini nasce do plano do Kling 4, que tem 512 caracteres por plano (esquema da fal). A ficha, o lugar e a
// proteção de texto entram primeiro, e o corte cai no fim da AÇÃO da cena: some a segunda pessoa, a mudança ou o desfecho que o roteiro pediu. O Gemini
// recebe um texto só e não tem esse teto por plano. Aqui o pedaço cortado volta SÓ ao texto do Gemini; a reserva do Kling 4 fica byte a byte.
// Regra fechada: só age quando o fim do plano é, letra por letra, o meio da ação de UMA cena, usado por UM plano. Na dúvida, o plano de hoje.
import { semOrdemNeutra2512 } from '@/lib/cinematic/maisGente2512' // KINEO-UMA-PESSOA-SO-2512

export const ACAO_INTEIRA_NO_GEMINI_2412: boolean = true // desligar = false (byte a byte o de antes)
export const ACAO_INTEIRA_NO_GEMINI_2412_VERSAO = 'acao_inteira_gemini_2412_v1'

const ANCORA = 32
const TETO_DO_RESTO = 300
const FRASES_A_MAIS = 2
const LINHA = /^(\d+-\d+ s \(shot \d+, hard cut\): )([\s\S]*)$/
const FIM_DO_NUCLEO = /(?:photorealistic,\s*ultra-detailed,\s*)?no (?:readable text|legible words)|Mouth closed, no speaking/iu

// A ficha não é ação: sai inteira, antes da busca, e vira uma barreira que o resto não atravessa.
const BARREIRA = '\u0000'
const FICHAS: readonly RegExp[] = [
  /(?:The same main character appears in this scene|Recurring characters, identical)[\s\S]*$/iu,
  /(?:Named )?Characters? in this shot: [\s\S]+? — clearly visible in frame(?:, seen from behind or in profile, face not readable)?\.?/giu,
  /The only person in this shot is the same main character \((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\); any other person described below is replaced by this same character\.?/giu,
  /(?:Lead character|Story continuity in every scene|Keep distinct designs|Main character in the foreground of this shot)[^.]*\.?/giu,
  /(?:The main person, if one is shown in this shot, is|The [a-z' -]+ in this shot (?:is|are)) [^.]*natural features of [^.]*\.?/giu,
]
// A moldura (câmera, estilo, proteção) que vem depois da ação.
const MOLDURA = /(?:9:16|16:9|1:1) (?:vertical|horizontal|square)|no readable text|no legible words|No other characters|Main subject|Film visual medium|Opening shot:|faceless cinematic|(?:dramatic )?cinematic lighting|smooth camera motion|lower third|photorealistic|stylized 3D|3D animated|hand-drawn|not photorealistic|drawn in the film|consistent colou?r|same 3D animated|gentle child-friendly|Every (?:screen|page|sign|surface)|Period setting|period piece|period architecture|Mouth closed|Setting:|Place:/iu
const FIM_DE_FRASE = /(?<!\b(?:Mrs|Mr|Ms|Dr|St|Jr|Sr|Prof|vs|\p{Lu}))[.!?](?=\s|$)/gu
// "…, creating a feeling of calm": intenção, não imagem. Sozinha, não vale a mudança.
const SO_INTENCAO = /^[\s,.]*(?:emphasi[sz]ing|symboli[sz]ing|suggesting|hinting|conveying|evoking|highlighting|reflecting|intensifying|creating|capturing|showcasing)\b/iu
const NAO_DEVOLVER = /["“”«»<>@]|https?:|\b(?:no|not|without|never|saying|says|said|voice|narrat\w+|caption\w*|subtitle\w*|text|words?|letters|lettering|sign(?:s|age)?|logo\w*)\b/iu
const FICHA_SOLTA = /^[\s,;—–)-]*(?:(?:with|light|dark|medium|fair|tan|brown|pale) [^.,]*(?:hair|skin|eyes)\b|wearing\b|origin:|appearance anchors|facial hair)|\b(?:Its fur|distinctive detail)\b/iu

const limpo = (s: string) => s.replace(/\s+/gu, ' ').trim()

/** O pedaço da ação que falta depois do ponto onde o plano parou, ou null. */
function restoDaAcao(cena: string, nucleo: string): string | null {
  const ancora = nucleo.slice(-ANCORA)
  const i = cena.indexOf(ancora)
  if (i < 0 || cena.indexOf(ancora, i + 1) >= 0) return null
  const depois = cena.slice(i + ancora.length)
  if (/^[\p{L}\p{N}]/u.test(depois)) return null // parou no meio da palavra: não é a fronteira do corte
  let resto = depois.split(BARREIRA)[0]
  const moldura = MOLDURA.exec(resto)
  if (moldura) {
    // a moldura que divide a frase com a ação leva a frase inteira dela embora, até a última pausa
    const antes = resto.slice(0, moldura.index)
    resto = /[.!?]\s*$/u.test(antes) ? antes : antes.slice(0, Math.max(antes.lastIndexOf(','), antes.lastIndexOf('. ') + 1, 0))
  }
  const fins = [...resto.matchAll(FIM_DE_FRASE)].map((m) => (m.index ?? 0) + 1)
  if (!fins.length || resto.slice(fins[fins.length - 1]).trim()) fins.push(resto.length)
  // o ponto que já fechava a frase onde o plano parou não conta como frase devolvida
  const uteis = fins.filter((f) => /\p{L}/u.test(resto.slice(0, f)))
  let escolhido = ''
  for (const f of uteis.slice(0, 1 + FRASES_A_MAIS)) {
    const inicio = escolhido.length
    const pedaco = resto.slice(inicio, f)
    if (NAO_DEVOLVER.test(pedaco) || FICHA_SOLTA.test(pedaco)) break
    if (f > TETO_DO_RESTO) {
      if (!escolhido) { const v = resto.slice(0, TETO_DO_RESTO).lastIndexOf(','); if (v > 20) escolhido = resto.slice(0, v) }
      break
    }
    escolhido = resto.slice(0, f)
  }
  escolhido = escolhido.replace(/[\s,;:—–-]+$/u, '')
  if ((escolhido.match(/\p{L}{2,}/gu) ?? []).length < 3) return null
  if (SO_INTENCAO.test(escolhido) && [...escolhido.matchAll(FIM_DE_FRASE)].length < 2) return null
  return escolhido
}

// ═══ PLANO-SEM-ACAO-2712 — a ficha, o enquadramento e o reforço do assunto encheram as 410 letras, e a ação inteira ficou de fora: o plano foi ao motor só com "Main subject clearly visible in
// frame: …". A devolução de cima não via, porque procura o meio da ação no fim do plano. Aqui: uma linha por cena, e uma linha em que não sobrou nada além de rótulo = a ação da cena volta, no lugar do reforço.
const REFORCO = /\s*Main subject clearly visible in frame:[^.\n]*\.?/giu
const ROTULOS: readonly RegExp[] = [
  REFORCO,
  /(?:Identity|Visible(?:, seen from behind)?|Place|Setting|Period setting|People|Cast|Lighting[^:.]{0,30}):(?:\b(?:Mrs|Mr|Ms|Dr|St|Jr|Sr|Prof)\.|[^.\n])*\.?/giu,
  /Everyone shown has the natural features of [^.\n]*\.?/giu,
  /(?:Photoreal|3D animated|Anime|Illustrated|Black and white noir) film\.?/giu,
  /(?:9:16|16:9|1:1) (?:vertical|horizontal|square) framing\.?|Shot action:/giu,
]
/** Só palavras de câmera: "Tracking shot gliding alongside the subject, steady lateral travelling". "Wide shot of a deserted street" já mostra alguma coisa. */
const DE_CAMERA = new Set(('a an the of on at in over with and until through this medium wide full long extreme close up closeup establishing low high angle tracking aerial overhead ground level rear three quarter top down clear well lit slow gentle smooth ' +
  'shot view overview framing camera subject scene action moment final last frame seconds detail telling texture light shallow depth field rack focus centered clearly readable fully recognizable small looking following gliding alongside steady lateral travelling ' +
  'push pull back tilt upward downward descending crane move moves motion moving keeps opening show described immediately first').split(' '))
const soCamera = (f: string): boolean => { const w = f.toLowerCase().match(/\p{L}+/gu) ?? []; return w.length > 0 && w.every((x) => DE_CAMERA.has(x)) }
const frasesDe = (t: string): string[] => { const fins = [...t.matchAll(FIM_DE_FRASE)].map((m) => (m.index ?? 0) + 1); return [...fins, t.length].map((f, i) => t.slice(i ? fins[i - 1] : 0, f).trim()).filter(Boolean) }
const semRotulo = (t: string): string => frasesDe(ROTULOS.reduce((s, re) => s.replace(re, ' '), t)).filter((f) => !soCamera(f)).join(' ')
/** A linha não diz o que acontece: tirados os rótulos, sobra no máximo uma palavra ("He runs." já é ação). */
export const planoSemAcao2712 = (nucleo: string): boolean => (semRotulo(nucleo).match(/\p{L}{2,}/gu) ?? []).length < 2
/** "photorealistic, ultra-detailed" e "cinematic 3D animated film look" são estilo; "Cinematic flight over a burning city" conta o que acontece. */
const DA_MOLDURA = /^(?:Film visual medium:|Opening shot:|(?:stylized|photorealistic|hand-drawn|cinematic|anime)\b(?:\s*,|[^.]*\b(?:look|style|film|animation|render(?:ing)?|lighting|aesthetic|tones|quality|mood|atmosphere|(?:ultra|highly)[- ]?detailed|realistic)\b))/iu
/** As frases da cena que contam a ação: sem o meio, o estilo, o enquadramento, o reforço e a moldura do fim. */
function acaoDaCena(cena: string): string | null {
  const boas: string[] = []
  for (const f of frasesDe(cena.split(BARREIRA)[0].replace(REFORCO, ' '))) {
    if (!f || DA_MOLDURA.test(f) || planoSemAcao2712(f)) { if (boas.length) break; continue }
    // A moldura sai antes da conferência: "no watermark, no readable text" é dela, não da ação. O enquadramento colado na ação corta ali mesmo.
    const m = MOLDURA.exec(f), util = m ? f.slice(0, /^\d/u.test(m[0]) ? m.index : Math.max(f.lastIndexOf(',', m.index), 0)) : f
    if (NAO_DEVOLVER.test(util)) break // fala, letreiro ou negação não voltam
    if ((util.match(/\p{L}{2,}/gu) ?? []).length >= 2) boas.push(util)
    if (m || boas.join(' ').length > TETO_DO_RESTO || boas.length > FRASES_A_MAIS) break
  }
  const t = boas.join(' ').replace(/[\s,;:—–-]+$/u, '')
  return t && t.length <= TETO_DO_RESTO * 2 ? t : null
}

/** Devolve ao texto do Gemini (cabeçalho + uma linha por plano) o fim da ação que o teto do Kling 4 cortou. Nunca lança; sem mudança = o mesmo texto. */
export function acaoInteiraNoGemini2412(
  prompt: string, cenas: readonly string[],
  opcoes: { ativo?: boolean; limpar?: (plano: string) => string } = {},
): { prompt: string; planos: number[] } {
  const hoje = { prompt, planos: [] as number[] }
  if (!(opcoes.ativo ?? ACAO_INTEIRA_NO_GEMINI_2412) || typeof prompt !== 'string' || !Array.isArray(cenas)) return hoje
  try {
    const acoes = cenas.map((c) => FICHAS.reduce((t, re) => t.replace(re, BARREIRA), limpo(semOrdemNeutra2512(String(c ?? ''))))) // KINEO-UMA-PESSOA-SO-2512
    const linhas = prompt.split('\n')
    const achados: { linha: number; cena: number; cabeca: string; nucleo: string; cauda: string; resto: string }[] = []
    for (let k = 1; k < linhas.length; k++) {
      const m = LINHA.exec(linhas[k])
      if (!m) return hoje
      const corte = FIM_DO_NUCLEO.exec(m[2])
      const nucleo = (corte ? m[2].slice(0, corte.index) : m[2]).replace(/[\s.,;:]+$/u, '')
      if (nucleo.length < ANCORA + 8) continue
      const quais = acoes.map((a, i) => (a.includes(nucleo.slice(-ANCORA)) ? i : -1)).filter((i) => i >= 0)
      if (quais.length !== 1) continue
      const resto = restoDaAcao(acoes[quais[0]], nucleo)
      if (resto) achados.push({ linha: k, cena: quais[0], cabeca: m[1], nucleo, cauda: corte ? m[2].slice(corte.index) : '', resto })
    }
    const planos: number[] = []
    if (linhas.length - 1 === acoes.length) for (let k = 1; k < linhas.length; k++) { // PLANO-SEM-ACAO-2712 — uma linha por cena: só aí se sabe de quem é o plano
      const m = LINHA.exec(linhas[k]), corte = m ? FIM_DO_NUCLEO.exec(m[2]) : null
      if (!m) return hoje
      const nucleo = corte ? m[2].slice(0, corte.index) : m[2]
      if (!planoSemAcao2712(nucleo)) continue
      const acao = acaoDaCena(acoes[k - 1])
      if (!acao) continue
      const frente = nucleo.replace(REFORCO, '').replace(/[\s,;:]+$/u, ''), inteiro = `${frente}${frente && !/[.!?]$/u.test(frente) ? '.' : ''} ${acao}${/[.!?]$/u.test(acao) ? '' : '.'}${corte ? ` ${m[2].slice(corte.index)}` : ''}`.trim()
      const limpa = (opcoes.limpar ?? ((p: string) => p))(inteiro)
      if (!limpa?.trim() || /\n/.test(limpa)) continue
      linhas[k] = m[1] + limpa
      planos.push(k)
    }
    for (const a of achados) {
      if (planos.includes(a.linha)) continue
      if (achados.some((b) => b !== a && b.cena === a.cena)) continue // duas metades da mesma cena: devolver às duas repetiria a ação
      const acao = `${a.nucleo}${/^[,.;:!?]/u.test(a.resto) ? '' : ' '}${a.resto}`
      const inteiro = `${acao}${/[.!?]$/u.test(acao) ? '' : '.'}${a.cauda ? ` ${a.cauda}` : ''}`
      const final = opcoes.limpar ? opcoes.limpar(inteiro) : inteiro
      if (!final || !final.trim() || final.includes('\n')) continue
      linhas[a.linha] = a.cabeca + final
      planos.push(a.linha)
    }
    return planos.length ? { prompt: linhas.join('\n'), planos } : hoje
  } catch { return hoje }
}
