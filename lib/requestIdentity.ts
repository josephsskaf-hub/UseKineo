// Keep the synchronous Node API for events, checkout and handoff.
import { createHash } from 'crypto'
import { clientIp, hashIp as sharedHashIp, isLikelyBot } from './requestIdentityCore'
export { clientIp, isLikelyBot }

export function hashIp(ip: string | null): string | null {
  return sharedHashIp(ip, value => createHash('sha256').update(value).digest('hex'))
}

/** KINEO-ROBO-FAMILIA-0612 — lista fechada da família do robô gravada no sink
 *  de eventos (nunca o texto cru do User-Agent). Chave OFF = comportamento da
 *  main sem o campo `bot_family`. `isLikelyBot` acima não muda para nenhum UA. */
export const ROBO_FAMILIA_0612 = true as boolean

export const BOT_FAMILIES = [
  'googlebot',
  'adsbot',
  'bingbot',
  'gptbot',
  'chatgpt-user',
  'oai-searchbot',
  'claudebot',
  'perplexity',
  'headless',
  'monitor',
  'outro',
  'nenhum',
] as const

export type BotFamily = (typeof BOT_FAMILIES)[number]

const FAMILIA_REGRAS: ReadonlyArray<readonly [BotFamily, RegExp]> = [
  ['adsbot', /adsbot-google|mediapartners-google|apis-google|google-adwords|adsbot/i],
  ['googlebot', /googlebot|google-inspectiontool|googleother|storebot-google|google-extended/i],
  ['bingbot', /bingbot|msnbot|adidxbot|bingpreview/i],
  ['oai-searchbot', /oai-searchbot/i],
  ['chatgpt-user', /chatgpt-user/i],
  ['gptbot', /gptbot/i],
  ['claudebot', /claudebot|claude-web|claude-user|anthropic-ai/i],
  ['perplexity', /perplexitybot|perplexity-user|perplexity/i],
  ['headless', /headlesschrome|headless|puppeteer|playwright|phantomjs|selenium|webdriver/i],
  ['monitor', /uptimerobot|pingdom|datadog|newrelic|statuscake|site24x7|betterstack|checkly|hetrix|monitor|synthetics|lighthouse|pagespeed|gtmetrix|vercel-screenshot/i],
]

export function botFamily(ua: string | null | undefined): BotFamily {
  if (!ua || !ua.trim()) return 'outro'
  for (const [family, re] of FAMILIA_REGRAS) {
    if (re.test(ua)) return family
  }
  return isLikelyBot(ua) ? 'outro' : 'nenhum'
}

// ═══ KINEO-ROBOS-0912 — ROBÔ COM USER-AGENT DE NAVEGADOR, PELO PAÍS + ORIGEM ═══
// MEDIDO EM 09/12 (14 dias, só SELECT): das 3.585 sessões de pouso "humanas" (is_bot != true), 1.333 vinham como
// `ai_assistant_likely`. O país só é carimbado no pouso desde 03/12 à tarde (KINEO-PAIS-NA-VISITA-0312), então o
// "sem país" de antes é falta de carimbo, não sinal de robô. De 03/12 em diante, 251 pousos `ai_assistant_likely`
// vieram de CN, SG ou HK, e NENHUM deles teve: evento com user_id na sessão (0), user_id no mesmo ip_hash em 30 dias
// (0), nem evento de visita/interação (visit_page_seen, visit_tab_hidden, heartbeat, clique de nav/CTA: 0). Só
// disparam impressões automáticas (clip_surface_impression, short_cost_calculator_viewed). Um IP por sessão (139
// IPs em 142 sessões de SG): varredura rotativa com User-Agent de navegador, que `isLikelyBot` não pega.
//
// A REGRA (as duas juntas, só no pouso):
//   1. país do SERVIDOR (x-vercel-ip-country, já validado em carimbarPaisDaVisita) em CN, SG ou HK;
//   2. origem `ai_assistant_likely`: sem referrer, sem utm/click-id, direto numa página de conteúdo.
// O ChatGPT não atende China nem Hong Kong; o "veio do ChatGPT sem referrer" desses países é implausível.
//
// O QUE ELA NÃO PEGA DE PROPÓSITO: o pouso "direto" (sem origem, home/login/signup) desses países. Ali há gente de
// verdade: contas de CN/HK pousaram sem origem em "/" (23/11, 06/10, 24/09). Nenhuma conta de CN/SG/HK dos últimos
// 120 dias pousou como `ai_assistant_likely` depois que a classe existiu (16/10).
//
// Só etiqueta: nunca barra, nunca apaga. Grava is_bot=true e bot_reason (rótulo do motivo). O bot_reason do
// navegador é apagado antes, só no pouso (o robô não escolhe o próprio rótulo). Chave OFF = linha igual à da main.
export const ROBO_SEM_ORIGEM_0912 = true as boolean
export const BOT_REASON_SEM_ORIGEM = 'cn_sg_hk_sem_origem'
export const PAISES_ROBO_SEM_ORIGEM: ReadonlySet<string> = new Set(['CN', 'SG', 'HK'])
// Cópia literal de AI_ASSISTANT_LIKELY_SOURCE (lib/acquisitionSource.ts): este módulo é puro e o sink de eventos roda
// numa caixa de dependências fechada (test-sharing-safety). O guardião test-robos-0912 confere que as duas são iguais.
const ORIGEM_IA_PROVAVEL = 'ai_assistant_likely'
const EVENTO_POUSO_ROBO = 'landing_session_started'

/** Motivo do robô pelo país + origem do pouso, ou null. Lê o metadata JÁ carimbado pelo servidor (país). */
export function motivoRoboSemOrigem(name: string, metadata: Record<string, unknown>): string | null {
  if (name !== EVENTO_POUSO_ROBO) return null
  if (metadata.is_bot === true) return null // o User-Agent já disse; o motivo novo não se sobrepõe
  const country = metadata.country
  if (typeof country !== 'string' || !PAISES_ROBO_SEM_ORIGEM.has(country)) return null
  if (metadata.source !== ORIGEM_IA_PROVAVEL) return null
  return BOT_REASON_SEM_ORIGEM
}

/** Carimba is_bot/bot_reason no metadata do sink. Chamar DEPOIS do país da visita. Nunca lança. */
export function marcarRoboSemOrigem(name: string, metadata: Record<string, unknown>): void {
  if (!ROBO_SEM_ORIGEM_0912) return
  try {
    // Revisão 09/12: só o pouso é tocado; os outros eventos do sink ficam como na main.
    if (name !== EVENTO_POUSO_ROBO) return
    delete metadata.bot_reason
    const motivo = motivoRoboSemOrigem(name, metadata)
    if (motivo === null) return
    metadata.is_bot = true
    metadata.bot_reason = motivo
  } catch {
    // Etiqueta nunca derruba a gravação.
  }
}

// ═══ KINEO-VISITA-REAL-1012 — POUSO FRIO NA TELA DE CADASTRO ═══
// A regra e o porquê estão em lib/pousoFrioCadastro.ts (módulo puro, lido pelo admin). O módulo usa só o núcleo
// puro e `crypto` (o sink roda numa caixa de dependências fechada), então guarda uma CÓPIA literal; o guardião
// test-visita-real-1012 confere que as duas respondem igual em todos os casos.
export const POUSO_FRIO_CADASTRO_1012 = true as boolean
export const BOT_REASON_POUSO_FRIO = 'pouso_frio_cadastro'

function semValorNoPouso(valor: unknown): boolean {
  return valor === null || valor === undefined || (typeof valor === 'string' && valor.trim() === '')
}

/** Cópia literal de ehPousoFrioCadastro (lib/pousoFrioCadastro.ts). */
export function ehPousoFrioCadastro(path: string | null | undefined, metadata: Record<string, unknown> | null | undefined): boolean {
  if (!POUSO_FRIO_CADASTRO_1012) return false
  if (typeof path !== 'string') return false
  const limpo = path.split(/[?#]/, 1)[0].replace(/\/+$/, '').toLowerCase()
  if (limpo !== '/signup' && limpo !== '/login') return false
  const m = metadata ?? {}
  return semValorNoPouso(m.source) && semValorNoPouso(m.referrer_host) && semValorNoPouso(m.utm_source)
}

/** Motivo do robô pelo pouso frio no cadastro, ou null. Só o pouso; o User-Agent de robô continua mandando. */
export function motivoPousoFrioCadastro(name: string, path: string | null | undefined, metadata: Record<string, unknown>): string | null {
  if (name !== EVENTO_POUSO_ROBO) return null
  if (metadata.is_bot === true) return null
  return ehPousoFrioCadastro(path, metadata) ? BOT_REASON_POUSO_FRIO : null
}

/** Carimba o pouso frio no cadastro. Chamar DEPOIS de marcarRoboSemOrigem (o motivo de CN/SG/HK vem primeiro e o
 *  bot_reason do navegador já foi apagado). Só o pouso. Nunca lança. */
export function marcarPousoFrioCadastro(name: string, metadata: Record<string, unknown>, path: string | null | undefined): void {
  try {
    const motivo = motivoPousoFrioCadastro(name, path, metadata)
    if (motivo === null) return
    metadata.is_bot = true
    metadata.bot_reason = motivo
  } catch {
    // Etiqueta nunca derruba a gravação.
  }
}
