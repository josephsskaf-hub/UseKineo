// ═══ KINEO-IA-ESTRUTURA-SEM-RECUSA-1112 [CEO 11/12 15:15, cliente c38b31d9 (EUA, grátis)] ═══
// No "Let AI structure" (script_mode 'ai') quem escreveu o roteiro fomos NÓS (o escritor da tela, o resgate da recusa ou o
// escritor do servidor). Caso real: ideia de 1.379 caracteres, 15 s; o resgate (script_declined_retry modo reframe,
// story_only_accepted) devolveu 93 palavras com uma pista [Pexels: …] antes de cada frase; o corte por frases não achou onde
// cortar e a rota recusou com "Shorten it to about 56 words… or pick 35 s (21 credits)". A pessoa tinha 10 créditos e saiu sem
// filme. As pistas fazem a rota tratar o texto como verbatim (hasMarkers), e as guardas de roteiro longo do filme curto recusam.
// Regra nova: no modo IA o roteiro que passaria das guardas é CONDENSADO até caber (a mesma régua da recusa) e o filme segue.
// A recusa continua só para quem apertou "Use my script as is". Ordem do corte: frases inteiras (as frases do corte do escritor),
// sempre com a PRIMEIRA e a ÚLTIMA (o fim da história nunca sai), o meio com o máximo de palavras que cabe; se nem as duas cabem, fim numa pausa de oração (vírgula, ponto e vírgula, dois-pontos,
// travessão); por último, fim em palavra inteira. Nunca corta dentro de uma pista [Pexels: …].
import { frasesDoRoteiro1112 } from '../shortFilmScript'
import { parseUserScript } from '../scriptParser'
import { narrationWordCount } from '../textLanguage'
import { checarFalaCurtaDoMotor, checarFalaDoFilmeCurto, fatorDoRitmoDoIdioma, faixaAceitaNoFilmeCurto, ritmoDoFilmeCurto } from '../durationByEngine'

export type ModoIaEstrutura1112 = 'off' | 'public'
/** Nasce 'public' (CEO 11/12 15:15: "vale para o cliente: sim"). 'off' = a recusa de antes. */
export const IA_ESTRUTURA_SEM_RECUSA_1112: ModoIaEstrutura1112 = 'public'
export const IA_ESTRUTURA_SEM_RECUSA_1112_VERSAO = 'ia_estrutura_sem_recusa_1112_v1'
export const IA_ESTRUTURA_SEM_RECUSA_1112_EVENTO = 'ai_script_condensed_to_target'

export type CorteDaIa1112 = 'nenhum' | 'frases' | 'oracoes' | 'palavras'
export interface CondensaIa1112 {
  mudou: boolean
  roteiro: string
  palavrasAntes: number
  palavrasDepois: number
  corte: CorteDaIa1112
}

/** O modo "a IA estrutura": só o script_mode 'ai' explícito (o que a tela manda e o que a rota grava quando converte o pedido). */
export function modoIa1112(scriptMode: unknown): boolean {
  return typeof scriptMode === 'string' && scriptMode.trim().toLowerCase() === 'ai'
}

/**
 * As três guardas de roteiro longo do filme curto da rota (ritmo da língua, Seedance 15 s e os outros motores), medidas como a
 * rota mede: o texto só é verbatim no modo IA quando tem marcadores (hasMarkers com trechos). Sem marcadores, nenhuma recusa.
 */
export function cabeNasGuardasCurtas1112(args: { roteiro: string; engine: string | null | undefined; seconds: number; language?: string | null }): boolean {
  const ps = parseUserScript(String(args.roteiro ?? ''))
  if (!(ps.hasMarkers && ps.segments.length > 0)) return true
  const base = { engine: args.engine ?? null, seconds: args.seconds, verbatim: true, narration: ps.narration }
  if (fatorDoRitmoDoIdioma(args.language) < 1 && !checarFalaDoFilmeCurto({ ...base, language: args.language }).ok) return false
  if (!checarFalaDoFilmeCurto(base).ok) return false
  return checarFalaCurtaDoMotor({ ...base, language: args.language }).ok
}

const FIM_DE_FRASE = /[.!?…]["'”’)\]]*$/u
const PAUSA_DE_ORACAO = /[,;:—–]["'”’)]*$/u
const pistaAberta = (t: string): boolean => (t.match(/\[/g) ?? []).length > (t.match(/\]/g) ?? []).length
const fecharFrase = (t: string): string => {
  const limpo = t.replace(/[\s,;:—–-]+$/u, '')
  return FIM_DE_FRASE.test(limpo) ? limpo : limpo + '.'
}

/** Os índices do subconjunto de pesos com a maior soma ≤ orçamento (empate: o que guarda as frases mais cedo). */
export function melhorSubconjunto1112(pesos: number[], orcamento: number): Set<number> {
  // alcance[s] = a escolha que soma exatamente s (a primeira encontrada percorrendo as frases em ordem)
  const alcance: (number[] | null)[] = Array.from({ length: Math.max(0, orcamento) + 1 }, () => null)
  alcance[0] = []
  pesos.forEach((p, i) => {
    for (let s = orcamento; s >= p; s--) if (alcance[s] === null && alcance[s - p] !== null) alcance[s] = [...(alcance[s - p] as number[]), i]
  })
  for (let s = Math.max(0, orcamento); s >= 0; s--) if (alcance[s]) return new Set(alcance[s] as number[])
  return new Set()
}

export function condensarRoteiroDaIa1112(args: {
  modo?: ModoIaEstrutura1112
  scriptMode: unknown
  roteiro: string
  language?: string | null
  cabe: (t: string) => boolean
  /** Only the Standard 15 s AI writer. Never applied to an approved script. */
  target?: { engine: string | null; seconds: number }
}): CondensaIa1112 {
  const roteiro = String(args.roteiro ?? '')
  const contar = (t: string): number => narrationWordCount(parseUserScript(t).narration, args.language)
  const antes = contar(roteiro)
  const nada: CondensaIa1112 = { mudou: false, roteiro, palavrasAntes: antes, palavrasDepois: antes, corte: 'nenhum' }
  if ((args.modo ?? IA_ESTRUTURA_SEM_RECUSA_1112) !== 'public' || !modoIa1112(args.scriptMode) || !roteiro.trim() || args.cabe(roteiro)) return nada
  const pronto = (texto: string, corte: CorteDaIa1112): CondensaIa1112 => ({ mudou: true, roteiro: texto, palavrasAntes: antes, palavrasDepois: contar(texto), corte })
  // 1) Frases inteiras: a primeira e a última ficam; do meio, o subconjunto (na ordem) com mais palavras que ainda cabe nas guardas.
  const frases = frasesDoRoteiro1112(roteiro.replace(/\s*\n\s*/g, ' ').trim())
  let menor = roteiro
  if (frases.length >= 2) {
    const primeira = frases[0], ultima = frases[frases.length - 1], meio = frases.slice(1, -1)
    const pesos = meio.map((f) => contar(f))
    menor = [primeira, ultima].join(' ')
    // The legacy admission limit permits 22.5 s of speech over a 15 s shot.
    // Prefer a whole-sentence fit inside the writer's window BEFORE planning
    // images. Preserve both ends and at least one middle beat. The measured
    // voice remains authoritative. No extra model call or new hard cut.
    if (args.target?.seconds === 15 && ['seedance', 'cinematic_ai'].includes(args.target.engine ?? '') &&
        meio.length && !frases.some(pistaAberta)) {
      const { min } = faixaAceitaNoFilmeCurto(15, 0.95, args.language)
      const max = Math.floor(15.5 * ritmoDoFilmeCurto(args.language))
      const sobra = max - contar(menor)
      if (sobra > 0) {
        const escolha = melhorSubconjunto1112(pesos, sobra)
        const inteira = [primeira, ...meio.filter((_, i) => escolha.has(i)), ultima].join(' ')
        const n = contar(inteira)
        if (escolha.size && n >= min && n <= max && args.cabe(inteira)) return pronto(inteira, 'frases')
      }
    }
    if (args.cabe(menor)) {
      for (let orcamento = pesos.reduce((a, b) => a + b, 0); orcamento >= 0; orcamento--) {
        const escolha = melhorSubconjunto1112(pesos, orcamento)
        const texto = [primeira, ...meio.filter((_, i) => escolha.has(i)), ultima].join(' ')
        if (args.cabe(texto)) return pronto(texto, 'frases')
      }
    }
  }
  // 2) Nenhuma combinação de frases inteiras cabe: fim numa pausa de oração, depois em palavra inteira (nunca dentro de uma pista).
  const tokens = menor.replace(/\s+/g, ' ').trim().split(' ')
  for (const corte of ['oracoes', 'palavras'] as const) {
    for (let i = tokens.length - 1; i > 0; i--) {
      if (corte === 'oracoes' && !PAUSA_DE_ORACAO.test(tokens[i - 1]) && !FIM_DE_FRASE.test(tokens[i - 1])) continue
      const prefixo = tokens.slice(0, i).join(' ')
      if (pistaAberta(prefixo)) continue
      const texto = fecharFrase(prefixo)
      if (contar(texto) > 0 && args.cabe(texto)) return pronto(texto, corte)
    }
  }
  return nada
}
