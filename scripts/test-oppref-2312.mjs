// KINEO-OPPREF-2312: o clique do anúncio do ChatGPT (?oppref=...) viaja do pouso ao pagamento, sem alteração.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
const require = createRequire(import.meta.url)
const ts = require('typescript')
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')
const load = (src) => {
  const m = { exports: {} }
  new Function('module', 'exports', ts.transpileModule(src, { compilerOptions: { module: 'commonjs', target: 'es2020' } }).outputText)(m, m.exports)
  return m.exports
}
const fails = []
const ok = (c, n) => { if (!c) fails.push(n) }
const now = Date.UTC(2026, 11, 23, 12)
const src = read('lib/growth/paidClickAttribution.ts')
const P = load(src)
const trip = (Q, search) => {
  const line = Q.paidClickCookieWrite(search, now, true)
  if (!line) return null
  const click = Q.parsePaidClick(line.split(';')[0].split('=').slice(1).join('='), now + 86400000)
  return Q.paidClickMetadataFromEvent(Q.paidClickEventMetadata(click))
}
const ad = '?utm_source=chatgpt_ads&utm_medium=cpc&utm_campaign=cgads_br_1&oppref='
for (const id of ['oppref_abc', 'AbC.123~x_y-z', 'eyJh/bc+de=='])
  ok(trip(P, ad + encodeURIComponent(id))?.paid_click_id === id, `ida e volta ${id}`)
const full = trip(P, ad + 'oppref_abc')
ok(full?.paid_click_id_type === 'oppref' && full.paid_utm_source === 'chatgpt_ads' && full.paid_utm_campaign === 'cgads_br_1', 'campos do clique')
ok(P.paidClickFromSearch('?oppref=oppref_abc', now)?.idType === 'oppref', 'só o oppref já conta como clique pago')
ok(P.paidClickFromSearch('?utm_source=chatgpt.com', now) === null, 'ChatGPT orgânico não vira pago')
for (const bad of ['"><script>', 'a b c d', 'ação1', 'x'.repeat(513)]) {
  const c = P.paidClickFromSearch(ad + encodeURIComponent(bad), now)
  ok(c && c.id === null && c.source === 'chatgpt_ads', `valor recusado mantém só o utm: ${bad.slice(0, 12)}`)
}
ok(P.paidClickFromSearch('?gclid=a.b.c.d.e.f.g', now) === null, 'o alfabeto do gclid não afrouxou')
ok(P.paidClickFromSearch('?gclid=ABCDEFGH1234&oppref=oppref_abc', now)?.idType === 'gclid', 'gclid continua na frente')
const long = P.paidClickCookieWrite(ad + 'x'.repeat(512), now, true)
ok(long && long.length < 4096, 'cookie cabe no navegador')
ok(P.paidClickFromSearch(ad + 'x'.repeat(512), now) && trip(P, ad + 'x'.repeat(512))?.paid_click_id?.length === 512, 'teto de 512 volta inteiro')
const U = load(read('lib/growth/landingUtmAllowlist.ts'))
ok(U.allowedLandingUtmCampaign('cgads_br_1') === 'cgads_br_1' && U.allowedLandingUtmMedium('cpc') === 'cpc', 'campanha aceita no pouso')
for (const f of ['lib/analytics.ts', 'lib/acquisitionSource.ts', 'lib/create/arrivalParams.ts', 'lib/create/legacyRedirectEvent.ts', 'lib/spaces/visitorRedirect.ts', 'lib/growth/purchasePath0312.ts', 'app/free/route.ts'])
  ok(/['|]oppref['|]/.test(read(f)), `${f} preserva o oppref`)
// Contraprova: sem o tipo novo, o clique perde o identificador.
const old = load(src.replace("'msclkid', 'oppref'] as const", "'msclkid'] as const"))
ok(!trip(old, ad + 'oppref_abc')?.paid_click_id, 'contraprova ficou verde sem a mudança')
if (fails.length) { console.error('FALHOU\n- ' + fails.join('\n- ')); process.exit(1) }
console.log('oppref: tudo certo')
