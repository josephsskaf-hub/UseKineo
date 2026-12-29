// KINEO-ULTIMA-ACAO-2912 — o cabeçalho de cada bloco diz a última AÇÃO do bloco anterior, ou não diz nada.
//
// O defeito: o plano que fecha um bloco abre pelo meio, pelo estilo, pela época, pela origem das pessoas e pelo enquadramento, e a linha "CONTINUING IMMEDIATELY AFTER:" levava a primeira frase que
// sobrasse. No plano de abertura, cortado nas 512 letras antes da ação, sobrava só o estilo, partido no meio ("…muted desaturated colors, not."); em outros, "Everyone shown has the natural features of
// American people." O bloco seguinte começava do zero, sem saber de onde vinha.
// Aqui as frases da casa são puladas, uma a uma, pelas peças que a casa já tem para reconhecê-las, e o estilo é o deste filme, não uma lista. A primeira que conta o que acontece vai para a linha. Se o plano
// curto não a tem, ou se a ficha vem na frente dela, vale o texto maior do mesmo plano (KINEO-PLANO-DO-GEMINI-2612), em que a ação é a primeira. Se nem ele, a linha não vai.
// Plano que já abria pela ação: a linha de antes, letra por letra; só a frase que passava de 160 letras muda, porque parava no meio da palavra. Módulo puro, sem rede.
import { acaoDoPlano0912, semEpocaNaFrente0912 } from '@/lib/cinematic/omniLongoContinuidade0912'
import { cenaDoPlano2612 } from '@/lib/cinematic/enquadramento2612'
import { planoSemAcao2712 } from '@/lib/cinematic/acaoInteira2412'
import { semFichaDoPlano } from '@/lib/cinematic/fichaReprovada1911'
import { semOrdemNeutra2512 } from '@/lib/cinematic/maisGente2512'
import { KLING25_SHOT_AXES } from '@/lib/cinematic/klingShots'
import { PLANOS_DO_FILME_GRATIS } from '@/lib/cinematic/cenaKling4'

const TETO = 160
/** O meio do filme e as frases da casa que têm a ação logo depois dos dois-pontos. */
const NA_FRENTE = /^(?:(?:Photoreal|3D animated|2D animated|Anime|Illustrated|Black and white noir) film\.\s*|(?:Continuation of the same moment|The same (?:moment|place) a |Show this clearly|Final shot, medium-wide)[^:.]*:\s*)/i
/** A primeira frase, com 12 letras ou mais. O ponto de "Mr. Hale" e o de "J. Stone" não a fecham; o de "Gate B. The light…" fecha. */
const FRASE = /^(.{12,}?(?<!(?<![\p{L}])(?:Dr|Mr|Mrs|Ms|St|Jr|Sr|Prof|Capt|Lt|Sgt|Det|Gen|Col))(?!(?<=(?<![\p{L}])\p{Lu})\.\s(?!(?:The|An?|He|She|It|They|His|Her|Its|Their|In|On|At|As|When|While|After|Before|Then|And|But)(?![\p{L}]))\p{Lu}\p{Ll})[.!?])(?:\s|$)/u
/** As peças que a casa põe no fim de uma ficha: a frase que as traz é o fim de uma, não a ação. */
const FIM_DE_FICHA = /;\s*(?:origin:|appearance anchors:|period look:|pronoun from script:|an? (?:real|living) |drawn in the film's own look|the same character design)/iu
/** Japonês, chinês e tailandês não separam as palavras com espaço: ali contam as letras. */
const FRASE_SEM_ESPACO = /^([^。！？]{6,}[。！？])/u
const LETRA_SEM_ESPACO = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/gu
const semEspaco = (s: string): boolean => (s.match(LETRA_SEM_ESPACO) ?? []).length >= 8
/** O autor falando com quem filma: "Do not show his face.", "No text on screen.", "Camera slowly pushes in." A câmera que acompanha alguém ("…follows Ana as she opens the door") conta o que acontece. */
const ORDEM_DO_AUTOR = /^(?:(?:do not|don['’]t|avoid|no (?:text|people|humans?|visible|readable|words?|captions?|subtitles?|logos?|music|dialogue|faces?))(?![\p{L}])|(?:the )?camera (?:[a-z]+ly )?(?:push|pull|pan|tilt|track|move|follow|doll|zoom|glide|drift|orbit|hold|stay|circle|rise|descend)(?!.*\s(?:as|while|until|when|where|and)\s))/iu
const palavrasDe = (s: string): string => (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).join(' ')
/** Os enquadramentos que a casa escreve, inteiros: no plano vão os dois primeiros pedaços. */
const EIXOS = [...KLING25_SHOT_AXES, ...PLANOS_DO_FILME_GRATIS.map(([, frase]) => frase)].map(palavrasDe)

/** A frase é da casa: o estilo deste filme (inteiro ou partido), um rótulo, o enquadramento, a origem, a proteção. "Same street, an hour later" é da história. */
const daCasa = (f: string, estilo: string): boolean => {
  const n = palavrasDe(f)
  return !n || /^[;,]/.test(f) || ORDEM_DO_AUTOR.test(f) || ` ${estilo}`.includes(` ${n}`) || EIXOS.some((e) => e.startsWith(n)) || (planoSemAcao2712(f) && !semEspaco(f)) || (!/^same\s/i.test(f) && !cenaDoPlano2612(f)) || /^(?:Light|Product):/.test(f)
}
/** Nunca no meio da palavra: na pausa, se ela está perto do fim do que cabe; senão, na última palavra inteira que não pede outra. */
function cabe(f: string): string {
  const letras = Array.from(f)
  if (letras.length <= TETO) return f
  const t = letras.slice(0, TETO).join(''), pausa = Math.max(t.lastIndexOf(', '), t.lastIndexOf('; '))
  return (pausa >= TETO * 0.75 ? t.slice(0, pausa) : t.slice(0, Math.max(t.lastIndexOf(' '), 1)).replace(/(?:\s+(?:and|or|of|the|an?|with|to|in|on|at|as|by|for|from|into|over|under|his|her|their|its|that|while))+$/iu, '')).replace(/[\s,;:]+$/u, '')
}

const FICHA = /(?<![\p{L}])(?:Identity|Visible(?:, seen from behind)?):\s|The same main character appears in this scene|Recurring characters, identical/u
/** A primeira frase do plano que conta o que acontece. `depoisDaFicha` = há uma ficha antes dela: o que sobra de uma ficha cortada pelo teto pode parecer ação. */
function primeira(texto: string | null | undefined, estilo: string): { frase: string; depoisDaFicha: boolean } | null {
  let t = texto ? semFichaDoPlano(semOrdemNeutra2512(texto)) : ''
  for (let i = 0; i < 20; i++) {
    t = acaoDoPlano0912(semEpocaNaFrente0912(t))
    const rotulo = NA_FRENTE.exec(t)?.[0]
    if (rotulo) { t = t.slice(rotulo.length); continue }
    if (t.split(' ').filter(Boolean).length < 4 && !semEspaco(t)) return null
    const f = FRASE_SEM_ESPACO.exec(t)?.[1] ?? FRASE.exec(t)?.[1] ?? t, ficha = FICHA.exec(texto!)?.index ?? -1, depoisDaFicha = ficha >= 0 && texto!.indexOf(f.slice(0, 40)) > ficha
    if (!daCasa(f, estilo) && !(depoisDaFicha && FIM_DE_FICHA.test(f))) return { frase: cabe(f), depoisDaFicha }
    t = t.slice(f.length)
  }
  return null
}

/** `inteiro` = o texto maior do mesmo plano; `estilo` = o estilo do filme, como vai no cabeçalho. null = o plano não conta o que acontece. */
export function ultimaAcao2912(plano: string, o: { inteiro?: string | null; estilo?: string | null } = {}): string | null {
  const estilo = palavrasDe(o.estilo ?? ''), curta = primeira(plano, estilo)
  return (curta && !curta.depoisDaFicha ? curta : primeira(o.inteiro, estilo) ?? curta)?.frase ?? null
}
