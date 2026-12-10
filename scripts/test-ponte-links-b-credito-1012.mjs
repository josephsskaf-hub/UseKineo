#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// GUARDIÃO — PONTE-LINKS (b) · CRÉDITO YOUTUBE + HOME `/s/<rede>` (10/12/2026)
// Independente do commit (c) — valida:
//   (a) `/s/<rede>` permanece na home `/` com utm_source da rede e `?c=` -> utm_campaign;
//   (b) `lib/videoDescription.ts` aponta `/free?utm_source=kineo_user&utm_medium=video_desc`,
//       remove `"usually in 3–7 minutes"` e preserva `&ref=` / `&utm_content=`.
// Rodar: node scripts/test-ponte-links-b-credito-1012.mjs
// ════════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const ts = require(join(ROOT, 'node_modules', 'typescript'))
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')

function transpileAndRun(src, customRequire = () => ({})) {
  const js = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText
  const mod = { exports: {} }
  new Function('module', 'exports', 'require', js)(mod, mod.exports, customRequire)
  return mod.exports
}

function checkLetterA(socialSrc) {
  const errs = []
  const assert = (c, m) => { if (!c) errs.push(m) }
  const mod = transpileAndRun(socialSrc, (id) =>
    id === 'next/server' ? { NextResponse: { redirect: (u, s) => ({ u: String(u), s }) } } : {},
  )
  for (const ch of ['instagram', 'youtube', 'tiktok', 'x']) {
    const bio = new URL(mod.socialLinkDestination(ch, 'https://www.usekineo.com'))
    assert(bio.pathname === '/', `/s/${ch} destino errado (deve ser home /): ${bio.pathname}`)
    assert(bio.searchParams.get('utm_source') === ch, `/s/${ch} utm_source errado: ${bio.search}`)
    assert(bio.searchParams.get('utm_medium') === 'social', `/s/${ch} utm_medium errado: ${bio.search}`)
    assert(bio.searchParams.get('utm_campaign') === 'bio', `/s/${ch} utm_campaign default errado: ${bio.search}`)

    const camp = new URL(mod.socialLinkDestination(ch, 'https://www.usekineo.com', 'manychat_reel'))
    assert(camp.pathname === '/', `/s/${ch}?c= destino errado (deve ser home /): ${camp.pathname}`)
    assert(camp.searchParams.get('utm_campaign') === 'manychat_reel', `/s/${ch}?c= campanha perdida: ${camp.search}`)
  }
  const unknown = mod.socialLinkDestination('desconhecido', 'https://www.usekineo.com')
  assert(unknown === 'https://www.usekineo.com/', `slug desconhecido deveria cair na home limpa: ${unknown}`)
  return errs
}

function checkLetterB(descSrc) {
  const errs = []
  const assert = (c, m) => { if (!c) errs.push(m) }
  const mod = transpileAndRun(descSrc)
  const line = mod.KINEO_CREDIT_LINE
  assert(typeof line === 'string' && line.length > 0, 'KINEO_CREDIT_LINE ausente')
  assert(!/3[–-]7 minutes|minutes/i.test(line), `promessa de tempo não medida vazou: ${line}`)
  const urlMatch = line.match(/https:\/\/[^\s]+/)
  assert(Boolean(urlMatch), `URL ausente em KINEO_CREDIT_LINE: ${line}`)
  if (urlMatch) {
    const u = new URL(urlMatch[0])
    assert(u.origin === 'https://www.usekineo.com', `origin errado: ${u.origin}`)
    assert(u.pathname === '/free', `destino deve ser /free, veio ${u.pathname}`)
    assert(u.searchParams.get('utm_source') === 'kineo_user', `utm_source errado: ${u.search}`)
    assert(u.searchParams.get('utm_medium') === 'video_desc', `utm_medium errado: ${u.search}`)
  }
  const withExtras = mod.buildKineoCreditLine({ referralCode: 'ABCDEF23', videoId: 'vid_42' })
  const extraUrl = new URL(withExtras.match(/https:\/\/[^\s]+/)[0])
  assert(extraUrl.pathname === '/free', 'buildKineoCreditLine perdeu /free')
  assert(extraUrl.searchParams.get('utm_source') === 'kineo_user', 'buildKineoCreditLine perdeu utm_source')
  assert(extraUrl.searchParams.get('utm_medium') === 'video_desc', 'buildKineoCreditLine perdeu utm_medium')
  assert(extraUrl.searchParams.get('ref') === 'ABCDEF23', 'buildKineoCreditLine perdeu ref')
  assert(extraUrl.searchParams.get('utm_content') === 'vid_42', 'buildKineoCreditLine perdeu utm_content')

  const paid = mod.buildBrandedYouTubeDescription('My Short description', { isFreePlan: false })
  assert(paid === 'My Short description', 'plano pago não pode receber linha de crédito')
  const free = mod.buildBrandedYouTubeDescription('My Short description', { isFreePlan: true })
  assert(free.includes(line), 'plano grátis deve receber KINEO_CREDIT_LINE')
  return errs
}

const socialSrc = read('app/s/[channel]/route.ts')
const descSrc = read('lib/videoDescription.ts')

const errA = checkLetterA(socialSrc)
if (errA.length) { console.error('✗ LETRA (a) FALHOU:', errA); process.exit(1) }
console.log('✓ Letra (a) passou (/s/<rede> na home / + ?c= + slug desconhecido)')

const errB = checkLetterB(descSrc)
if (errB.length) { console.error('✗ LETRA (b) FALHOU:', errB); process.exit(1) }
console.log('✓ Letra (b) passou (/free + kineo_user + video_desc + sem tempo inventado + ref/utm_content)')

const MUTANTS = [
  {
    name: 'M1(a): /s/<rede> sai da home / para /text-to-video-shorts',
    fn: () => checkLetterA(socialSrc.replace('return `${origin}/?${q.toString()}`', 'return `${origin}/text-to-video-shorts?${q.toString()}`')),
  },
  {
    name: 'M2(a): ?c= deixa de virar utm_campaign',
    fn: () => checkLetterA(socialSrc.replace('utm_campaign: CAMPAIGN_RE.test(c) ? c : SOCIAL_LINK_DEFAULT_CAMPAIGN', 'utm_campaign: SOCIAL_LINK_DEFAULT_CAMPAIGN')),
  },
  {
    name: 'M3(b): KINEO_CREDIT_LINE volta para home ?utm_source=video_desc',
    fn: () => checkLetterB(descSrc.replace('https://www.usekineo.com/free?utm_source=kineo_user&utm_medium=video_desc', 'https://www.usekineo.com?utm_source=video_desc')),
  },
  {
    name: 'M4(b): KINEO_CREDIT_LINE recoloca "usually in 3–7 minutes"',
    fn: () => checkLetterB(descSrc.replace('create Shorts like this:', 'create Shorts like this, usually in 3–7 minutes:')),
  },
  {
    name: 'M5(b): KINEO_CREDIT_LINE perde utm_medium=video_desc',
    fn: () => checkLetterB(descSrc.replace('https://www.usekineo.com/free?utm_source=kineo_user&utm_medium=video_desc', 'https://www.usekineo.com/free?utm_source=kineo_user')),
  },
]
for (const m of MUTANTS) {
  const errs = m.fn()
  if (errs.length === 0) { console.error('✗ Mutante SOBREVIVEU:', m.name); process.exit(1) }
  console.log(`✓ Mutante morto: ${m.name}`)
}

console.log(`\nPASS · PONTE-LINKS (b) (${MUTANTS.length}/${MUTANTS.length} mutantes mortos)`)
