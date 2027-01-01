// LEITURAS-DE-JANEIRO-2612 — em 14/01/2027 a OpenAI desliga o gpt-4o e o gpt-4o-mini. A rede (lib/modelosDesligados2512.ts) segura a queda no dia; aqui a troca é feita ANTES e
// de propósito, uma leitura por vez, depois de medida. Três chamadas, as que mais pesam na nota do filme:
//   cena    = quem escreve o que cada plano mostra (generateCinematicDescriptions, na rota do filme)
//   critico = quem olha a imagem inicial e manda refazer (lib/cinematic/criticoStill.ts)
//   elenco  = quem diz quem são as pessoas da história (lib/cinematic/elencoSemantico.ts)
// 'off' = o pedido de hoje, o mesmo objeto. `medir` troca só aquela chamada e só vem de conta da casa (o ensaio sem gasto de vídeo e a sonda do admin).
import { candidatoDeJaneiro2512, CANDIDATOS_DE_JANEIRO_2512, pedidoDoCandidato2512, type CandidatoDeJaneiro2512, type Corpo } from '@/lib/escritorDeJaneiro2512'

export type Troca0101 = 'juizAntes' | 'juizDepois' | 'juizFinal' | 'aparencia_do_sujeito' | 'marca_fora_da_cena' | 'a2_nome_proprio' | 'casting' | 'origem_do_elenco' | 'quem'
export const TROCAS_0101: Readonly<Record<Troca0101, 'off' | 'casa' | 'public'>> = {
  juizAntes: 'casa',
  juizDepois: 'casa',
  juizFinal: 'casa',
  aparencia_do_sujeito: 'casa',
  marca_fora_da_cena: 'casa',
  a2_nome_proprio: 'casa',
  casting: 'casa',
  origem_do_elenco: 'casa',
  quem: 'casa',
}

export function trocaAtiva0101(qual: Troca0101, casa: boolean) {
  const modo = TROCAS_0101[qual]
  return modo === 'public' || (modo === 'casa' && casa)
}

export type LeituraDeJaneiro2612 = 'cena' | 'critico' | 'elenco'
export const LEITURAS_DE_JANEIRO_2612: Readonly<Record<LeituraDeJaneiro2612, 'off' | CandidatoDeJaneiro2512>> = {
  cena: 'off',
  critico: 'off',
  elenco: 'off',
}

/** Quem responde esta leitura: a medida da casa ('hoje' = o de hoje, mesmo com a chave ligada), a chave, ou null = o modelo de hoje. */
export const quemLe2612 = (qual: LeituraDeJaneiro2612, medir: unknown = null, chaves = LEITURAS_DE_JANEIRO_2612): CandidatoDeJaneiro2512 | null =>
  medir === 'hoje' ? null : candidatoDeJaneiro2512(medir) ?? (chaves[qual] === 'off' ? null : candidatoDeJaneiro2512(chaves[qual]))
/** O mesmo pedido (mensagens, imagem e formato da resposta) para quem responde. Sem troca, devolve o próprio objeto. */
export function pedidoDaLeitura2612<T extends object>(qual: LeituraDeJaneiro2612 | Troca0101, corpo: T, medir: unknown = null, chaves = LEITURAS_DE_JANEIRO_2612): T {
  const quem = qual in TROCAS_0101
    ? (trocaAtiva0101(qual as Troca0101, medir === true) ? 'luna' : null)
    : quemLe2612(qual as LeituraDeJaneiro2612, medir, chaves)
  return quem ? pedidoDoCandidato2512(corpo as Corpo, quem) as T : corpo
}
export const modeloDaLeitura2612 = (qual: LeituraDeJaneiro2612, deHoje: string, medir: unknown = null, chaves = LEITURAS_DE_JANEIRO_2612): string => {
  const quem = quemLe2612(qual, medir, chaves)
  return quem ? CANDIDATOS_DE_JANEIRO_2512[quem].modelo : deHoje
}
/** Dólar por token dos modelos novos (tabela pública, 25/12). Fora daqui = o preço que quem chamou já usa. */
export const PRECO_DE_JANEIRO_2612: Readonly<Record<string, { entrada: number; saida: number }>> = { 'gpt-6-luna': { entrada: 0.1e-6, saida: 0.5e-6 }, 'gpt-6.1-sol': { entrada: 2e-6, saida: 10e-6 } }
