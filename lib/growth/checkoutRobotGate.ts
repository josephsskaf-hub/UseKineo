// ═══ KINEO-CHECKOUT-ROBO-1510 — sessão da Stripe só nasce de clique de gente ═══════════════════════════════════════════
//
// O QUE ACONTECEU (banco, 15/10, só SELECT). O card "Pagamento 24h" do /admin mostrava 34 "chegaram ao pagamento" e 0
// pagaram. Das 36 aberturas de 30 h, 27 eram compra SEM conta com o mesmo retrato: session_id nulo (o navegador nunca
// rodou o nosso JS), ip_hash que NUNCA apareceu em outro evento além do próprio checkout_attempted/guest_started, ua_class
// "browser" (UA de Chrome), Creator mensal, e RAJADAS de 2–3 IPs diferentes para a MESMA campanha em 3–13 s
// (buy_creator_niche_luxury 19:16:42–47, niche_money 18:08:46–59, text_to_video_shorts 17:01:10–17…), varrendo um nicho
// depois do outro ao longo de horas. As 3 compras sem conta que eram gente tinham landing_session_started, clique no
// botão (buy_creator_cta_clicked / checkout_cta_clicked) e uma até viu a tela de "cancelou" da Stripe. Em 14 dias, 72
// aberturas sem conta sem rastro de navegador, 0 pagamentos — os 3 pagamentos do período foram de conta logada COM rastro.
//
// A CAUSA: o botão de compra é um <a href="/api/stripe/checkout?tier=basic&…"> e a rota cria a sessão da Stripe num GET.
// Robô que segue link (scanner de segurança, pré-visualizador, varredor de LLM com UA de Chrome) cria uma sessão a cada
// visita — e o rel="nofollow" que o botão já tinha não segura quem não respeita (o /api/ já é Disallow no robots.txt).
//
// GET anônimo direto exige marca do lançador e ativação do navegador. Sinais
// parciais abrem o mesmo formulário para qualquer visitante. A confirmação
// nativa usa POST na URL atual, inclusive quando JS ou Fetch Metadata faltam.
// KINEO-AVULSO-GARANTIA-2810 — "refazemos ou devolvemos" sob o botão de continuar (módulo puro, sem imports: cabe no edge).
import { APPEARANCE_BOOT } from '../ui/appearance'
import { FIRST_FILM_GUARANTEE } from './firstFilmGuarantee'

export const CHECKOUT_ROBOT_GATE_VERSION = 'checkout_robot_gate_v2' as const
export const CHECKOUT_GATE_PATH = '/api/stripe/checkout'
/** Marca de clique: o lançador põe na URL no momento do clique. */
export const CHECKOUT_CLICK_PARAM = 'kc'
export const CHECKOUT_CLICK_VALUE = '1'
export const CHECKOUT_GATE_VIEWED_EVENT = 'checkout_gate_viewed'
export const CHECKOUT_GATE_CONTINUED_EVENT = 'checkout_gate_continued'

export type CheckoutGateDecision =
  | { action: 'pass'; reason: 'other_path' | 'other_method' | 'signed_in' | 'prefetch' | 'activated_click' }
  | { action: 'gate'; reason: 'no_click_proof' }

type HeaderReader = { get(name: string): string | null }

/** Cookie de sessão do Supabase SSR (inteiro ou em pedaços .0/.1). O code-verifier do OAuth NÃO é sessão. */
export function hasSupabaseAuthCookie(cookieNames: readonly string[]): boolean {
  return cookieNames.some((n) => /^sb-[A-Za-z0-9]+-auth-token(?:\.\d+)?$/.test(n))
}

export function isDeclaredPrefetch(h: HeaderReader): boolean {
  const secPurpose = (h.get('sec-purpose') ?? '').toLowerCase()
  if (secPurpose.includes('prefetch') || secPurpose.includes('prerender')) return true
  const purpose = (h.get('purpose') ?? h.get('x-purpose') ?? '').toLowerCase()
  if (purpose === 'prefetch' || purpose === 'preview') return true
  if ((h.get('x-moz') ?? '').toLowerCase() === 'prefetch') return true
  if (h.get('next-router-prefetch') === '1') return true
  return false
}

export function decideCheckoutGate(input: {
  method: string
  pathname: string
  searchParams: URLSearchParams
  headers: HeaderReader
  cookieNames: readonly string[]
}): CheckoutGateDecision {
  if (input.pathname !== CHECKOUT_GATE_PATH) return { action: 'pass', reason: 'other_path' }
  const method = input.method.toUpperCase()
  if (method !== 'GET' && method !== 'HEAD') return { action: 'pass', reason: 'other_method' }
  if (hasSupabaseAuthCookie(input.cookieNames)) return { action: 'pass', reason: 'signed_in' }
  if (isDeclaredPrefetch(input.headers)) return { action: 'pass', reason: 'prefetch' }

  const clickMark = input.searchParams.get(CHECKOUT_CLICK_PARAM) === CHECKOUT_CLICK_VALUE
  const userActivation = (input.headers.get('sec-fetch-user') ?? '').trim() === '?1'
  if (method === 'GET' && clickMark && userActivation) return { action: 'pass', reason: 'activated_click' }
  return { action: 'gate', reason: 'no_click_proof' }
}

/**
 * Põe a marca de clique numa URL do checkout (relativa ou do mesmo site). Qualquer outra URL volta igual — a Stripe
 * direta, o /resume e o resto nunca ganham parâmetro novo. Idempotente.
 */
export function withCheckoutClickMark(url: string): string {
  const hashAt = url.indexOf('#')
  const base = hashAt >= 0 ? url.slice(0, hashAt) : url
  const hash = hashAt >= 0 ? url.slice(hashAt) : ''
  const queryAt = base.indexOf('?')
  const path = queryAt >= 0 ? base.slice(0, queryAt) : base
  const relative = path === CHECKOUT_GATE_PATH
  const sameSiteAbsolute = /^https:\/\/(?:www\.)?usekineo\.com\/api\/stripe\/checkout$/i.test(path)
  if (!relative && !sameSiteAbsolute) return url
  const query = queryAt >= 0 ? base.slice(queryAt + 1) : ''
  const params = new URLSearchParams(query)
  if (params.get(CHECKOUT_CLICK_PARAM) === CHECKOUT_CLICK_VALUE) return url
  const mark = `${CHECKOUT_CLICK_PARAM}=${CHECKOUT_CLICK_VALUE}`
  return `${path}?${query ? `${query}&` : ''}${mark}${hash}`
}

/**
 * O formulário nativo confirma a seleção na URL atual. Telemetria é opcional.
 */
// KINEO-CREDITO-POR-SEGUNDO-2612 — `conta` = o que o plano dá hoje e o endereço com que o botão segue (checkoutConta2612.ts). Ausente = a página de sempre.
export function checkoutGateHtml(reason: string, plan?: { name?: string; reference?: string; season?: true; credits?: true; film?: true }, conta?: { linha: string; endereco: string }): string {
  const safeReason = reason.replace(/[^a-z0-9_.-]/gi, '').slice(0, 40)
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Continue to secure checkout · Kineo</title>${plan ? `<script>${APPEARANCE_BOOT}</script>` : ''}
<style>
:root{color-scheme:dark}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#000;color:#f5f5f7;font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;padding:16px;box-sizing:border-box}
main{max-width:420px;text-align:center}h1{font-size:1.35rem;margin:0 0 8px}p{color:#a1a1a6;margin:0 0 20px}
button{background:#2997ff;color:#001b33;font-weight:900;font-size:1.02rem;border:0;border-radius:980px;padding:15px 28px;cursor:pointer}
button[disabled]{opacity:.7;cursor:progress}a{color:#2997ff}${plan ? `
:root{color-scheme:light dark;--bg:#f7f7f5;--card:#fff;--ink:#0e1116;--muted:#545c68;--line:#dededb;--action:#0a5cff}
:root[data-theme=dark]{color-scheme:dark;--bg:#07090d;--card:#10141b;--ink:#f2f4f7;--muted:#aab4c2;--line:#303947;--action:#155bdf}
body{background:var(--bg);color:var(--ink)}main{box-sizing:border-box;width:100%;max-width:430px;padding:clamp(20px,6vw,36px);border:1px solid var(--line);border-radius:16px;background:var(--card);text-align:left}
.brand{display:flex;align-items:center;gap:6px;margin-bottom:28px;font-weight:800}
h1{font-size:1.65rem;letter-spacing:-.035em}p{color:var(--muted)}button{width:100%;border-radius:10px;background:var(--action);color:white;font-size:1rem}a{color:var(--ink)}:focus-visible{outline:2px solid var(--ink);outline-offset:3px}
` : ''}
</style></head><body><main>
${plan ? `<div class="brand"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><path fill="#2997ff" transform="translate(5.676671 -5.410644) scale(0.039116)" d="M513.672,502.93L370.117,905.274L275.391,905.274L378.418,616.211L14.16,616.211L14.16,592.285L159.18,189.453L253.906,189.453L149.414,479.004L513.672,479.004Z"/></svg>Kineo</div><h1>${plan.name ?? 'Secure checkout'}</h1>${plan.reference ? `<p><strong style="color:var(--ink);font-size:1.1rem">${plan.reference}</strong><br>Stripe confirms your currency and final total.</p>` : ''}` : '<h1>Continue to secure checkout</h1>'}
${conta ? `<p>${conta.linha}</p>
` : ''}<p>${plan?.film ? 'You’ll finish on Stripe, the secure payment page.' : plan?.season ? 'You’ll finish on Stripe. One payment, no subscription.' : plan?.credits ? 'You’ll finish on Stripe. One payment. Your plan stays the same.' : plan ? 'You’ll finish on Stripe, the secure payment page. New to Kineo? Your account is created after payment.' : 'You’ll finish on Stripe — no account needed. Your account is created after payment.'}</p>
<form id="kineo-checkout-form" method="post"${conta ? ` action="${conta.endereco}"` : ''}>
<input type="hidden" name="checkout_confirm" value="1">
<button id="kineo-checkout-continue" type="submit">${plan ? 'Continue to Stripe' : 'Continue to secure checkout'}</button>
</form>
${plan?.season ? '<p style="margin-top:18px;font-size:.85rem">or <a href="/create/series">go back to your season</a></p>' : plan?.credits ? '<p style="margin-top:18px;font-size:.85rem">or <a href="/">go back to Kineo</a></p>' : `<p style="margin:14px 0 0;font-size:.85rem">${FIRST_FILM_GUARANTEE.en}</p>
<p style="margin-top:18px;font-size:.85rem">or <a href="/pricing">see all plans</a></p>`}
</main>
<script>
(function(){
  var reason=${JSON.stringify(safeReason)};
  function sid(){var m=document.cookie.match(/(?:^|; )kineo_event_session_id=([A-Za-z0-9_-]{8,64})/);return m?m[1]:null}
  function send(name){try{var p=new URLSearchParams(location.search);fetch('/api/events',{method:'POST',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify({name:name,session_id:sid(),path:location.pathname,metadata:{version:${JSON.stringify(CHECKOUT_ROBOT_GATE_VERSION)},gate_reason:reason,tier:p.get('tier'),pack:p.get('pack'),billing:p.get('billing'),intent_campaign:p.get('intent_campaign')}})}).catch(function(){})}catch(e){}}
  send(${JSON.stringify(CHECKOUT_GATE_VIEWED_EVENT)});
  var b=document.getElementById('kineo-checkout-continue');
  document.getElementById('kineo-checkout-form').addEventListener('submit',function(e){
    if(b.disabled){e.preventDefault();return}
    b.disabled=true;b.textContent='Opening secure checkout…';
    send(${JSON.stringify(CHECKOUT_GATE_CONTINUED_EVENT)});
  });
})();
</script></body></html>`
}

/** Cabeçalhos da resposta do portão: nunca indexar, nunca guardar em cache (cada visita decide de novo). */
export const CHECKOUT_GATE_HEADERS: Readonly<Record<string, string>> = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store, max-age=0',
  'x-robots-tag': 'noindex, nofollow',
  'x-kineo-checkout-gate': CHECKOUT_ROBOT_GATE_VERSION,
}

// Status e HTML dependem somente da decisão de interação.
export function checkoutGateStatus(_decision: CheckoutGateDecision): number {
  return 200
}

/** O motivo que vai para a página (telemetria do JS): igual para robô e gente — o HTML não pode variar por user-agent. */
export function checkoutGatePageReason(decision: CheckoutGateDecision): string {
  return decision.action === 'pass' ? decision.reason : 'no_click_proof'
}
