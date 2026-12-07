// KINEO-COPIA-LIMPA-0712 — a cópia limpa do filme grátis, guardada no render (missão docs/semana-3/
// MISSAO-COPIA-LIMPA-NO-RENDER-0712.md; dono escolheu a opção A em 07/12: "Este filme, sem a marca" no Download).
//
// O filme grátis sai do Creatomate com UM elemento de texto a mais: a plaqueta 'usekineo.com/free' na trilha 9
// (lib/compose.ts, bloco `if (watermark)`). Esta parte é PURA (só node:crypto): tira esse elemento do RenderScript,
// assina o vínculo filme marcado → filme limpo e decide o caminho privado no bucket. A parte com rede e banco fica em
// lib/copiaLimpa0712Server.ts. O guardião (scripts/test-copia-limpa-no-render-0712.mjs) executa os dois.
//
// Chave: 'off' (entregue assim) = nada roda, o compose e o status ficam iguais à main. 'internal' = só contas da casa
// (lib/internalAccounts). 'public' = todo filme grátis. Ligar custa um 2º render do Creatomate por filme grátis.
import { createHmac, timingSafeEqual } from 'node:crypto'

export type ModoCopiaLimpa0712 = 'off' | 'internal' | 'public'

/** A chave. Entregue em 'off': só a CEO liga, depois da revisão (faixa 3, dinheiro). */
export const COPIA_LIMPA_NO_RENDER_0712: ModoCopiaLimpa0712 = 'off'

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
