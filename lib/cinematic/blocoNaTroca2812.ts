// BLOCO-NA-TROCA-DE-CENA-2812 — com a voz medida, a virada de um bloco para o outro cai na troca de cena, e não no meio de uma.
//
// Cada bloco é gerado sem ver o anterior. Com os tamanhos fixos (12 + 12 + 11) e cada cena no segundo da voz (corteNaFalaLongo2612), a virada caía no meio de uma cena: os dois blocos recebiam o mesmo texto,
// e a mesma ação acontecia duas vezes na tela. Aqui se escolhe o tamanho dos blocos: mesma soma, segundos inteiros, dentro do mínimo e do máximo de sempre, então o custo é o mesmo.
//   1 · primeiro com a quantidade de blocos de hoje; se nenhuma divisão evita o corte, com um bloco a mais (60 s em quatro de 15 não têm folga); se nem assim, a divisão que corta menos.
//   2 · no empate: menos frases dividindo um plano, menos cenas repartidas entre dois blocos, menos cenas longe do segundo da fala, blocos de tamanho mais parecido.
//   3 · quem decide é o planejador de verdade (planejarFalaPorBloco0912). A conta rápida daqui só diz quais divisões vale a pena levar a ele, e nenhuma cena fica mais longe da voz do que já se aceitava.
// Filme em que nada era cortado, sem voz medida ou com a chave desligada: os blocos de antes, letra por letra. Módulo puro, sem rede.
import { FALA_X_IMAGEM_ENCOSTA_S_2612, FALA_X_IMAGEM_OVERLAP_S, FALA_X_IMAGEM_TRIM_S, planejarFalaPorBloco0912, type PlanoDaFala0912 } from '@/lib/cinematic/falaXImagemBlocos0912'
import { iniciosDasFalas2612 } from '@/lib/cinematic/corteNaFala2612'

/** 'public' = todas as contas, em prosa e em roteiro marcado. 'off' = os blocos de tamanho fixo, byte a byte. */
export const BLOCO_NA_TROCA_DE_CENA_2812: 'public' | 'off' = 'public'
/** A cena que entra até meio segundo longe da fala está no segundo inteiro mais perto dela: é o melhor que se pede ao motor. */
const NO_SEGUNDO_S = 0.5
/** Quantas divisões que servem o planejador de verdade compara, das que a conta rápida pôs na frente; e quantas ele olha no máximo para achá-las. A que ele recusa (planos demais num bloco, imagem longe da voz) não gasta a vez
 *  de uma que serve. */
const CONFERE = 8, OLHA_ATE = 120

type Pedido = Parameters<typeof planejarFalaPorBloco0912>[0]
/** Do que mais pesa para o que menos pesa: cenas cortadas, frases que dividem um plano, cenas repartidas entre dois blocos, cenas longe do segundo da fala, desigualdade dos blocos. */
type Conta = readonly number[]
const compara = (a: Conta, b: Conta): number => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0 }
const longe = (desvios: readonly number[]): number => desvios.filter((d) => d > NO_SEGUNDO_S + 1e-6).length
const desigual = (blocos: readonly number[]): number => blocos.reduce((s, d) => s + d * d, 0)
const soma = (l: readonly number[]): number => l.reduce((s, x) => s + x, 0)

/** O que o plano pronto mostra. Cena cortada = a mesma frase (ou parte do autor) com plano nos dois blocos. `pior` = a maior distância entre a entrada de uma imagem e a fala dela. */
function contaDoPlano(plano: PlanoDaFala0912, trim: number): { conta: Conta; cortadas: number; pior: number } {
  const planos = plano.blocos.map((b) => b.planos), cortadas = planos.flat().filter((p) => p.continuacao).length
  const repartidas = planos.filter((l, i) => i > 0 && !l[0].continuacao && l[0].cena === planos[i - 1][planos[i - 1].length - 1].cena).length
  const desvios = plano.blocos.flatMap((b) => b.planos.filter((p) => !p.continuacao).map((p) => Math.abs(b.janelaInicio + (p.start > 0 ? p.start - trim : 0) - p.falaInicio)))
  return { conta: [cortadas, plano.juntas ?? 0, repartidas, longe(desvios), desigual(plano.blocos.map((b) => b.duracao))], cortadas, pior: Math.max(0, ...desvios) }
}

/** Todas as divisões de `total` em `quantos` blocos inteiros, cada um entre `minimo` e `maximo`. */
export function divisoes2812(total: number, quantos: number, minimo: number, maximo: number): number[][] {
  if (quantos === 1) return total >= minimo && total <= maximo ? [[total]] : []
  const saida: number[][] = []
  for (let d = Math.min(maximo, total - minimo * (quantos - 1)); d >= minimo && total - d <= maximo * (quantos - 1); d--) for (const resto of divisoes2812(total - d, quantos - 1, minimo, maximo)) saida.push([d, ...resto])
  return saida
}

/** O plano pela voz, com a virada dos blocos na troca de cena. null = o mesmo null do planejador: a voz não serve, e quem chamou segue como antes. */
export function planejarNaTrocaDeCena2812(pedido: Pedido, limites: { minimo: number; maximo: number }, modo: 'public' | 'off' = BLOCO_NA_TROCA_DE_CENA_2812): PlanoDaFala0912 | null {
  const hoje = planejarFalaPorBloco0912(pedido), voz = pedido.voz, trim = pedido.trim ?? FALA_X_IMAGEM_TRIM_S, perda = trim + (pedido.overlap ?? FALA_X_IMAGEM_OVERLAP_S)
  if (modo !== 'public' || !hoje || !voz) return hoje
  const deHoje = contaDoPlano(hoje, trim)
  if (!deHoje.cortadas) return hoje
  const frases = pedido.cenas.flatMap((c, cena) => pedido.frasesDaCena(c.voiceover.replace(/\s+/g, ' ').trim(), cena).map((f) => ({ cena, frase: f.trim() })).filter((f) => f.frase))
  const naVoz = iniciosDasFalas2612(frases.map((f) => f.frase), voz.palavras)
  if (!naVoz) return hoje
  const tolera = Math.max(FALA_X_IMAGEM_ENCOSTA_S_2612, deHoje.pior)

  let melhor: { plano: PlanoDaFala0912; conta: Conta } = { plano: hoje, conta: deHoje.conta }
  for (const quantos of [pedido.duracoes.length, pedido.duracoes.length + 1]) {
    const divisoes = divisoes2812(soma(pedido.duracoes), quantos, limites.minimo, limites.maximo)
    // com um bloco a mais a voz cobre um pouco menos de imagem: para a conta rápida serve a escala de uma divisão deste tamanho, e o planejador usa a de cada uma
    const escala = divisoes.length ? voz.naImagem(divisoes[Math.floor(divisoes.length / 2)]) / voz.segundos : NaN
    if (!Number.isFinite(escala)) continue
    const inicios = naVoz.map((s) => s * escala), fim = voz.segundos * escala
    /** A virada em `t`: corta uma cena? reparte uma? a que distância da fala entra a imagem seguinte? */
    const virada = (t: number): [number, number, number] => {
      let k = 0
      while (k + 1 < inicios.length && inicios[k + 1] <= t) k++
      const passou = t - inicios[k], falta = (inicios[k + 1] ?? fim) - t
      if (Math.min(passou, falta) >= FALA_X_IMAGEM_ENCOSTA_S_2612 || (k + 1 === inicios.length && falta <= passou)) return [1, 0, 0]
      const entra = passou < falta ? k : k + 1 // a frase fica inteira do lado em que soa mais
      return [0, entra > 0 && frases[entra].cena === frases[entra - 1].cena ? 1 : 0, Math.min(passou, falta)]
    }
    const conta = (blocos: readonly number[]): Conta => {
      let t = 0
      const viradas = blocos.slice(0, -1).map((d) => virada(t += d - perda))
      return [soma(viradas.map((v) => v[0])), 0, soma(viradas.map((v) => v[1])), longe(viradas.map((v) => v[2])), desigual(blocos)]
    }
    const teto = melhor.conta[0]
    const naFrente = divisoes.map((blocos) => ({ blocos, conta: conta(blocos) })).filter((x) => x.conta[0] < teto).sort((a, b) => compara(a.conta, b.conta)).slice(0, OLHA_ATE)
    for (let i = 0, servem = 0; i < naFrente.length && servem < CONFERE; i++) {
      const plano = planejarFalaPorBloco0912({ ...pedido, duracoes: naFrente[i].blocos }), dele = plano && contaDoPlano(plano, trim)
      if (!plano || !dele || dele.cortadas >= teto || dele.pior > tolera) continue
      servem++
      if (compara(dele.conta, melhor.conta) < 0) melhor = { plano, conta: dele.conta }
    }
    if (!melhor.conta[0]) break
  }
  return melhor.plano === hoje ? hoje : { ...melhor.plano, naTroca: { blocosDeAntes: [...pedido.duracoes], cortadasAntes: deHoje.cortadas, cortadas: melhor.conta[0] } }
}
