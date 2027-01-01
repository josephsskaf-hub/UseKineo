// KINEO-COPIA-LIMPA-0712 — a cópia limpa do filme grátis (missão docs/semana-3/
// MISSAO-COPIA-LIMPA-NO-RENDER-0712.md; dono escolheu a opção A em 07/12: "Este filme, sem a marca" no Download).
//
// O filme grátis sai do Creatomate com UM elemento de texto a mais: a plaqueta 'usekineo.com/free' na trilha 9
// (lib/compose.ts, bloco `if (watermark)`). Esta parte é PURA (só node:crypto): tira esse elemento do RenderScript,
// assina o vínculo filme marcado → filme limpo e decide o caminho privado no bucket. A parte com rede e banco fica em
// lib/copiaLimpa0712Server.ts. O guardião (scripts/test-copia-limpa-no-render-0712.mjs) executa os dois.
//
// Chave: 'off' = nada roda, o compose e o status ficam iguais à main. 'internal' (passo 1 de LIGAR-OFERTA-0712) = só contas da casa
// (lib/internalAccounts). 'public' (passo 2 de LIGAR-OFERTA-0712) = todo filme grátis. Com COPIA_LIMPA_NA_HORA_0101 em 'off', a montagem volta a ser antecipada.
import { createHmac, timingSafeEqual } from 'node:crypto'

export type ModoCopiaLimpa0712 = 'off' | 'internal' | 'public'

/**
 * A chave. LIGAR-OFERTA-0712 passo 2 (CEO 07/12 17:21): 'public' = todo filme grátis elegível (após passo 1 provado no ar
 * em e195310d7). Reversão: voltar a 'off' ou 'internal' em um commit.
 */
export const COPIA_LIMPA_NO_RENDER_0712: ModoCopiaLimpa0712 = 'public'
export const COPIA_LIMPA_NA_HORA_0101: 'off' | 'on' = 'on'

export const MARCA_COPIA_LIMPA_0712 = 'KINEO-COPIA-LIMPA-0712'
/** Mesmo texto de `WATERMARK_TEXT` em lib/compose.ts (o guardião confere que os dois não se separam). */
export const TEXTO_DA_MARCA_0712 = 'usekineo.com/free'
/** Mesma trilha do elemento da marca em lib/compose.ts. */
export const TRILHA_DA_MARCA_0712 = 9
/** Bucket PRIVADO (criado com public:false). Nunca vira URL pública: só URL assinada curta. */
export const BUCKET_COPIA_LIMPA_0712 = 'copias-limpas'
/** Vida da URL assinada entregue a quem pagou. */
export const URL_ASSINADA_SEGUNDOS_0712 = 300

/** Evento assinado: o render limpo nasceu junto do marcado (session_id = render marcado). */
export const EVENTO_RENDER_LIMPO_0712 = 'copia_limpa_0712_render'
/** Evento: a cópia limpa foi copiada para o bucket privado (bytes e tempo). */
export const EVENTO_GUARDADA_0712 = 'copia_limpa_0712_guardada'
/** Evento assinado: a pessoa pediu ESTE filme limpo antes de pagar (a volta do Stripe acha o filme por aqui). */
export const EVENTO_PEDIDO_0712 = 'copia_limpa_0712_pedido'
/** Evento: URL assinada entregue a quem pagou. */
export const EVENTO_ENTREGUE_0712 = 'copia_limpa_0712_entregue'

const RENDER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Id de render do Creatomate (UUID). Qualquer outra coisa é recusada antes de virar caminho ou consulta. */
export function renderIdValido(v: unknown): v is string {
  return typeof v === 'string' && RENDER_ID.test(v)
}

/** A chave vale para esta conta? 'off' nunca; 'internal' só conta da casa; 'public' todas. */
export function copiaLimpaAtiva(modo: ModoCopiaLimpa0712, contaInterna: boolean): boolean {
  if (modo === 'public') return true
  if (modo === 'internal') return contaInterna === true
  return false
}

function ehElementoDaMarca(e: unknown): boolean {
  if (!e || typeof e !== 'object') return false
  const el = e as { type?: unknown; track?: unknown; text?: unknown }
  return el.type === 'text' && Number(el.track) === TRILHA_DA_MARCA_0712 && el.text === TEXTO_DA_MARCA_0712
}

function semMarcaEm(elements: unknown[]): { elements: unknown[]; removidos: number } {
  let removidos = 0
  const out: unknown[] = []
  for (const e of elements) {
    if (ehElementoDaMarca(e)) { removidos++; continue }
    if (e && typeof e === 'object' && Array.isArray((e as { elements?: unknown }).elements)) {
      const dentro = semMarcaEm((e as { elements: unknown[] }).elements)
      removidos += dentro.removidos
      out.push(dentro.removidos > 0 ? { ...(e as Record<string, unknown>), elements: dentro.elements } : e)
      continue
    }
    out.push(e)
  }
  return { elements: out, removidos }
}

/**
 * O RenderScript do filme SEM a plaqueta da marca: tudo o resto (cenas, voz, legenda, música, duração) é o MESMO
 * objeto que foi ao Creatomate. Não muda o original. null = não havia marca (nada a fazer).
 */
export function fonteSemMarca(source: unknown): { source: Record<string, unknown>; removidos: number } | null {
  if (!source || typeof source !== 'object') return null
  const els = (source as { elements?: unknown }).elements
  if (!Array.isArray(els)) return null
  const r = semMarcaEm(els)
  if (r.removidos === 0) return null
  return { source: { ...(source as Record<string, unknown>), elements: r.elements }, removidos: r.removidos }
}

/** HMAC-SHA256 das partes. null sem segredo (o chamador então não grava nada). */
export function assinar0712(secret: string | null | undefined, partes: readonly string[]): string | null {
  if (!secret) return null
  return createHmac('sha256', secret).update([MARCA_COPIA_LIMPA_0712, ...partes].join('|')).digest('hex')
}

export function conferirAssinatura0712(secret: string | null | undefined, partes: readonly string[], assinatura: unknown): boolean {
  const esperada = assinar0712(secret, partes)
  if (!esperada || typeof assinatura !== 'string' || assinatura.length !== esperada.length) return false
  try {
    return timingSafeEqual(Buffer.from(esperada, 'utf8'), Buffer.from(assinatura, 'utf8'))
  } catch {
    return false
  }
}

/** Caminho no bucket privado: pasta do dono + nome que só o servidor sabe calcular (HMAC). null sem segredo. */
export function caminhoPrivado0712(secret: string | null | undefined, userId: string, renderMarcado: string): string | null {
  const h = assinar0712(secret, ['caminho', userId, renderMarcado])
  if (!h || !userId || !renderIdValido(renderMarcado)) return null
  return `${userId}/${h.slice(0, 40)}.mp4`
}

/** Metadados do EVENTO_RENDER_LIMPO_0712. null sem segredo ou com id inválido (não grava). */
export function metadadosDoRenderLimpo(a: {
  secret: string | null | undefined
  userId: string
  renderMarcado: string
  renderLimpo: string
  modo: ModoCopiaLimpa0712
  envioMs?: number | null
  removidos?: number
}): Record<string, unknown> | null {
  if (!renderIdValido(a.renderMarcado) || !renderIdValido(a.renderLimpo)) return null
  const assinatura = assinar0712(a.secret, ['render', a.userId, a.renderMarcado, a.renderLimpo])
  if (!assinatura) return null
  return {
    marca: MARCA_COPIA_LIMPA_0712,
    render_marcado: a.renderMarcado,
    render_limpo: a.renderLimpo,
    modo: a.modo,
    envio_ms: typeof a.envioMs === 'number' ? a.envioMs : null,
    removidos: typeof a.removidos === 'number' ? a.removidos : null,
    assinatura,
  }
}

/** O render limpo deste filme, só se a linha for do dono e a assinatura bater (o navegador também escreve em `events`). */
export function lerVinculo0712(secret: string | null | undefined, userId: string, renderMarcado: string, metadata: unknown): { renderLimpo: string } | null {
  if (!metadata || typeof metadata !== 'object') return null
  const m = metadata as Record<string, unknown>
  if (m.render_marcado !== renderMarcado || !renderIdValido(m.render_limpo)) return null
  if (!conferirAssinatura0712(secret, ['render', userId, renderMarcado, m.render_limpo], m.assinatura)) return null
  return { renderLimpo: m.render_limpo }
}

export function metadadosDoPedido(secret: string | null | undefined, userId: string, renderMarcado: string): Record<string, unknown> | null {
  if (!renderIdValido(renderMarcado)) return null
  const assinatura = assinar0712(secret, ['pedido', userId, renderMarcado])
  return assinatura ? { marca: MARCA_COPIA_LIMPA_0712, render_marcado: renderMarcado, assinatura } : null
}

export function lerPedido0712(secret: string | null | undefined, userId: string, metadata: unknown): string | null {
  if (!metadata || typeof metadata !== 'object') return null
  const m = metadata as Record<string, unknown>
  if (!renderIdValido(m.render_marcado)) return null
  return conferirAssinatura0712(secret, ['pedido', userId, m.render_marcado], m.assinatura) ? m.render_marcado : null
}

/**
 * O que o POST responde, a partir dos fatos já lidos no servidor. Pura: o guardião prova a ordem das travas.
 *   desligada → 404 · sem_copia (filme não é da conta, ou não é grátis, ou nasceu antes da chave) → 404
 *   pagar (o webhook ainda não marcou a conta como paga) → 402 · pendente (render limpo não terminou) → 202
 *   entregar → 200 com URL assinada curta.
 */
export type DecisaoDoPost0712 = 'desligada' | 'sem_copia' | 'pagar' | 'pendente' | 'entregar'
export function decidirPost0712(f: { ativa: boolean; vinculo: boolean; pago: boolean; guardada: boolean }): DecisaoDoPost0712 {
  if (!f.ativa) return 'desligada'
  if (!f.vinculo) return 'sem_copia'
  if (!f.pago) return 'pagar'
  if (!f.guardada) return 'pendente'
  return 'entregar'
}

// ── Ajuste de encaixe (CEO 07/12 14:15): contrato da TELA por video_id, recibo por dono + filme + sessão Stripe ────────

/** Recibo pago, escrito pelo webhook: dono + filme + sessão Stripe (session_id da tabela = video_id; a sessão vai no metadata). */
export const EVENTO_RECIBO_0712 = 'copia_limpa_0712_recibo'
/** Trava por filme da reexportação (id determinístico em `events`): duas voltas juntas não pagam dois renders. */
export const EVENTO_REEXPORT_TRAVA_0712 = 'copia_limpa_0712_reexport_trava'

export type EstadoDaCopia0712 = 'stored' | 'reexport' | 'unavailable'

/** O que a tela recebe por filme. Pura; erro de leitura NÃO chega aqui (a rota responde 503). Falha fechada. */
export function estadoDaCopia0712(f: {
  ativa: boolean
  guardada: boolean
  vinculo: boolean
  renderLimpo: 'vivo' | 'falhou' | 'sem'
  reexportavel: boolean
}): EstadoDaCopia0712 {
  if (!f.ativa) return 'unavailable'
  if (f.vinculo && (f.guardada || f.renderLimpo === 'vivo')) return 'stored'
  if (f.reexportavel) return 'reexport'
  return 'unavailable'
}

/** checkout_ready: a chave liga o checkout (vínculo dono/filme revalidado) e o webhook (recibo); só para filme entregável. */
export function checkoutPronto0712(ativa: boolean, estado: EstadoDaCopia0712): boolean {
  return ativa && estado !== 'unavailable'
}

/**
 * Mídia que continua viva: o NOSSO storage público e os arquivos do nosso site (os efeitos /sfx). A URL da fal e a do
 * Creatomate expiram: filme com uma delas não é reexportável (medido 07/12: 141 de 141 RenderScripts de 14 dias têm clipe
 * na fal, logo hoje nenhum filme antigo sai como 'reexport').
 */
export function midiaDuravel0712(url: unknown, origens: { supabaseUrl: string | null | undefined; appUrl: string | null | undefined }): boolean {
  if (typeof url !== 'string' || !origens.supabaseUrl) return false
  try {
    const u = new URL(url)
    if (u.protocol !== 'https:') return false
    if (u.host === new URL(origens.supabaseUrl).host && u.pathname.startsWith('/storage/v1/object/public/')) return true
    return !!origens.appUrl && u.host === new URL(origens.appUrl).host
  } catch {
    return false
  }
}

/** Metadados que o checkout põe na sessão (e na assinatura): o par dono/filme/render, assinado pelo servidor. */
export function metadadosDoCheckout0712(secret: string | null | undefined, userId: string, videoId: string, renderId: string): Record<string, string> | null {
  if (!renderIdValido(videoId) || !renderIdValido(renderId) || !userId) return null
  const assinatura = assinar0712(secret, ['checkout', userId, videoId, renderId])
  return assinatura ? { clean_copy_video_id: videoId, clean_copy_render_id: renderId, clean_copy_sig: assinatura } : null
}

/** O par da sessão Stripe, só se a assinatura bater com o DONO da sessão (supabase_user_id que o checkout gravou). */
export function lerCheckout0712(secret: string | null | undefined, metadata: unknown): { userId: string; videoId: string; renderId: string } | null {
  if (!metadata || typeof metadata !== 'object') return null
  const m = metadata as Record<string, unknown>
  const userId = m.supabase_user_id, videoId = m.clean_copy_video_id, renderId = m.clean_copy_render_id
  if (typeof userId !== 'string' || !userId || !renderIdValido(videoId) || !renderIdValido(renderId)) return null
  return conferirAssinatura0712(secret, ['checkout', userId, videoId, renderId], m.clean_copy_sig) ? { userId, videoId, renderId } : null
}

export function metadadosDoRecibo0712(secret: string | null | undefined, r: { userId: string; videoId: string; renderId: string; stripeSessionId: string }): Record<string, unknown> | null {
  if (!r.stripeSessionId || !renderIdValido(r.videoId) || !renderIdValido(r.renderId)) return null
  const assinatura = assinar0712(secret, ['recibo', r.userId, r.videoId, r.renderId, r.stripeSessionId])
  return assinatura ? { marca: MARCA_COPIA_LIMPA_0712, video_id: r.videoId, render_id: r.renderId, stripe_session_id: r.stripeSessionId, assinatura } : null
}

/** O filme que ESTA sessão Stripe pagou para ESTA conta. Outra sessão, outra conta ou linha forjada = null. */
export function lerRecibo0712(secret: string | null | undefined, userId: string, stripeSessionId: string, metadata: unknown): { videoId: string; renderId: string } | null {
  if (!metadata || typeof metadata !== 'object' || !stripeSessionId) return null
  const m = metadata as Record<string, unknown>
  if (m.stripe_session_id !== stripeSessionId || !renderIdValido(m.video_id) || !renderIdValido(m.render_id)) return null
  return conferirAssinatura0712(secret, ['recibo', userId, m.video_id, m.render_id, stripeSessionId], m.assinatura) ? { videoId: m.video_id, renderId: m.render_id } : null
}

/** Id determinístico (UUID v4 de forma) da trava de reexportação de um filme. */
export function idDaTrava0712(secret: string | null | undefined, userId: string, renderId: string): string | null {
  const h = assinar0712(secret, ['trava', userId, renderId])
  if (!h) return null
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`
}
