// KINEO-QUEM-E-GENTE-2026-09-07 (fv-r10) — IDENTIDADE DE ORIGEM, PURA E SEM
// DEPENDÊNCIA DE BANCO.
//
// POR QUE ESTE ARQUIVO NASCEU. As três funções abaixo viviam dentro de
// `lib/gptHandoffStore.ts` e são exatamente o que o sink público de eventos
// precisa para separar visitante de varredor. Importar o store inteiro de lá
// arrastaria o cliente Supabase e a lógica da tabela de handoff para dentro de
// `app/api/events/route.ts` — e o guardião `scripts/test-sharing-safety.mjs`
// **reprovou isso na hora**, com a mensagem certa ("Unapproved import"): ele
// executa a rota de eventos numa caixa com lista fechada de dependências,
// justamente para o sink de analytics não virar porta de entrada de coisa
// pesada. O guardião estava certo e o conserto é este arquivo, não a lista.
//
// AS FUNÇÕES SÃO AS MESMAS, MOVIDAS SEM UMA VÍRGULA DE MUDANÇA. `gptHandoffStore`
// passa a reexportá-las, então todo chamador antigo continua funcionando e
// continua havendo UMA fonte da regra (memória `a-regra-vive-em-varios-arquivos`).
//
// A ÚNICA dependência é `crypto`, do próprio Node.

import { createHash } from 'crypto'

/** Primeiro IP de x-forwarded-for (o do cliente), fallback x-real-ip — o mesmo
 *  critério de lib/trialFingerprint.ts. Loopback/unknown = sem sinal.
 *
 *  ⚠️ Tolera `headers` ausente de propósito. Analytics NUNCA pode derrubar o
 *  caminho do usuário, e existe chamador (o próprio guardião de segurança) que
 *  monta uma requisição mínima sem cabeçalhos. Sem esta guarda, a ausência de
 *  `headers` viraria exceção e o evento deixaria de ser gravado em silêncio —
 *  o pior desfecho possível para uma medição. */
export function clientIp(headers: Headers | null | undefined): string | null {
  if (!headers || typeof headers.get !== 'function') return null
  const fwd = headers.get('x-forwarded-for')
  const first = fwd ? fwd.split(',')[0]?.trim() : ''
  const ip = first || (headers.get('x-real-ip') ?? '').trim()
  if (!ip || ip === '127.0.0.1' || ip === '::1' || ip === 'unknown') return null
  return ip.slice(0, 64)
}

/** SHA-256(salt|ip). Nunca gravamos IP cru. Sem KINEO_TRIAL_FINGERPRINT_SALT
 *  no ambiente cai num pepper fixo — o hash continua não reversível na
 *  prática, só deixa de ser rotacionável; o rate limit precisa de ALGUM
 *  identificador para existir, então aqui, ao contrário do trial, não se
 *  desliga sem salt. */
export function hashIp(ip: string | null): string | null {
  if (!ip) return null
  const salt = process.env.KINEO_TRIAL_FINGERPRINT_SALT?.trim() || 'kineo-gpt-handoff-v1'
  try {
    return createHash('sha256').update(`${salt}|${ip}`).digest('hex')
  } catch {
    return null
  }
}

/** Varredor, pré-visualização de link e robô de segurança batem em URL sem
 *  humano por perto. Não bloqueamos — só etiquetamos (padrão episode-link). */
const ROBO = /(bot|crawler|spider|slurp|preview|scanner|monitor|curl|wget|python-requests|headless|proxy|fetcher|validator)/i
export function isLikelyBot(ua: string | null | undefined): boolean {
  if (!ua) return true
  return ROBO.test(ua)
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
// Dono 10/12: "colocar, tanto no admin quanto nas mensagens, o número real de pessoas que entram no site, e não robôs".
// MEDIDO EM 10/12 (só SELECT): pousos "humanos" direto em /signup subiram de 4–7/dia para 71 (09/12) e 86 (10/12, até
// 11:45). Desde 09/12 00:00: 158 pousos, 158 IPs diferentes, nenhum IP visto 3 dias antes ou depois, 0 conta, 44% de
// madrugada, 97% desktop, sem referrer, sem utm, sem origem. Varredura com User-Agent de navegador que `isLikelyBot`
// não pega.
// A REGRA: o pouso (1º evento da aba) cai em /signup ou /login sem NENHUMA origem (source, referrer_host e utm_source
// vazios). Gente chega à tela de cadastro vinda de uma página nossa (a sessão já existe, não há pouso ali) ou de um
// link com origem (e-mail, anúncio, parceiro).
// O CUSTO, MEDIDO: em 60 dias, 30 de 522 pousos frios em /signup e 9 de 280 em /login viraram conta. A conta continua
// contada (cadastro vem de profiles); só a visita daquela aba sai da conta de visitas. ~0,6 visita humana por dia
// contra ~80 robôs por dia.
// Só etiqueta: nunca barra, nunca apaga. O admin aplica a mesma regra ao que já está no banco (dias anteriores).
// Chave OFF = nenhum pouso frio marcado nem filtrado.
export const POUSO_FRIO_CADASTRO_1012 = true as boolean
export const BOT_REASON_POUSO_FRIO = 'pouso_frio_cadastro'

function semValor(valor: unknown): boolean {
  return valor === null || valor === undefined || (typeof valor === 'string' && valor.trim() === '')
}

/** Pouso direto na tela de cadastro/entrada sem nenhuma origem (path + metadata do pouso, gravado ou a gravar). */
export function ehPousoFrioCadastro(path: string | null | undefined, metadata: Record<string, unknown> | null | undefined): boolean {
  if (!POUSO_FRIO_CADASTRO_1012) return false
  if (typeof path !== 'string') return false
  const limpo = path.split(/[?#]/, 1)[0].replace(/\/+$/, '').toLowerCase()
  if (limpo !== '/signup' && limpo !== '/login') return false
  const m = metadata ?? {}
  return semValor(m.source) && semValor(m.referrer_host) && semValor(m.utm_source)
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
