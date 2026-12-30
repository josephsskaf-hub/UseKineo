// Shared by Node and Edge. Only the SHA-256 implementation depends on the runtime.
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
export function hashIp<T extends string | Promise<string>>(ip: string | null, sha256: (value: string) => T): T | null {
  if (!ip) return null
  const salt = process.env.KINEO_TRIAL_FINGERPRINT_SALT?.trim() || 'kineo-gpt-handoff-v1'
  try {
    return sha256(`${salt}|${ip}`)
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
