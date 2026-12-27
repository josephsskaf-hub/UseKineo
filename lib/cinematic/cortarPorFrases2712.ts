// FALA-QUE-CABE-2712 — encurtar sem modelo: saem frases inteiras, nada é escrito e nada é cortado no meio. É a rede de quando a resposta do modelo não serve
// (lib/kling4TrialEncaixe.ts) e do botão "Shorten it for me" (lib/create/encurtarParaCaber.ts). Sem rede. Guardião: scripts/test-fala-que-cabe-2712.mjs.
import { citados2712 } from '@/lib/scriptParser'
import { ABREVIACOES } from '@/lib/shortFilmScript'
import { narrationSentences } from '@/lib/textLanguage'
import { resolveVerbatimSegments } from '@/lib/cinematic/verbatimBeats'

/** Chinês e japonês não põem espaço entre as palavras: a divisão das cenas no meio de uma frase não pode deixar um. */
const SEM_ESPACO = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u
/** "Dr.", "J.", "3." não fecham frase: o que vem depois é dela. */
const NAO_FECHA = new RegExp(String.raw`(?:^|[^\p{L}\p{N}])(?:${ABREVIACOES.join('|')}|\p{L}|\p{N}+)\.$`, 'u')

/** As frases da fala, cada uma como está no texto. Na dúvida, não divide: "Dr. Moss", "No. 7", "3. Mai", a fala seguida de "she said" e a citação de várias frases ficam juntas. */
export function frasesDaFala2712(texto: string, language?: unknown): string[] {
  const limpo = String(texto ?? '').replace(/\s+/g, ' ').trim(), pontas: [number, number][] = []
  const citacoes = citados2712(limpo).filter(([a, b]) => b < limpo.length && b - a < limpo.length * 0.6) // o texto todo entre aspas é só o jeito de colar
  let de = 0
  for (const f of narrationSentences(limpo, language)) {
    const ini = limpo.indexOf(f, de), fim = ini + f.length, ultima = pontas[pontas.length - 1]
    if (ini < 0) return [limpo]
    de = fim
    const antes = ultima ? limpo.slice(ultima[0], ultima[1]) : ''
    if (ultima && (citacoes.some(([a, b]) => a < ini && b >= ini) || NAO_FECHA.test(antes) || /^["“”'‘«„(]*\p{Ll}/u.test(f) || (/^\p{N}/u.test(f) && /(?:^|\s)\p{L}{1,4}\.$/u.test(antes)))) ultima[1] = fim
    else pontas.push([ini, fim])
  }
  return pontas.map(([a, b]) => limpo.slice(a, b))
}

/** Quanto a frase pesa na voz, em letras: algarismo é lido por extenso, e cada ponto final é uma pausa de perto de cinco letras (listas de 24 a 32 palavras soltas, medidas em 27/12). */
export const pesoDaFrase2712 = (frase: string): number => frase.replace(/\s/g, '').length + (frase.match(/\p{Nd}/gu)?.length ?? 0) * 3 + 5

/** A frase que começa por "He…", "Then she…", "There…" se apoia na de antes: tirar a de antes pesa contra a escolha, e pesa mais quando ela é o final da história. */
const APOIADA = new RegExp('^["“«„¿¡—–-]*\\s*(?:(?:then|and|but|so|now|later|y|pero|entonces|luego|e|mas|então|depois|et|mais|puis|alors|und|aber|dann|poi|ma|allora|en|maar|toen|и|но|потом|ve|ama|sonra)[\\s,]+)*(?:'
  + 'he|she|it|they|his|her|its|their|this|that|these|those|there|inside|here|él|ella|ellos|ellas|su|sus|esto|eso|allí|dentro|ele|ela|eles|elas|seu|sua|isso|isto|lá|ali|il|elle|ils|elles|son|sa|ses|leur|cela|ça|là|dedans|er|sie|es|sein|seine|ihr|ihre|das|dort|darin|lui|lei|loro|suo|sua|questo|quello|lì|là'
  + '|hij|zij|ze|het|zijn|haar|daar|он|она|они|оно|его|её|их|это|там|on|ona|oni|jego|jej|ich|to|tam|o|onlar|bu|orada)(?![\\p{L}\\p{M}])', 'iu')

const PERGUNTA = /[?؟？]["”’»)\]]*$/u

/** Fala mais curta que isto deixa o filme de 15 s mudo no fim (a medição recusa abaixo de 10 s: K4_PISO_DO_ENCAIXE_SEGUNDOS). */
const PISO_S = 10.5
/** Até aqui cabe sem acelerar, com folga para o erro da conta. Dali até o teto cabe a 1,08x, que ninguém percebe: melhor que perder mais uma frase. */
const FOLGA_S = 15.2, TETO_S = 16.2

/**
 * Tira frases inteiras até a fala caber no filme de 15 s, pelo tempo que ESTA voz levou para dizer ESTE texto. A primeira e a última ficam: são o começo e o fim da história. `nossa` muda
 * isso: o texto traz a fala da pessoa com frases que nós pusemos em volta, e só essas podem sair, estejam onde estiverem. Vence a escolha que guarda mais história, descontado o que ela
 * estraga: acelerar, deixar "He…" sem dono, calar uma cena. Cena calada só com `calaCena`; ela recebe a parte dela do que sobrou, pelo divisor de sempre. null = não há como.
 */
export function cortarPorFrases2712(a: { falas: readonly string[]; segundos: number; language?: unknown; nossa?: (frase: string) => boolean; calaCena?: boolean }): string[] | null {
  if (!(a.segundos > FOLGA_S)) return null
  const partes = a.falas.map((f) => String(f ?? '').replace(/\s+/g, ' ').trim()), cola = partes.some((p) => SEM_ESPACO.test(p)) ? '' : ' ', inteira = partes.filter(Boolean).join(cola)
  // a cena de cada frase é aquela onde cai o meio dela: no roteiro em prosa, a divisão das cenas pode cortar uma frase
  const fins: number[] = []
  partes.reduce((soma, p) => { fins.push(soma + (p ? p.length + cola.length : 0)); return fins[fins.length - 1] }, 0)
  let de = 0
  const frases = frasesDaFala2712(inteira, a.language).map((texto) => { const ini = inteira.indexOf(texto, de), meio = ini + texto.length / 2; de = ini + texto.length; return { texto, peso: pesoDaFrase2712(texto), cena: Math.max(0, fins.findIndex((f) => meio < f)) } })
  const n = frases.length, porLetra = a.segundos / frases.reduce((s, f) => s + f.peso, 0), falam = [...new Set(frases.map((f) => f.cena))]
  const livres = frases.flatMap((f, i) => ((a.nossa ? a.nossa(f.texto) : i > 0 && i < n - 1) ? [i] : []))
  if (!livres.length || livres.length === n) return null
  /** Quantos segundos de história ficam, quantas cenas se calam, e a nota (−∞ = não serve). */
  const julga = (sai: ReadonlySet<number>) => {
    const ficam = new Set<number>(); let s = 0, orfas = 0
    frases.forEach((f, i) => {
      if (sai.has(i)) return
      s += f.peso * porLetra; ficam.add(f.cena)
      if (sai.has(i - 1) && (APOIADA.test(f.texto) || PERGUNTA.test(frases[i - 1].texto))) orfas += i === n - 1 ? 2 : 0.5 // sem dono, ou a resposta sem a pergunta
      if (sai.has(i + 1) && PERGUNTA.test(f.texto)) orfas += 0.5 // a pergunta sem a resposta
    })
    const caladas = falam.filter((c) => !ficam.has(c)).length
    return { s, caladas, nota: s > TETO_S || s < PISO_S || (caladas && !a.calaCena) ? -Infinity : s - (s > FOLGA_S ? 0.8 : 0) - orfas - caladas }
  }
  let sai: ReadonlySet<number> | null = null
  if (livres.length <= 12) { // todas as escolhas
    let melhor = -Infinity
    for (let m = 1; m < 1 << livres.length; m++) {
      const escolha = new Set(livres.filter((_, k) => m & (1 << k))), { nota } = julga(escolha)
      if (nota > melhor) { sai = escolha; melhor = nota }
    }
  } else { // lista comprida: sai uma por vez, espalhadas, para sobrar um pouco de cada parte
    const escolha = new Set<number>()
    for (let k = 1; julga(escolha).s > FOLGA_S && escolha.size < livres.length; k++) {
      const restam = livres.filter((i) => !escolha.has(i))
      escolha.add(restam[Math.floor((k * 0.618034 % 1) * restam.length)])
    }
    if (julga(escolha).nota > -Infinity) sai = escolha
  }
  if (!sai) return null
  const fora = sai, ficam = frases.filter((_, i) => !fora.has(i))
  if (!julga(fora).caladas) return partes.map((_, c) => ficam.filter((f) => f.cena === c).map((f) => f.texto).join(cola))
  const divididas = resolveVerbatimSegments({ segments: [], narration: ficam.map((f) => f.texto).join(cola) }, partes.length).map((x) => x.voiceover)
  return divididas.length === partes.length ? divididas : null
}

/** A fala de cada cena, com a narração inteira dentro. A linha toda em MAIÚSCULAS fica na narração e some da cena: o encurtador recebia uma cena vazia e desistia (27/12). Aí quem reparte é o divisor de sempre. */
export function falasDasCenas2712(falas: readonly string[], narracao: string): string[] {
  const letras = (t: string) => (t.match(/[\p{L}\p{N}]+/gu) ?? []).join('')
  if (falas.every((f) => f.trim()) && letras(falas.join(' ')) === letras(narracao)) return [...falas]
  const r = resolveVerbatimSegments({ segments: [], narration: narracao }, falas.length).map((x) => x.voiceover)
  return r.length === falas.length ? r : [...falas]
}
