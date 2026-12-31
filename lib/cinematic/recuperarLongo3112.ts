import { RESERVA_VIDU_3112, custoVidu3112, dadosVidu3112, ehVidu3112, traduzirVidu3112, type MarcaVidu } from './reservaVidu3112'
import { cancelarReservaUmaVez3112 } from './prazoVidu3112'
import { recusaDeConteudo } from './recusaDoMotor2812'
import { HOLLYWOOD_SCENE_RETRIED_EVENT } from '../stuckScene'
import { authorizeCinematicCompletedUrls, authorizeCinematicTerminalFailures, loadVerifiedCinematicClaim,
  retargetCinematicRequestId, type CinematicClaim } from './claim'
import { acquireSceneRetryMutex, releaseSceneRetryMutex } from './sceneRetry'
import { CENA_RETRY_EVENT, classificarFalhaDeCena, type FalhaDeCena } from './sceneRetryPolicy'
import { destino3112, historico3112, longo3112, prazoLongo3112, type Passo3112 } from './longoNaoCai3112'
import { reservarLongo3112, id3112, type Identidade3112 } from './tetoLongo3112'
import { FalQueueSubmitError, submitFalQueueOnce } from '../falQueue'
import { alertFalExhausted, looksExhausted } from '../falAlert'

const path = '/api/cinematic-clip-status'
type Evento = { created_at: string; metadata: Record<string, unknown> }
type PassoEvento = 'vidu' | 'omni_2' | 'kling' | 'omni_3' | 'teto' | 'devolveu'
const limiteTetoMs = 900_000
const esperaTeto = [60_000, 120_000, 180_000]

// Um GET que falha mais tarde não apaga uma queda já provada. Exige tanto o par
// assinado quanto a classe do servidor. Uma cena que só estourou o relógio não serve.
export async function lembrarQueda3112(a: Identidade3112, c: CinematicClaim, atuais: FalhaDeCena[]) {
  const jobs = c.response?.terminal_failed_jobs
  if (!longo3112(c.response) || !Array.isArray(jobs)) return []
  const faltam = jobs.filter(j => !atuais.some(f => f.requestId === j.requestId))
  if (!faltam.length) return []
  const q = await a.db.from('events').select('metadata').eq('user_id', a.userId)
    .eq('session_id', a.generationId).eq('name', CENA_RETRY_EVENT).limit(500)
  if (q.error || !q.data) return []
  return faltam.flatMap(({ requestId, model }): FalhaDeCena[] => {
    const index = c.falRequestIds.indexOf(requestId)
    const obs = q.data.find(x => x.metadata?.fase === 'observada' && x.metadata.classe === 'retentavel' &&
      x.metadata.old_request_id === requestId && x.metadata.scene_index === index && x.metadata.model === model)
    return obs && index >= 0 && !c.authorizedCompletedUrls[index] && c.falModels[index] === model
      ? [{ index, requestId, model, http: obs.metadata.http ?? null, message: 'temporarily unavailable' }] : []
  })
}

async function evento(a: Identidade3112, f: FalhaDeCena, passo: PassoEvento, espera: number) {
  try {
    await a.db.from('events').insert({ id: id3112(a, f.index, passo, f.requestId), name: 'longo_nao_cai_3112',
      user_id: a.userId, session_id: a.generationId, path,
      metadata: { bloco: f.index, passo, esperou_ms: Math.max(0, espera), http: f.http } })
  } catch { /* diagnóstico */ }
}

export async function devolveu3112(a: Identidade3112, c: CinematicClaim) {
  try {
    const { data } = await a.db.from('events').select('created_at,metadata').eq('user_id', a.userId)
      .eq('session_id', a.generationId).eq('name', CENA_RETRY_EVENT).limit(500)
    for (const [index, requestId] of c.falRequestIds.entries()) {
      if (!requestId || c.authorizedCompletedUrls[index]) continue
      const obs = data?.find(x => x.metadata?.fase === 'observada' && x.metadata.old_request_id === requestId)
      // Prazo do bloco ou perda do recibo. O mesmo id preserva um desfecho já registrado.
      if (ehVidu3112(c.falModels[index])) {
        const v = marcaBloco3112(c, index)
        if (v) await medirBloco3112(a, { ...v, fim: obs?.metadata.classe === 'conteudo' ? 'conteudo' : 'falha_tecnica',
          motivo: obs ? 'falha' : 'prazo' })
      }
      await evento(a, { index, requestId, model: c.falModels[index], http: obs?.metadata?.http ?? null },
        'devolveu', obs ? Date.now() - Date.parse(obs.created_at) : 0)
    }
  } catch { /* o finalizador já concluiu */ }
}

function plano(c: CinematicClaim, f: FalhaDeCena, eventos: Evento[], onda: boolean, now: number, prontos: number) {
  const h = historico3112(c, f.index), ultimo = h[h.length - 1]?.passo
  const achar = (fase: string) => eventos.find(e => e.metadata.scene_index === f.index &&
    e.metadata.old_request_id === f.requestId && e.metadata.fase === fase)
  const obs = achar('observada'), recusado = achar('recusado_3112')
  const desde = Math.max(0, now - Date.parse((recusado ?? obs)?.created_at ?? ''))
  const classe = classificarFalhaDeCena(f)
  const proximo = (passo: Passo3112, espera: number) => ({ f, passo, desde, espera, alvo: destino3112(c, f.index, passo) })
  if (ehVidu3112(f.model)) {
    if (classe === 'saldo' || recusado || achar('teto_3112')) return null
    return { ...proximo('kling', 0), desde: 0 }
  }
  if (ultimo === 'omni_3' || ultimo === 'teto_3' || classe === 'saldo') return null
  if (recusado || ultimo === 'kling' && (classe === 'retentavel' || classe === 'conteudo')) {
    const volta = proximo('omni_3', 60_000)
    const http = recusado?.metadata.http
    return typeof http === 'number' ? { ...volta, f: { ...f, http } } : volta
  }
  // Recusa e falha sem motivo continuam com a única tentativa antiga, só com vizinho pronto.
  if (classe !== 'retentavel') return !h.length && prontos ? {
    ...proximo('omni_2', 60_000), desde: now - Date.parse(c.startedAt),
  } : null
  if (!h.length && !onda) return proximo('omni_2', 25_000)
  if (!achar('teto_3112') && !String(ultimo).startsWith('teto_')) {
    const k = proximo('kling', 0)
    if (RESERVA_VIDU_3112 !== 'off' && k.alvo && c.response?.ativar_vidu_3112 === true && !achar('vidu_recusado')) {
      const v = proximo('vidu', 0)
      if (v.alvo) return v
    }
    if (k.alvo) return k
  }
  const numero = ultimo === 'teto_1' ? 1 : ultimo === 'teto_2' ? 2 : 0
  const p = proximo((['teto_1', 'teto_2', 'teto_3'] as const)[numero], esperaTeto[numero])
  return now - Date.parse(c.startedAt) >= limiteTetoMs ? null : p
}

export async function recuperarLongo3112(a: Identidade3112, nascimento: CinematicClaim, falhas: FalhaDeCena[],
  prontas: Array<{ requestId: string; model: string; url: string }>, agora: number) {
  let claim = nascimento, reenviadas = 0
  const fim = (segurar: boolean) => ({ claim, reenviadas, segurar })
  if (claim.response?.prazo_longo_3112 || agora >= prazoLongo3112(claim)) return fim(false)
  const f0 = falhas[0]
  // O mesmo mutex do compose e do estorno. Uma rodada inteira cabe sob este dono.
  const lock = await acquireSceneRetryMutex({ ...a, quality: claim.quality, cost: claim.creditCost,
    sceneIndex: f0.index, oldRequestId: f0.requestId, model: String(claim.response?.fal_model) })
  if (lock.kind !== 'acquired') return fim(true)
  try {
    const atual = await loadVerifiedCinematicClaim(a)
    if (!atual.ok || !atual.claim || atual.claim.status !== 'settled' ||
        atual.claim.falRequestIds.some((id, i) => id !== claim.falRequestIds[i]) ||
        falhas.some(f => atual.claim!.authorizedCompletedUrls[f.index] || atual.claim!.falModels[f.index] !== f.model)) return fim(true)
    if (prontas.length && !(await authorizeCinematicCompletedUrls({ ...a, completed: prontas })).ok) return fim(true)
    const provas = await authorizeCinematicTerminalFailures({ ...a, failed: falhas.map(({ requestId, model }) => ({ requestId, model })) })
    if (!provas.ok) return fim(true)
    claim = provas.claim
    const q = await a.db.from('events').select('created_at,metadata').eq('user_id', a.userId)
      .eq('session_id', a.generationId).eq('name', CENA_RETRY_EVENT).limit(500)
    if (q.error || !q.data || q.data.length >= 500) return fim(true)
    const eventos: Evento[] = q.data
    const ativo = (e: Evento) => claim.falRequestIds[Number(e.metadata.scene_index)] === e.metadata.old_request_id
    // Um envio marcado sem troca de ID pode estar vivo. Só uma recusa explícita do Kling abre a volta.
    const semRecibo = eventos.find(e => ativo(e) && (e.metadata.fase === 'tentativa' ||
        e.metadata.fase === 'envio_3112' && !eventos.some(x => x.metadata.old_request_id === e.metadata.old_request_id &&
          (x.metadata.fase === 'recusado_3112' && e.metadata.passo === 'kling' || x.metadata.fase === 'vidu_recusado' && e.metadata.passo === 'vidu'))))
    if (semRecibo) return fim(claim.response?.ativar_vidu_3112 === true &&
      agora < prazoLongo3112(claim, [semRecibo.metadata.old_request_id]))
    const onda = eventos.some(e => e.metadata.fase === 'observada' && e.metadata.classe === 'retentavel' &&
      historico3112(claim, Number(e.metadata.scene_index)).some(x => x.new_request_id === e.metadata.old_request_id))
    const planos = falhas.map(f => plano(claim, f, eventos, onda, agora, claim.authorizedCompletedUrls.filter(Boolean).length))
    if (planos.some(p => !p?.alvo)) return fim(false)
    // O primeiro evento pode estar alguns ms à frente do relógio desta consulta.
    // Nunca envie antes da hora, nem fique comprando blocos se o filme já é irrecuperável.
    const marcar = async (f: FalhaDeCena, fase: string, passo: Passo3112, http?: number, conteudo = false) => {
      const r = await a.db.from('events').insert({ id: id3112(a, f.index, fase + passo, f.requestId),
        user_id: a.userId, session_id: a.generationId, path, name: CENA_RETRY_EVENT,
        metadata: { fase, passo, ...(conteudo && { conteudo }), ...(http && { http }), scene_index: f.index, old_request_id: f.requestId } })
      return !r.error
    }
    for (const p of planos) {
      if (!p?.alvo || !Number.isFinite(p.desde) || p.desde < p.espera) continue
      const { f, passo, alvo, desde } = p
      const recusouVidu = eventos.find(e => e.metadata.fase === 'vidu_recusado' && e.metadata.old_request_id === f.requestId)
      const limite = prazoLongo3112(claim, passo === 'vidu' || recusouVidu ? [f.requestId] : [])
      if (Date.now() >= limite) return fim(false)
      const anterior = marcaBloco3112(claim, f.index)
      const segundos = Number(alvo.input.duration)
      if (passo === 'kling' && !await reservarLongo3112(a, f.index, segundos) ||
          passo === 'vidu' && !await reservarLongo3112(a, f.index, segundos, true)) {
        if (recusouVidu) return fim(false)
        if (anterior && ehVidu3112(f.model)) {
          await medirBloco3112(a, { ...anterior, fim: 'falha_tecnica', motivo: 'teto' })
          return fim(false)
        }
        if (!await marcar(f, 'teto_3112', passo)) return fim(true)
        await evento(a, f, 'teto', desde)
        continue
      }
      if (passo.startsWith('teto_') && Date.now() - Date.parse(claim.startedAt) >= limiteTetoMs) return fim(reenviadas > 0)
      const antes = await loadVerifiedCinematicClaim(a)
      if (!antes.ok || !antes.claim || antes.claim.authority !== claim.authority ||
          !await marcar(f, 'envio_3112', passo)) return fim(true)
      await evento(a, f, passo === 'vidu' || passo === 'kling' || passo === 'omni_2' ? passo : 'omni_3', desde)
      const h = historico3112(claim, f.index)
      const entrada = Array.isArray(claim.response?.scene_fal_inputs) && claim.response.scene_fal_inputs[f.index]
      const traducao = claim.response?.ativar_vidu_3112 === true ? traduzirVidu3112(entrada) : null
      const conteudo = recusaDeConteudo({ error_type: f.errorType, message: f.message }, f.http)
      const recusaKling = f.model.startsWith('kling/v4/') && conteudo || eventos.some(e =>
        e.metadata.fase === 'recusado_3112' && e.metadata.old_request_id === f.requestId && e.metadata.conteudo === true)
      const marca: MarcaVidu | undefined = claim.response?.ativar_vidu_3112 === true && (passo === 'vidu' || passo === 'kling')
        ? custoVidu3112({ ...anterior, caminho: anterior?.caminho ?? 'bloco', bloco: f.index, segundos,
          inicio: anterior?.inicio ?? agora, omni: anterior?.omni ?? h.length + 1,
          ...((ehVidu3112(f.model) && conteudo || recusouVidu?.metadata.conteudo === true) && { recusaVidu: true }),
          vidu: passo === 'vidu' || !!anterior?.vidu, kling: passo === 'kling',
          ...(passo === 'kling' && { fim: 'falha_tecnica' as const, motivo: anterior || !traducao ? 'falha' : traducao.ok ? 'recusado' : traducao.motivo }) }) : undefined
      if (Date.now() >= limite) return fim(false)
      let novo: string
      try {
        novo = await submitFalQueueOnce(alvo.model, alvo.input, undefined, AbortSignal.timeout(15_000))
      } catch (e) {
        if (marca && passo === 'kling') {
          const recusado = e instanceof FalQueueSubmitError && !e.ambiguous
          await medirBloco3112(a, custoVidu3112({ ...marca, kling: !recusado }))
        }
        if (marca && passo === 'vidu') {
          const recusa = e instanceof FalQueueSubmitError && !e.ambiguous
          const conteudo = recusa && recusaDeConteudo(e.providerBody, e.status)
          if (recusa && !looksExhausted(e) && await marcar(f, 'vidu_recusado', passo, e.status ?? undefined, conteudo)) continue
          await medirBloco3112(a, custoVidu3112({ ...marca, vidu: !recusa, fim: conteudo ? 'conteudo' : 'falha_tecnica' }))
        }
        if (claim.response?.ativar_vidu_3112 && (!(e instanceof FalQueueSubmitError) || e.ambiguous))
          return fim(Date.now() < prazoLongo3112(claim, [f.requestId]))
        if (e instanceof FalQueueSubmitError && !e.ambiguous) {
          if (looksExhausted(e)) await alertFalExhausted({ source: 'retry_scene', engine: alvo.model, userId: a.userId, generationId: a.generationId })
          else if (passo === 'kling' && e.status && ![401,402,403].includes(e.status) && await marcar(f, 'recusado_3112', passo, e.status, recusaDeConteudo(e.providerBody, e.status))) continue
        }
        return fim(reenviadas > 0)
      }
      if (marca && passo === 'kling') await medirBloco3112(a, marca)
      const trocar = () => retargetCinematicRequestId({ ...a, index: f.index, oldRequestId: f.requestId,
        model: f.model, newRequestId: novo, passo3112: passo,
        vidu3112: passo === 'omni_3' && anterior && recusaKling ? { ...anterior, recusaKling } : marca })
      let trocado = await trocar()
      if (!trocado.ok) trocado = await trocar()
      if (!trocado.ok) {
        if (marca) {
          const atual = await loadVerifiedCinematicClaim(a)
          if (atual.ok && atual.claim && !atual.claim.falRequestIds.includes(novo))
            await cancelarReservaUmaVez3112(a, novo, passo === 'vidu', false).catch(() => false)
        }
        return fim(true)
      }
      claim = trocado.claim
      reenviadas++
      // lastSceneRetryAt reinicia o relógio de cena presa inclusive para o último Omni.
      await a.db.from('events').insert({ name: HOLLYWOOD_SCENE_RETRIED_EVENT, user_id: a.userId, session_id: a.generationId,
        path, metadata: { scene_index: f.index, old_request_id: f.requestId, new_request_id: novo, model: alvo.model, family: 'longo_3112' } })
    }
    return fim(true)
  } finally {
    await releaseSceneRetryMutex(a, lock.mutex)
  }
}

function marcaBloco3112(c: CinematicClaim, i: number): MarcaVidu | undefined {
  const h = historico3112(c, i)
  return h[h.length - 1]?.vidu_3112 ?? (Array.isArray(c.response?.vidu_blocos_3112) ? c.response.vidu_blocos_3112[i] : undefined)
}
export async function medirBloco3112(a: Identidade3112, v: MarcaVidu) {
  try {
    await a.db.from('events').insert({ id: id3112(a, v.bloco!, 'reserva_vidu_3112'), name: 'reserva_vidu_3112',
      user_id: a.userId, session_id: a.generationId, path,
      metadata: { generation_id: a.generationId, ...dadosVidu3112(v, Date.now()) } })
  } catch { /* o resultado assinado continua valendo */ }
}
export async function prontosVidu3112(a: Identidade3112, c: CinematicClaim, prontos: { requestId: string }[]) {
  for (const p of prontos) {
    const i = c.falRequestIds.indexOf(p.requestId)
    const v = marcaBloco3112(c, i)
    if (v && ehVidu3112(c.falModels[i]) && !c.authorizedCompletedUrls[i]) await medirBloco3112(a, { ...v, fim: 'ok' })
  }
}
