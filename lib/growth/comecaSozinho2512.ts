// COMECA-SOZINHO-2512 — a pessoa já apertou "Generate video". O roteiro aparece segundos depois pedindo outro clique, e parte das pessoas já trocou de
// aba, achando que o filme está sendo feito. Medido de 04 a 24/12 (contas com direito ao filme grátis): 111 viram o roteiro e 6 nunca começaram; as 6
// saíram da aba em menos de 60 s e voltavam por 2 ou 3 s para ver se o filme estava pronto.
//
// Só o PRIMEIRO filme de 15 s, de quem nunca pagou, e só quando a pessoa sai sem ter mexido no roteiro. Começar aqui é o mesmo clique de
// "Looks right": mesmas travas, mesmo pedido, mesma cobrança. A tela avisa antes de acontecer.
// 29/12: eram 90 s, e em 30 dias só um filme começou assim. De 151 pessoas que viram o roteiro, 11 ficaram mais de 20 s fora e nenhuma voltou para mudar o texto; quem fica na tela
// confirma em 93% dos casos. Quem apertou Generate e já estava em outra aba quando o roteiro chegou espera menos: para ela o filme já está sendo feito.
//
// Puro: sem React, sem rede. Guardião: scripts/test-comeca-sozinho-2512.mjs.

export type ComecaSozinhoModo = 'on' | 'off'
/** Ligado em 25/12/2026 pelo Joseph ("Sim 14 dolares por mes liga"), por 30 dias, com teto perto de 10 filmes por mês. 'off' = a tela de antes, byte a byte. */
export const COMECA_SOZINHO_2512 = 'on' as ComecaSozinhoModo
export const COMECA_SOZINHO_ESPERA_MS = 25_000
/** O roteiro chegou com a pessoa já fora da aba, e ela ainda não o viu nesta página. Só vale enquanto ela segue fora: na volta, a conta é a de cima. */
export const COMECA_SOZINHO_JA_FORA_MS = 8_000
/** Um por começo. Só números: quantos segundos fora, e se a pessoa já tinha voltado. Nunca o texto. */
export const COMECA_SOZINHO_EVENTO = 'film_plan_autostarted' as const

export interface EstadoDaRevisao {
  /** a tela do roteiro está aberta */
  naRevisao: boolean
  /** filme Standard, 15 s */
  motorPadrao: boolean
  segundos: number
  /** filmes já entregues a esta conta, lidos do servidor; null = ainda não lido */
  filmesEntregues: number | null
  /** já pagou alguma vez, ou tem plano pago */
  pagante: boolean
  /** o teste grátis está ativo, ou o pedido desceu para o filme grátis */
  temFilmeGratis: boolean
  /** saldo não cobre: o clique abriria os planos */
  semCredito: boolean
  /** a pessoa abriu a edição, está salvando, ou o roteiro voltou de uma recusa para ela decidir */
  mexendo: boolean
  /** foto própria, avatar ou outro pedido fora do comum */
  especial: boolean
}

export function podeComecarSozinho(s: EstadoDaRevisao, modo: ComecaSozinhoModo = COMECA_SOZINHO_2512): boolean {
  return modo === 'on' && s.naRevisao && s.motorPadrao && s.segundos === 15 && s.filmesEntregues === 0 && !s.pagante && s.temFilmeGratis &&
    !s.semCredito && !s.mexendo && !s.especial
}

export interface Relogio {
  escondida: () => boolean
  /** liga o aviso de troca de aba; devolve o desligar */
  ouvir: (mudou: () => void) => () => void
  agora: () => number
  /** agenda; devolve o cancelar */
  depois: (f: () => void, ms: number) => () => void
  /** a pessoa já viu o roteiro nesta página (a tela pode desligar e religar o vigia no meio) */
  jaViu?: () => boolean
  viu?: () => void
}

/**
 * Conta o tempo fora da aba e chama `comecar` UMA vez. Voltou antes da espera = zera. No celular o relógio da aba para enquanto ela está
 * escondida: por isso a conta é refeita na volta. O roteiro que já nasce com a aba escondida conta desde aí, com a espera menor; quem volta antes de 25 s lê em paz. Devolve o desligar.
 */
export function vigiarSaida(r: Relogio, comecar: (foraMs: number) => void, esperaMs: number = COMECA_SOZINHO_ESPERA_MS, jaForaMs: number = COMECA_SOZINHO_JA_FORA_MS): () => void {
  let espera = r.escondida() && !r.jaViu?.() ? Math.min(esperaMs, jaForaMs) : esperaMs
  let saiuEm: number | null = null
  let cancelar: (() => void) | null = null
  let acabou = false
  let desligarOuvinte: () => void = () => {}
  const parar = () => { acabou = true; cancelar?.(); cancelar = null; desligarOuvinte() }
  const conferir = (minimo: number) => {
    if (acabou || saiuEm === null) return
    const fora = r.agora() - saiuEm
    if (!(fora >= minimo)) return
    parar()
    comecar(fora)
  }
  const bateu = () => {
    if (acabou || saiuEm === null) return
    const fora = r.agora() - saiuEm
    // Bateu muito depois da hora: o celular estava congelado e a pessoa pode estar voltando neste instante. Aí vale a espera inteira.
    if (fora > espera + 3_000 && fora < esperaMs) { cancelar = r.depois(bateu, esperaMs - fora); return }
    conferir(espera)
  }
  const mudou = () => {
    if (acabou) return
    if (r.escondida()) {
      if (saiuEm !== null) return
      saiuEm = r.agora()
      cancelar = r.depois(bateu, espera)
      return
    }
    conferir(esperaMs)
    if (acabou) return
    r.viu?.()
    cancelar?.(); cancelar = null; saiuEm = null; espera = esperaMs
  }
  desligarOuvinte = r.ouvir(mudou)
  mudou()
  return parar
}

const JA_VIU = new WeakSet<Document>()
/** O relógio da página de verdade. */
export function relogioDaPagina(doc: Document): Relogio {
  return {
    escondida: () => doc.visibilityState === 'hidden',
    ouvir: (mudou) => { doc.addEventListener('visibilitychange', mudou); return () => doc.removeEventListener('visibilitychange', mudou) },
    agora: () => Date.now(),
    depois: (f, ms) => { const t = setTimeout(f, ms); return () => clearTimeout(t) },
    jaViu: () => JA_VIU.has(doc),
    viu: () => { JA_VIU.add(doc) },
  }
}
