import { contaDaCasaExata } from '@/lib/internalAccounts'
import { pedirAoCandidato2512, type Cliente } from '@/lib/escritorDeJaneiro2512'
import type { ChamarModelo } from './escritorDeDialogo2511'

type Modo = 'off' | 'internal' | 'public'
export const FALAS_MELHORES_3112: Modo = 'internal'
export const PRAZO_DA_CORRIDA_3112_MS = 7_000

export function falasMelhores3112(email: string | null | undefined, comoCliente: unknown, pedido: unknown, modo: Modo = FALAS_MELHORES_3112) {
  return modo === 'public' || (modo === 'internal' && contaDaCasaExata(email) && (comoCliente !== true || pedido === true))
}

// Na foto o modelo também lê papéis fora do vocabulário do desenho. O verbo no
// plural indica diálogo, sem conceder idade, papel ou aprovação a nenhum falante.
export const conversaExplicita3112 = (ideia: string) =>
  /\b[\p{L}’-]+ and (?:[\p{L}’'-]+ ){1,5}(?:argue|debate|disagree|quarrel|chat|talk|discuss)\b/iu.test(ideia)

type Fim = 'ok' | 'prazo' | 'recusa' | 'torta' | 'erro' | 'cancelado'
type Medida = { ms: number; fim: Fim }
export type Medidas3112 = {
  sol_ms: number; sol_fim: Fim
  luna_ms: number; luna_fim: Fim
  gpt4o_ms: number; gpt4o_fim: Fim
}

class Falha extends Error {
  constructor(readonly fim: Fim) { super(fim) }
}

// A mensagem de uma recusa ou de uma resposta interrompida pode conter JSON válido.
export function textoDaCorrida3112(resposta: { choices?: unknown[] }): string {
  const escolha = resposta.choices?.[0] as { message?: { content?: unknown; refusal?: unknown }; finish_reason?: string } | undefined
  if (escolha?.message?.refusal || escolha?.finish_reason === 'content_filter') throw new Falha('recusa')
  const texto = escolha?.message?.content
  if ((escolha?.finish_reason && escolha.finish_reason !== 'stop') || typeof texto !== 'string' || !texto.trim()) throw new Falha('torta')
  return texto
}

function motivo(erro: unknown): Fim {
  if (erro instanceof Falha) return erro.fim
  const e = erro as { name?: string; message?: string } | null
  return /timeout|timed out/i.test([e?.name, e?.message].join(' ')) ? 'prazo' : 'erro'
}

// Cada promessa trata a própria rejeição desde a largada. A ordem de espera é a
// preferência, nunca a ordem das chamadas. O relógio antigo inclui a leitura do elenco.
export async function corrida3112<T>(args: {
  agora: () => number; limiteAtual: number; direto: () => object
  corpo: Parameters<ChamarModelo>[0]; ler: (raw: string) => T | null
  chamar: ChamarModelo; atual: (chamar: ChamarModelo) => Promise<T | null>
}) {
  const { agora } = args
  const inicio = agora(), ate = Math.min(inicio + PRAZO_DA_CORRIDA_3112_MS, args.limiteAtual)
  function pista(limite: number) {
    const controle = new AbortController()
    let medida: Medida | undefined
    function fechar(fim: Fim) {
      if (!medida) {
        medida = { fim, ms: Math.max(0, agora() - inicio) }
        if (fim === 'cancelado' || fim === 'prazo') controle.abort()
      }
      return medida
    }
    async function medir(escrever: (signal: AbortSignal) => Promise<T | null>) {
      try {
        const valor = await escrever(controle.signal)
        const fim = agora() >= limite ? 'prazo' : valor ? 'ok' : 'torta'
        return fechar(fim).fim === 'ok' ? valor : null
      } catch (e) {
        fechar(agora() >= limite ? 'prazo' : motivo(e))
        return null
      }
    }
    return { medir, fechar }
  }
  const hoje = pista(args.limiteAtual), sol = pista(ate), luna = pista(ate)
  const novo = (qual: 'sol-low' | 'luna-low', pistaNova: ReturnType<typeof pista>) => pistaNova.medir(async signal => {
    const cliente = args.direto() as Cliente
    const ms = ate - agora()
    if (ms <= 0) throw new Falha('prazo')
    const resposta = await pedirAoCandidato2512(cliente.chat.completions, args.corpo, { signal }, qual, ms)
    if (signal.aborted || agora() >= ate) return null
    return args.ler(textoDaCorrida3112(resposta))
  })
  const reserva = hoje.medir(async signal => {
    let falha: Fim | undefined
    const r = await args.atual(async (corpo, prazo) => {
      if (signal.aborted || falha === 'recusa' || falha === 'torta' || agora() >= args.limiteAtual) return null
      try {
        const raw = await args.chamar(corpo, prazo, signal)
        falha = raw?.trim() ? undefined : 'torta'
        return signal.aborted || falha ? null : raw
      } catch (e) { falha = motivo(e); return null }
    })
    if (falha && !r) throw new Falha(falha)
    return r
  })
  const doSol = novo('sol-low', sol), daLuna = novo('luna-low', luna)
  let timer: ReturnType<typeof setTimeout> | undefined
  const despertador = (fim: number) => new Promise<null>(resolve => {
    timer = setTimeout(() => resolve(null), Math.max(0, fim - agora()))
  })
  const prazo = despertador(ate)
  const primeiro = await Promise.race([doSol, prazo])
  const segunda = primeiro ? null : await Promise.race([daLuna, prazo])
  clearTimeout(timer)
  const fim = agora() >= ate ? 'prazo' : 'cancelado'
  const s = sol.fechar(fim), l = luna.fechar(fim)
  // Mesmo um transporte que ignore o cancelamento não invade o tempo do narrado.
  const valor = primeiro ?? segunda ?? await Promise.race([reserva, despertador(args.limiteAtual)])
  clearTimeout(timer)
  const g = hoje.fechar(valor ? 'cancelado' : 'prazo')
  const medidas: Medidas3112 = {
    sol_ms: s.ms, sol_fim: s.fim, luna_ms: l.ms, luna_fim: l.fim, gpt4o_ms: g.ms, gpt4o_fim: g.fim,
  }
  return { valor, medidas, escritor: primeiro ? 'sol-low' : segunda ? 'luna-low' : valor ? 'gpt-4o' : 'nenhum',
    escritor_ms: primeiro ? s.ms : segunda ? l.ms : g.ms }
}
