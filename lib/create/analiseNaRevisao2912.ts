import { EditorTimeout, readEditorJson } from './scenePlanning'

// Uma revisão, uma leitura, sem cache entre pedidos ou contas. A confirmação
// toma posse da promessa e continua passando pelo tratamento de recusas do editor.
export function analiseNaRevisao2912(conta: string, corpo: string, unica = false) {
  const inicio = Date.now()
  let cancelar = () => {}
  let entregue = false
  let duracaoMs = 0
  const leitura = readEditorJson(signal => {
    const controle = new AbortController()
    cancelar = () => controle.abort()
    signal.addEventListener('abort', cancelar, { once: true })
    return fetch('/api/analyze-idea', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: corpo, signal: controle.signal,
    })
  }, 50_000).then(r => !unica && (r.res.status >= 500 || (r.res.ok && (!r.data || typeof r.data !== 'object' || Array.isArray(r.data)))) ? null : r).catch(erro => {
    if (unica && erro instanceof EditorTimeout) return erro
    return null
  }).finally(() => { duracaoMs = Date.now() - inicio })
  return {
    get duracaoMs() { return duracaoMs },
    cancelar() { if (!entregue) cancelar() },
    tomar(dono: string | null, pedido: string) {
      if (entregue || !dono || dono !== conta || pedido !== corpo || Date.now() - inicio >= 120_000) return null
      entregue = true
      return leitura.then(r => {
        if (r instanceof EditorTimeout) throw r
        return r
      })
    },
  }
}

export const ANALISE_NA_REVISAO_3112: 'public' | 'off' = 'public'

// extra: a marca da nossa conta filmando como cliente. Para o cliente é vazio e o corpo não muda.
export function corpoAnalise3112(prompt: string, duration: number, language: string, scriptMode: string, estrela: boolean, extra: Record<string, unknown> = {}) {
  return JSON.stringify({ prompt: prompt.trim(), duration, language, scriptMode, ...extra, ...(estrela ? { estrela: true } : {}) })
}

type Motivo = 'aproveitada' | 'corpo_diferente' | 'sem_antecipada' | 'vencida' | 'erro'
type Medida = { motivo: Motivo; esperou_ms: number }
type Leitura = ReturnType<typeof analiseNaRevisao2912>

// Uma tarefa por versão, só em memória. A tradução do visual também pertence
// à tarefa: se o clique chegar durante a tradução, usa a mesma promessa.
export function agendarAnalise3112(
  conta: string,
  edicao: unknown,
  preparar: (signal: AbortSignal) => Promise<string | null>,
  montar: (texto: string) => string | null,
) {
  const controle = new AbortController()
  let preparo: Promise<string | null> | undefined
  let leitura: Leitura | undefined
  let corpo: string | null = null
  let inicio = 0
  const texto = () => preparo ??= preparar(controle.signal).catch(() => null)
  const timer = setTimeout(async () => {
    const roteiro = await texto()
    if (controle.signal.aborted || !roteiro) return
    corpo = montar(roteiro)
    if (!corpo) return
    inicio = Date.now()
    leitura = analiseNaRevisao2912(conta, corpo, true)
  }, edicao ? 1200 : 0)
  return {
    edicao, texto,
    mesma(dono: string, pedido: string) { return conta === dono && corpo === pedido },
    get duracaoMs() { return leitura?.duracaoMs ?? 0 },
    cancelar() {
      clearTimeout(timer)
      controle.abort()
      leitura?.cancelar()
    },
    tomar(dono: string | null, pedido: string) {
      clearTimeout(timer)
      if (dono !== conta || !leitura) return { motivo: 'sem_antecipada' as const }
      if (pedido !== corpo) return { motivo: 'corpo_diferente' as const }
      if (Date.now() - inicio >= 120_000) return { motivo: 'vencida' as const }
      return { motivo: 'aproveitada' as const, promessa: leitura.tomar(dono, pedido) }
    },
  }
}

export async function consumirAnalise3112(
  tarefa: ReturnType<typeof agendarAnalise3112> | null, dono: string | null, corpo: string,
  pedir: (signal: AbortSignal) => Promise<Response>, medir: (medida: Medida) => void,
) {
  const inicio = Date.now()
  const previa = tarefa?.tomar(dono, corpo)
  let motivo: Motivo = previa?.motivo ?? 'sem_antecipada'
  try {
    // Uma falha da leitura assumida não autoriza um segundo POST.
    const resposta = previa?.motivo === 'aproveitada'
      ? await previa.promessa
      : await readEditorJson(pedir, 50_000)
    if (!resposta) throw new Error('invalid_analysis_response')
    if (!resposta.res.ok || !resposta.data || typeof resposta.data !== 'object' || Array.isArray(resposta.data)) motivo = 'erro'
    return resposta
  } catch (erro) {
    motivo = 'erro'
    throw erro instanceof EditorTimeout ? erro : new Error('analysis_failed')
  } finally {
    medir({ motivo, esperou_ms: Date.now() - inicio })
  }
}
