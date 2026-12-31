import type { CinematicClaim } from './claim'
import { classificarFalhaDeCena } from './sceneRetryPolicy'

// A política de reenvio também bloqueia 400/422 sem explicação. Para atribuir a falha à
// história é preciso um sinal positivo no erro terminal, sem ler input, prompt ou URLs.
export function recusaDeConteudo(erro: unknown, http: number | null = null): boolean {
  if (http !== null && http !== 400 && http !== 422) return false
  const e = erro as { body?: unknown; message?: unknown } | null
  const b = (e?.body ?? erro) as { detail?: unknown; error?: unknown; error_type?: unknown; message?: unknown } | null
  const detalhe = Array.isArray(b?.detail) ? b.detail[0] : b?.detail
  const d = (detalhe ?? b?.error) as { type?: unknown; code?: unknown; msg?: unknown; message?: unknown } | null
  const texto = [b?.error_type, b?.error, b?.message, e?.message, detalhe, d?.type, d?.code, d?.msg, d?.message]
    .filter((v): v is string => typeof v === 'string').join(' ').replace(/[_-]/g, ' ')
  const classe = classificarFalhaDeCena({ http, message: texto })
  if (classe === 'saldo' || /timed? ?out|unavailable|overload|capacity|internal server error|rate limit|network error|gateway|connection (?:failed|reset)/i.test(texto)) return false
  if (classe !== 'conteudo') return false
  return /content (?:checker|policy|filter|moderation|violation|rejected|blocked|flagged)|(?:rejected|unsafe|inappropriate|prohibited|sensitive|explicit) content|nsfw|safety (?:filter|policy|checker|guidelines)|moderation (?:blocked|filter|rejection)|flagged by|policy violation/i.test(texto)
}

type QuedaOmni = { motivo?: string; erro?: string | null }
export function textoRecusado3112(omni: (string | undefined)[] | QuedaOmni | undefined, outraRecusa: boolean) {
  if (!Array.isArray(omni) && omni?.motivo !== 'recusa' && omni?.motivo !== 'recusa_no_envio') return false
  const erros = Array.isArray(omni) ? omni : [omni.erro]
  return erros.some(e => !!e && (e === 'conteudo' || recusaDeConteudo({ message: e }) ||
    outraRecusa && /^http_(400|422)\b/.test(e)))
}

// A ordem de chegada de GETs paralelos não determina a causa. Só a última rodada,
// com os IDs ainda assinados e sem falhas mistas, pode explicar o filme perdido.
export function recusasDaRodada() {
  const erros = new Map<string, string>()
  return {
    observar(id: string, erro: unknown, http: number | null = null) {
      const conteudo = recusaDeConteudo(erro, http)
      if (conteudo) erros.set(id, 'conteudo')
      else if (http && !erros.has(id)) erros.set(id, 'http_' + http)
      return conteudo
    },
    motivo(ids: Array<string | null>, prontas: ReadonlyArray<{ requestId: string }>, claim?: CinematicClaim) {
      const faltam = ids.filter(id => !prontas.some(p => p.requestId === id))
      const historico = claim?.response?.scene_retry_replacements
      const recusou = (id: string | null) => {
        if (!id) return false
        if (!claim?.response?.ativar_vidu_3112) return erros.get(id) === 'conteudo'
        const i = ids.indexOf(id)
        if (!claim.falModels[i]?.startsWith('google/gemini-omni')) return false
        const outra = Array.isArray(historico) && historico.some(h => h.index === i &&
          (h.vidu_3112?.recusaVidu || h.vidu_3112?.recusaKling))
        return textoRecusado3112([erros.get(id)], outra)
      }
      return faltam.length && faltam.every(recusou) ? 'conteudo' as const : undefined
    },
  }
}

/** O leitor do Kling 4 fica como está. Aqui só se olha, de passagem, o corpo da última resposta: se o leitor disse "falhou" e o corpo é recusa de conteúdo, o motivo vai junto.
 *  Corpo que não se lê, sucesso, fila e queda do motor nunca viram recusa. */
export async function comMotivoDaRecusa2812<T extends { status: string }>(ler: (fetchImpl: typeof fetch) => Promise<T>, base: typeof fetch = (u, o) => fetch(u, o)): Promise<T & { motivo?: 'conteudo' }> {
  let recusou = false
  const espia = (async (u: RequestInfo | URL, o?: RequestInit) => {
    const r = await base(u, o)
    recusou = false
    let lido: Promise<unknown> | null = null
    const json = () => (lido ??= r.json())
    if (r.ok || r.status === 400 || r.status === 422) {
      try { recusou = recusaDeConteudo(await json(), r.ok ? null : r.status) } catch { /* sem corpo, sem motivo */ }
    }
    return { ok: r.ok, status: r.status, headers: r.headers, json } as unknown as Response
  }) as typeof fetch
  const lida = await ler(espia)
  return lida.status === 'failed' && recusou ? { ...lida, motivo: 'conteudo' } : lida
}

/** O motivo assinado, o erro e o token da troca de motor ficam no servidor. */
export function semDetalheDaQueda(response: Record<string, unknown> | null) {
  if (response?.abertura_3112) {
    const { abertura_3112: _prova, ...publico } = response
    response = publico
  }
  const interno = response?.kling4_trial as Record<string, unknown> | undefined
  if (interno?.episodio_3112) {
    const { episodio_3112: _episodio, cost_usd: _custo, ...publico } = interno
    response = { ...response, kling4_trial: publico }
  }
  if (response?.ativar_vidu_3112) { const { ativar_vidu_3112: _ativo, vidu_blocos_3112: _blocos, envios_blocos_3112: _envios, prazo_longo_3112: _prazo, ...resto } = response; response = resto }
  if (response?.reservas_3112) { const { reservas_3112: _reservas, ...publico } = response; response = publico }
  const trial = response?.kling4_trial as Record<string, unknown> | undefined
  if (!trial?.gemini_queda && !trial?.motor_2912 && !trial?.vidu_3112 && !trial?.ativar_vidu_3112) return response
  const { gemini_queda: _privado, motor_2912: _motor, vidu_3112: _vidu, ativar_vidu_3112: _ativo, ...publico } = trial
  return { ...response, kling4_trial: publico }
}
