import { RESERVA_VIDU_3112, ehVidu3112, traduzirVidu3112 } from './reservaVidu3112'
import { filmeEmBlocos2612, pedidoDoBloco2612 } from './blocoPerdido2612'
import { BLOCO_GEMINI_2612 } from '../classicSceneRetry'
import type { CinematicClaim } from './claim'

export const LONGO_NAO_CAI_3112: 'public' | 'off' = 'public'
export type Passo3112 = 'omni_2' | 'vidu' | 'kling' | 'omni_3' | 'teto_1' | 'teto_2' | 'teto_3'
export type Pedido3112 = { model: string; input: Record<string, unknown> }

export function longo3112(r: CinematicClaim['response']) {
  const marca = r?.omni_multibloco_0612 as { via?: string } | undefined
  return LONGO_NAO_CAI_3112 === 'public' && filmeEmBlocos2612(r) && !!r &&
    !r.estrela_sobretaxa_cr && !r.fala_longa_2412 && !r.kling4_trial && !r.kling4_paid && !r.fala_exigida_2412 &&
    marca?.via !== 'assinante_15s_fala_longa_0712' && r.narrado_3112 !== false &&
    (r.duration === undefined || Number(r.duration) > 15) && r.submission_uncertain !== true
}

export function prazoLongo3112(c: CinematicClaim, incertos: unknown[] = []) {
  if (RESERVA_VIDU_3112 === 'off' || !c.response?.ativar_vidu_3112 || !longo3112(c.response)) return Infinity
  const envios = c.response.envios_blocos_3112
  const iniciais = c.response.vidu_blocos_3112
  const inicio = c.falRequestIds.map((_, i) => Array.isArray(envios) && Number.isFinite(envios[i])
    ? Number(envios[i]) : Date.parse(c.startedAt))
  let limite = Math.min(...inicio) + 20 * 60_000
  c.falRequestIds.forEach((id, i) => {
    if (!c.authorizedCompletedUrls[i] && (ehVidu3112(c.falModels[i]) || incertos.includes(id) ||
        Array.isArray(iniciais) && iniciais[i]?.vidu || historico3112(c, i).some(h => h.vidu_3112?.vidu)))
      limite = Math.min(limite, inicio[i] + 12 * 60_000)
  })
  return limite
}

export function historico3112(c: CinematicClaim, index: number) {
  const h = c.response?.scene_retry_replacements
  return Array.isArray(h) ? h.filter(x => x?.index === index) : []
}

// Os dois sentidos só aceitam o pedido do próprio bloco, já coberto pelo HMAC.
// O Omni original fica no histórico apenas quando a posição muda de motor.
export function destino3112(c: CinematicClaim, index: number, passo: Passo3112): Pedido3112 | null {
  const r = c.response, model = c.falModels[index]
  if (!r || !longo3112(r) || c.status !== 'settled' || c.authorizedCompletedUrls[index] ||
      !c.falRequestIds[index] || !Array.isArray(r.terminal_failed_jobs) ||
      !r.terminal_failed_jobs.some(x => x.requestId === c.falRequestIds[index] && x.model === model)) return null
  const h = historico3112(c, index), last = h[h.length - 1]
  if (last?.passo === 'kling') {
    const omni = last.omni
    return passo === 'omni_3' && model === last.destino && BLOCO_GEMINI_2612.has(omni?.model) && omni.input ? omni : null
  }
  const aposVidu = ehVidu3112(model) && r.ativar_vidu_3112 === true && (last?.passo === 'vidu' || !last)
  if (aposVidu ? passo !== 'kling' : !BLOCO_GEMINI_2612.has(model)) return null
  const omni = aposVidu && Array.isArray(r.scene_fal_inputs) ? { input: r.scene_fal_inputs[index] } : pedidoDoBloco2612(r, index, model)
  if (!omni) return null
  if (passo === 'vidu' && r.ativar_vidu_3112 === true && !h.some(x => x.passo === 'vidu')) {
    const t = traduzirVidu3112(omni.input)
    return t.ok && Number(omni.input.duration) <= 15 ? t.pedido : null
  }
  if (passo === 'vidu') return null
  if (passo === 'kling') {
    const k = Array.isArray(r.reservas_3112) ? r.reservas_3112[index] : null
    return k && /^kling\/v4\/(text|image|reference)-to-video$/.test(k.model) &&
      k.input?.generate_audio === false && k.input.duration === Number(omni.input.duration) &&
      k.input.duration >= 3 && k.input.duration <= 15 && Array.isArray(k.input.multi_prompt) &&
      k.input.multi_prompt.length > 0 && !h.some(x => x.passo === 'kling') ? k : null
  }
  return { model, input: omni.input }
}
