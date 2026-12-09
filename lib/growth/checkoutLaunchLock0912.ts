// KINEO-BOTAO-VIVO-0912 — dono 09/12 17:45 ("fluxo ruim no pagamento"). A trava de duplo clique de useCheckoutLaunch
// (lib/checkoutTelemetry.ts, lockedRef) só se soltava por 3 caminhos: pageshow, o watchdog de 15 s e release(). O pagehide
// cancela o watchdog; se a página não for de fato descarregada nem restaurada com pageshow (aba trocada no celular, navegação
// entregue a outro app, parada no meio), o botão ficava morto e cada clique virava `checkout_cta_suppressed` sem fazer nada.
// Agora: (a) uma trava com mais de LAUNCH_LOCK_MAX_MS_0912 nunca bloqueia (é trava velha, não duplo clique); (b) a aba que foi
// escondida depois do clique e voltou a ficar visível (passados VOLTA_VISIVEL_MIN_MS_0912) é outra visita: solta a trava.
// Dentro de uma mesma visita, o duplo clique continua bloqueado (o servidor também é idempotente por 5 min).
// MÓDULO PURO: o guardião scripts/test-pagamento-fluxo-0912.mjs executa as duas funções.

/** Acima do watchdog (15 s), para o caminho normal continuar sendo o do watchdog. */
export const LAUNCH_LOCK_MAX_MS_0912 = 20_000
/** Esconder e voltar em menos que isto é o próprio salto para a Stripe, não uma volta. */
export const VOLTA_VISIVEL_MIN_MS_0912 = 3_000

/** true = a trava ainda vale (o clique é duplo clique da mesma visita e deve ser suprimido). */
export function travaAindaVale0912(travadaEm: number | null, agora: number): boolean {
  if (typeof travadaEm !== 'number' || !Number.isFinite(travadaEm)) return false
  const idade = agora - travadaEm
  return idade >= 0 && idade < LAUNCH_LOCK_MAX_MS_0912
}

/** true = a aba voltou a ficar visível depois de ter sido escondida com a trava ligada: soltar. */
export function soltarNaVolta0912(travadaEm: number | null, escondidaDepoisDaTrava: boolean, agora: number): boolean {
  if (typeof travadaEm !== 'number' || !Number.isFinite(travadaEm) || !escondidaDepoisDaTrava) return false
  return agora - travadaEm >= VOLTA_VISIVEL_MIN_MS_0912
}
