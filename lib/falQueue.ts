import { filaComAviso3112 } from '@/lib/cinematic/filaComAviso3112'
import { retiredVideoModel } from './cinematic/newFilmPolicy'
import { FAL_SUBMIT_RATE_LIMIT, rateLimitWaitMs, sleep } from '@/lib/rateLimit'
import { entradaSemConviteDeLetreiro } from '@/lib/semConviteDeLetreiro' // KINEO-H3-LETREIRO-0611
import { veoDesligado } from '@/lib/veoDesligado' // KINEO-VEO-DESLIGA-1711
import { vestirPedidoAoMotor } from '@/lib/safety/nudityPolicy' // KINEO-FILTRO-NUDEZ-3011

/**
 * A paid Fal queue submission must be sent exactly once. The SDK may retry
 * POSTs after a transport/gateway failure even though Fal accepted the first
 * request, which can create duplicate billable jobs. This helper deliberately
 * performs one raw POST and tells durable callers whether a failure is
 * ambiguous (the job may exist) or an explicit rejection (safe to close).
 */
export class FalQueueSubmitError extends Error {
  readonly ambiguous: boolean
  readonly status: number | null
  readonly providerBody: unknown

  constructor(message: string, options: {
    ambiguous: boolean
    status?: number | null
    providerBody?: unknown
    cause?: unknown
  }) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause })
    this.name = 'FalQueueSubmitError'
    this.ambiguous = options.ambiguous
    this.status = options.status ?? null
    this.providerBody = options.providerBody
  }
}

/**
 * KINEO-353A.1 — ESTE MÓDULO É O DONO ÚNICO DO RETRY.
 *
 * Antes existiam DOIS donos: aqui (429, com retry-after) e em `submitScene`
 * da rota, que repetia QUALQUER `null` depois de 800ms. Os dois se
 * multiplicavam, e pior: a camada de cima repetia 401, 403, 404 e 422 —
 * status que dizem "não" de forma definitiva. O retry de fora foi removido.
 *
 * `onPost` existe para o chamador CONTAR POSTs REAIS ao fornecedor. Sem isso
 * o `attempt_count` seria uma estimativa, e estimativa em telemetria de
 * incidente é como não ter telemetria. Parâmetro opcional: todos os
 * chamadores existentes seguem idênticos.
 */
export async function submitFalQueueOnce(
  model: string,
  input: Record<string, unknown>,
  onPost?: () => void,
  singleAttemptSignal?: AbortSignal,
  onAccepted?: (requestId: string) => void | Promise<void>,
): Promise<string> {
  // KINEO-VEO-DESLIGA-1711 — endereço do Veo depois de 17/11: recusa LOCAL e explícita (sem POST, nada enfileirado, nada cobrado).
  if (retiredVideoModel(model) && /video|recast|hailuo|\/h3/i.test(model)) {
    throw new FalQueueSubmitError('Video model retired', { ambiguous: false, status: 410 })
  }
  if (veoDesligado(model, Date.now())) {
    throw new FalQueueSubmitError(`veo_fal_desligado: ${model} was shut down by the provider on 2026-11-17`, { ambiguous: false, status: 410 })
  }
  const key = process.env.FAL_KEY
  if (!key) {
    throw new FalQueueSubmitError('FAL_KEY is not configured', { ambiguous: false })
  }

  // KINEO-CREDIT-STUCK-2026-08-08 — 429 é o ÚNICO status repetido aqui.
  // O contrato "exactly once" desta função continua intacto: 429 significa que
  // o fal recusou o pedido (nada foi enfileirado, nada foi cobrado), então o
  // POST seguinte não pode criar um job duplicado. Falha de transporte e 5xx
  // seguem AMBÍGUAS e NUNCA são repetidas — é o caso em que o fal pode ter
  // aceitado sem conseguir responder.
  //
  // ⚠️ O ORÇAMENTO AQUI É MÍNIMO POR CAUSA DE UMA RETENTATIVA QUE JÁ EXISTE
  // POR FORA: `submitScene` em app/api/generate-video-cinematic/route.ts repete
  // a submissão uma vez após 800ms quando o id volta null. As duas camadas se
  // multiplicam, e a rota tem `maxDuration = 60` com um caminho SERIAL de até 9
  // cenas — um teto generoso aqui viraria timeout de lambda com o débito vivo,
  // que é exatamente o defeito que este commit fecha. Ver FAL_SUBMIT_RATE_LIMIT.
  // KINEO-FILTRO-NUDEZ-3011 — todo pedido pago à fal passa por aqui: termo explícito de nudez sai do `prompt` e a cena de risco
  // (estátua, deusa, banho, praia…) ganha a frase de roupa. Prompt limpo sem risco = o MESMO objeto (lib/safety/nudityPolicy).
  const vestido = vestirPedidoAoMotor(input, model) // KINEO-FILTRO-NUDEZ-3011 — só modelo que desenha (imagem/vídeo); voz e áudio passam intactos
  if (vestido.relato) { input = vestido.input; console.warn(`[fal-queue] KINEO-FILTRO-NUDEZ-3011 model=${model} vestiu=${vestido.relato.vestiu} tirou=${vestido.relato.tirou.length}`) } // KINEO-FILTRO-NUDEZ-3011
  const policy = FAL_SUBMIT_RATE_LIMIT
  let attempt = 0
  let response: Response
  let raw = ''
  let payload: Record<string, unknown> = {}

  for (;;) {
    try {
      onPost?.() // KINEO-353A.1 — conta ANTES do POST: se a rede cair, o POST
                 // aconteceu do ponto de vista do fornecedor e precisa contar.
      response = await fetch(filaComAviso3112(`https://queue.fal.run/${model}`), {
        method: 'POST',
        headers: {
          Authorization: `Key ${key}`,
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        ...(singleAttemptSignal && { signal: singleAttemptSignal }),
        body: JSON.stringify(entradaSemConviteDeLetreiro(model, input)), // KINEO-H3-LETREIRO-0611
        cache: 'no-store',
      })
    } catch (error) {
      throw new FalQueueSubmitError('Fal queue submit transport failed', {
        ambiguous: true,
        cause: error,
      })
    }

    raw = await response.text().catch(() => '')
    payload = {}
    try {
      payload = raw ? JSON.parse(raw) as Record<string, unknown> : {}
    } catch {
      payload = {}
    }

    if (singleAttemptSignal || response.status !== 429 || attempt >= policy.retries) break

    attempt += 1
    const waitMs = rateLimitWaitMs(policy, attempt, response.headers.get('retry-after'))
    console.warn(
      `[fal/queue] 429 em ${model} — tentativa ${attempt}/${policy.retries} em ${waitMs}ms ` +
      '(rate limit e transiente; o pedido NAO foi enfileirado)',
    )
    await sleep(waitMs)
  }

  if (!response.ok) {
    const detail = typeof payload.detail === 'string'
      ? payload.detail
      : typeof payload.error === 'string'
        ? payload.error
        : raw.slice(0, 300)
    const ambiguous = response.status === 408 || response.status >= 500
    throw new FalQueueSubmitError(
      `Fal queue rejected submit (${response.status})${detail ? `: ${detail}` : ''}`,
      {
        ambiguous,
        status: response.status,
        providerBody: payload,
      },
    )
  }

  const requestId = typeof payload.request_id === 'string' ? payload.request_id.trim() : ''
  if (!requestId) {
    throw new FalQueueSubmitError('Fal queue response had no request id', {
      ambiguous: true,
      status: response.status,
      providerBody: payload,
    })
  }
  // Uma cobrança por ID aceito, antes do primeiro poll. Não repetir o POST se o registro falhar.
  if (onAccepted) {
    try { await onAccepted(requestId) } catch { console.warn('[fal] receipt unavailable') }
  }
  return requestId
}
