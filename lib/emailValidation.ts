// KINEO-DISPOSABLE-BLOCK-2026-07-06 — block disposable / temp-mail signups.
//
// Free plan gives 2 real videos, so throwaway inboxes are pure abuse: they burn
// AI credits and never convert. This blocklist is checked in the email signup
// handler BEFORE supabase.auth.signUp. It is NOT applied to Google/Apple OAuth —
// those identities are owned by the provider and can't be disposable.
//
// Includes the usual temp-mail providers PLUS domains actually seen abusing this
// app (yopmail, doefy, kinws, gmeenramy, x-box.in, vtmpj, lovadio, asitrai,
// sages.us, etc.). Keep additions lowercase and bare (no leading "@").
//
// KINEO-DESCARTAVEIS-2026-09-27 — esta lista deixou de ser só da página /signup:
// o modal de cadastro (components/AuthModal.tsx) checa antes do signUp, e o grant
// do trial no servidor (lib/reverseTrial.ts isDisposableEmail) recusa quem casar
// aqui OU nos tokens de lá — para TODA conta nova, inclusive OAuth (a conta nasce;
// só o trial não vem). Por isso nada de alias/relay nem provedor comum entra aqui
// (guardião scripts/test-dominios-descartaveis-2026-09-27.mjs). Continua PURA:
// sem import — roda no cliente.

export const DISPOSABLE_DOMAINS: Set<string> = new Set([
  // KINEO-FARM-2026-08-17 — dominios flagrados queimando trial em producao
  // (80 creditos em contas descartaveis no dia 13/08).
  'tabeebee.com',
  'skyprofy.com',
  // KINEO-DESCARTAVEIS-2026-09-27 — fundador 27/09 21h30 BRT: "bloqueia esses
  // domínios descartáveis no cadastro". Medido no banco em 27/09:
  //   omanarts.com     = 8 contas em 2 dias, 5 barradas pela trava de aparelho
  //                      (trial_blocked_fingerprint over_limit), 0 filmes, 0 pagantes;
  //   pumpoly.com      = 7 contas em 1 dia, 4 barradas, 0 filmes, 0 pagantes;
  //   nixadrume40.asia e nodgwdg.eu.cc = nomes gerados, 1 conta cada, 0 filmes,
  //                      apareceram na lista de checkout abandonado.
  // Desde esta data a lista vale também no SERVIDOR (lib/reverseTrial.ts
  // isDisposableEmail = tokens de lá OU esta lista) e no modal de cadastro
  // (components/AuthModal.tsx) — não só na página /signup.
  'omanarts.com',
  'pumpoly.com',
  'nixadrume40.asia',
  'nodgwdg.eu.cc',
  // Mesma noite, 2ª ordem do fundador: "bloqueia vmail.dev, mailshan e playboot
  // também". Evidência mais fraca que os quatro acima (registrado em
  // docs/DECISIONS.md 27/09 noite): vmail.dev = 3 contas no mesmo dia (04/09);
  // mailshan.com e playboot.com = 2 contas cada no mesmo dia; 0 pagantes.
  'vmail.dev',
  'mailshan.com',
  'playboot.com',
  // seen in this app
  'yopmail.com',
  'mailinator.com',
  'doefy.com',
  'kinws.com',
  'gmeenramy.com',
  'x-box.in',
  'vtmpj.com',
  'lovadio.com',
  'asitrai.com',
  'sages.us',
  // common disposable / temp-mail providers
  'guerrillamail.com',
  'guerrillamail.net',
  'guerrillamail.org',
  'guerrillamail.biz',
  'guerrillamail.de',
  'grr.la',
  'sharklasers.com',
  'spam4.me',
  '10minutemail.com',
  '10minutemail.net',
  '20minutemail.com',
  '10minutes.email', // KINEO-TRIAL-PORTA-MODAL-2026-09-17 — bobby497, 17/09
  'temp-mail.org',
  'temp-mail.io',
  'tempmail.com',
  'tempmail.dev',
  'tempmailo.com',
  'tempr.email',
  'tmpmail.org',
  'tmpmail.net',
  'trashmail.com',
  'trashmail.de',
  'trashmail.net',
  'wegwerfmail.de',
  'getnada.com',
  'nada.email',
  'dispostable.com',
  'maildrop.cc',
  'mohmal.com',
  'fakeinbox.com',
  'fakemail.net',
  'throwawaymail.com',
  'throwawaymail.net',
  'mailnesia.com',
  'mailcatch.com',
  'mailnull.com',
  'emailondeck.com',
  'mytemp.email',
  'mail-temp.com',
  'mailtemp.io',
  'mail7.io',
  'moakt.com',
  'mailsac.com',
  'inboxkitten.com',
  'burnermail.io',
  'discard.email',
  'discardmail.com',
  'discardmail.de',
  'yopmail.fr',
  'yopmail.net',
  'cool.fr.nf',
  'jetable.org',
  'nospam.ze.tc',
  'nomail.xl.cx',
  'trbvm.com',
  'meltmail.com',
  'mintemail.com',
  'spambog.com',
  'spambox.us',
  'spamgourmet.com',
  'spamex.com',
  'anonbox.net',
  'anonymbox.com',
  'deadaddress.com',
  'despam.it',
  'devnullmail.com',
  'e4ward.com',
  'emailtemporario.com.br',
  'fudgerub.com',
  'gishpuppy.com',
  'incognitomail.com',
  'kurzepost.de',
  'lroid.com',
  'mailexpire.com',
  'mailforspam.com',
  'mailimate.com',
  'mailin8r.com',
  'mailinator.net',
  'mailinator.org',
  'mailinator2.com',
  'notmailinator.com',
  'reallymymail.com',
  'sogetthis.com',
  'thisisnotmyrealemail.com',
  'tradermail.info',
  'veryrealemail.com',
  'wh4f.org',
  'willselfdestruct.com',
  'yopmail.gq',
  'zoemail.com',
  'zetmail.com',
  'einrot.com',
  'fleckens.hu',
  'gustr.com',
  'jourrapide.com',
  'rhyta.com',
  'superrito.com',
  'teleworm.us',
  'armyspy.com',
  'cuvox.de',
  'dayrep.com',
  'dropmail.me',
  '10mail.org',
  'harakirimail.com',
  'mailismagic.com',
  'mailtothis.com',
  'no-spam.ws',
  'objectmail.com',
  'proxymail.eu',
  'rcpt.at',
  'trash-mail.com',
  'trash-mail.de',
  'tempinbox.com',
  'tempemail.net',
  'tempmailaddress.com',
  'temporaryemail.net',
  'temporaryforwarding.com',
  'temp-mail.ru',
  'luxusmail.org',
  'mailpoof.com',
  'linshiyouxiang.net',
  'byom.de',
  'crazymailing.com',
  'dropjar.com',
  'emailfake.com',
  'fakermail.com',
  'guerillamail.com',
  'inboxbear.com',
  'mail-temporaire.fr',
  'minuteinbox.com',
  'muellmail.com',
  'onemail.host',
  'yoggm.com',
  // KINEO-FLUXO-10X-0912-1 — paridade com DISPOSABLE_EMAIL_TOKENS do servidor
  // (lib/reverseTrial.ts:257-293). Sem eles aqui, /signup e AuthModal deixavam
  // criar a conta, disparavam /api/send-welcome + pixels de cadastro e só
  // depois o servidor bloqueava o trial (0 créditos, 0 filmes — 4 contas
  // @1secmail.com em 07/12 registradas em docs/QUADRO-DE-SESSOES.md:8331).
  '1secmail.com',
  '1secmail.net',
  '1secmail.org',
  'botpool.dev',
  'test-invalid.dev',
  'mail.tm',
  'minitts.net',
  'dysonc.com',
  'pokemail.net',
  'tempail.com',
  'disposablemail.com',
  'temp-mail.com',
  'temp-mail.net',
])

/**
 * Returns true when `email` uses a known disposable / temp-mail domain.
 * Case-insensitive. Safe on malformed input — returns false when there is no
 * parseable domain (empty, missing "@", trailing "@", etc.).
 */
export function isDisposableEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false

  const at = email.lastIndexOf('@')
  if (at === -1) return false

  const domain = email
    .slice(at + 1)
    .trim()
    .toLowerCase()
    // KINEO-DESCARTAVEIS-2026-09-27 (revisão) — ponto final de FQDN ("x@omanarts.com.")
    // entrega no mesmo domínio; sem tirar o ponto, o Set e o endsWith não casam.
    .replace(/\.+$/, '')

  if (!domain || domain.includes('@') || !domain.includes('.')) return false
  if (/\.(?:invalid|test|example)$/.test(domain)) return true

  // KINEO-DESCARTAVEIS-2026-09-27 — subdomínio também casa (x.omanarts.com): o
  // farmer troca o prefixo, não o domínio. `endsWith('.' + d)` exige fronteira de
  // rótulo, então só pega FILHO de domínio da lista — provedor comum e relay
  // (gmail, outlook, icloud, privaterelay.appleid.com, duck.com...) não entram
  // por aqui; o guardião test-dominios-descartaveis-2026-09-27 confere.
  if (DISPOSABLE_DOMAINS.has(domain)) return true
  return Array.from(DISPOSABLE_DOMAINS).some((d) => domain.endsWith('.' + d))
}

const EMAIL_DOMAIN_TYPOS = new Map([
  ['gmial.com', 'gmail.com'],
  ['gamil.com', 'gmail.com'],
  ['gmai.com', 'gmail.com'],
  ['gmail.con', 'gmail.com'],
  ['yaho.com', 'yahoo.com'],
  ['yahho.com', 'yahoo.com'],
  ['yahpoo.com', 'yahoo.com'],
  ['yahoo.con', 'yahoo.com'],
  ['hotmial.com', 'hotmail.com'],
  ['hotmai.com', 'hotmail.com'],
  ['hotmail.con', 'hotmail.com'],
  ['outlok.com', 'outlook.com'],
  ['outllook.com', 'outlook.com'],
  ['outlook.con', 'outlook.com'],
  ['10icloud.com', 'icloud.com'],
  ['icoud.com', 'icloud.com'],
  ['iclod.com', 'icloud.com'],
  ['icloud.con', 'icloud.com'],
])

export function suggestEmailDomainCorrection(email: string): { domain: string; address: string } | null {
  const address = email.trim()
  const at = address.indexOf('@')
  if (at < 1 || at !== address.lastIndexOf('@') || /\s/.test(address)) return null
  const domain = EMAIL_DOMAIN_TYPOS.get(address.slice(at + 1).toLowerCase())
  return domain ? { domain, address: address.slice(0, at + 1) + domain } : null
}
