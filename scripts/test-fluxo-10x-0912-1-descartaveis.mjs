#!/usr/bin/env node
// KINEO-FLUXO-10X-0912-1 — paridade de domínios descartáveis entre tela (/signup + AuthModal)
// e servidor (lib/reverseTrial.ts DISPOSABLE_EMAIL_TOKENS).
//
// Causa medida em produção (docs/QUADRO-DE-SESSOES.md:8331, 09/12 09:40):
// 4 contas @1secmail.com criaram conta em 07/12 e ficaram sem filme (o servidor já bloqueava
// '1secmail' em lib/reverseTrial.ts:286, mas lib/emailValidation.ts não tinha 1secmail.* nem
// os outros domínios fixos do servidor — deixando passar o cadastro, /api/send-welcome e os
// pixels de conversão, e inflando o balde "cadastro sem filme").
//
// Rodar: node scripts/test-fluxo-10x-0912-1-descartaveis.mjs

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const requireFromRepo = createRequire(join(ROOT, 'package.json'))
const ts = requireFromRepo('typescript')

const read = (rel) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r/g, '')

const EMAIL_VAL_REL = 'lib/emailValidation.ts'
const REVERSE_TRIAL_REL = 'lib/reverseTrial.ts'
const SIGNUP_REL = 'app/(auth)/signup/page.tsx'
const MODAL_REL = 'components/AuthModal.tsx'

const PARITY_DOMAINS = [
  '1secmail.com',
  '1secmail.net',
  '1secmail.org',
  'mail.tm',
  'minitts.net',
  'dysonc.com',
  'pokemail.net',
  'tempail.com',
  'disposablemail.com',
  'temp-mail.com',
  'temp-mail.net',
]

const MUST_NEVER_BLOCK = [
  'gmail.com',
  'outlook.com',
  'hotmail.com',
  'yahoo.com',
  'icloud.com',
  'proton.me',
  'privaterelay.appleid.com',
  'duck.com',
  'anonaddy.com',
  'joao.anonaddy.com',
  'simplelogin.com',
  'usekineo.com',
  'company-real-us.com',
]

function transpile(src) {
  return ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 },
  }).outputText
}

function loadEmailValidation(src) {
  const mod = { exports: {} }
  new Function('module', 'exports', transpile(src))(mod, mod.exports)
  return mod.exports
}

function extractServerDottedTokens(rtSrc) {
  const start = rtSrc.indexOf('const DISPOSABLE_EMAIL_TOKENS = [')
  const end = rtSrc.indexOf('] as const', start)
  if (start < 0 || end < 0) throw new Error('Âncora DISPOSABLE_EMAIL_TOKENS não encontrada em lib/reverseTrial.ts')
  const block = stripComments(rtSrc.slice(start, end))
  const tokens = []
  for (const m of block.matchAll(/'([a-z0-9.-]+)'/gi)) {
    if (m[1].includes('.')) tokens.push(m[1].toLowerCase())
  }
  return tokens
}

function loadServerCheck(rtSrc, clientMod) {
  const imp = rtSrc.match(/^import \{ isDisposableEmail as (\w+) \} from '@\/lib\/emailValidation'$/m)
  const alias = imp ? imp[1] : null
  const ini = rtSrc.indexOf('const DISPOSABLE_EMAIL_TOKENS = [')
  const fimTok = rtSrc.indexOf('] as const', ini)
  const fnIni = rtSrc.indexOf('export function isDisposableEmail(')
  const fnFim = rtSrc.indexOf('\n}\n', fnIni)
  if (ini < 0 || fimTok < 0 || fnIni < 0 || fnFim < 0) throw new Error('Âncora isDisposableEmail não encontrada em lib/reverseTrial.ts')
  const code = [
    rtSrc.slice(ini, fimTok + '] as const'.length),
    rtSrc.slice(fnIni, fnFim + 3),
    'module.exports = { isDisposableEmail }',
  ].join('\n')
  const mod = { exports: {} }
  const names = ['module', 'exports']
  const vals = [mod, mod.exports]
  if (alias) { names.push(alias); vals.push(clientMod.isDisposableEmail) }
  new Function(...names, transpile(code))(...vals)
  return mod.exports
}

function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n')
}

function evaluate(sources) {
  const fails = []
  const check = (cond, msg) => { if (!cond) fails.push(msg) }

  check(
    !/^\s*import\s/m.test(sources[EMAIL_VAL_REL]) && !/\brequire\(/.test(sources[EMAIL_VAL_REL]),
    'R0: lib/emailValidation.ts precisa continuar pura (sem import/require)',
  )

  let clientMod, serverMod, dottedServerTokens
  try {
    clientMod = loadEmailValidation(sources[EMAIL_VAL_REL])
    dottedServerTokens = extractServerDottedTokens(sources[REVERSE_TRIAL_REL])
    serverMod = loadServerCheck(sources[REVERSE_TRIAL_REL], clientMod)
  } catch (e) {
    fails.push(`R0: falha ao carregar módulos: ${e.message}`)
    return fails
  }

  // R1: Todo domínio com ponto bloqueado no servidor (lib/reverseTrial.ts) TAMBÉM é recusado na tela
  check(dottedServerTokens.length >= 15, `R1: esperado >= 15 domínios com ponto em DISPOSABLE_EMAIL_TOKENS, veio ${dottedServerTokens.length}`)
  for (const d of dottedServerTokens) {
    check(clientMod.isDisposableEmail(`user@${d}`) === true, `R1: tela deve recusar domínio do servidor user@${d}`)
    check(clientMod.isDisposableEmail(`user@sub.${d}`) === true, `R1: tela deve recusar subdomínio user@sub.${d}`)
  }

  // R2: Todos os domínios de paridade (incl. família 1secmail vista em 07/12) recusados na tela e no servidor
  for (const d of PARITY_DOMAINS) {
    check(clientMod.DISPOSABLE_DOMAINS.has(d), `R2: ${d} precisa estar em DISPOSABLE_DOMAINS`)
    check(clientMod.isDisposableEmail(`lead@${d}`) === true, `R2: tela recusa lead@${d}`)
    check(clientMod.isDisposableEmail(`LEAD@MAIL.${d.toUpperCase()}.`) === true, `R2: tela recusa caixa alta + subdomínio + ponto FQDN em ${d}`)
    check(serverMod.isDisposableEmail(`lead@${d}`) === true, `R2: servidor recusa lead@${d}`)
  }

  // R3: Zero falso positivo em provedores reais e aliases/relays
  for (const d of MUST_NEVER_BLOCK) {
    check(clientMod.isDisposableEmail(`real@${d}`) === false, `R3: falso positivo na tela para real@${d}`)
    check(serverMod.isDisposableEmail(`real@${d}`) === false, `R3: falso positivo no servidor para real@${d}`)
  }

  // R4: /signup e AuthModal bloqueiam isDisposableEmail ANTES de supabase.auth.signUp e /api/send-welcome
  for (const rel of [SIGNUP_REL, MODAL_REL]) {
    const code = stripComments(sources[rel])
    const h = code.indexOf('async function handleSignup(')
    const chk = h >= 0 ? code.indexOf('if (isDisposableEmail(email)) {', h) : -1
    const sup = h >= 0 ? code.indexOf('supabase.auth.signUp(', h) : -1
    const wel = h >= 0 ? code.indexOf("'/api/send-welcome'", h) : -1
    check(chk > h && sup > chk, `R4(${rel}): isDisposableEmail deve rodar antes de supabase.auth.signUp`)
    check(wel > sup, `R4(${rel}): /api/send-welcome só depois do signUp (bloqueado por isDisposableEmail)`)
  }

  return fails
}

const base = {
  [EMAIL_VAL_REL]: read(EMAIL_VAL_REL),
  [REVERSE_TRIAL_REL]: read(REVERSE_TRIAL_REL),
  [SIGNUP_REL]: read(SIGNUP_REL),
  [MODAL_REL]: read(MODAL_REL),
}

const baseFails = evaluate(base)
if (baseFails.length > 0) {
  console.error('FALHA NA FONTE REAL:\n' + baseFails.map((x) => '  ✗ ' + x).join('\n'))
  process.exit(1)
}
console.log('BASE OK · R0–R4 verdes (paridade tela ↔ servidor para 1secmail.* + domínios fixos do servidor).')

function mutateOnce(rel, from, to, id) {
  const src = base[rel]
  if (!src.includes(from)) throw new Error(`Mutante ${id}: âncora não encontrada em ${rel}`)
  return { ...base, [rel]: src.replace(from, to) }
}

const MUTANTS = [
  ['M1 remove 1secmail.com da tela', () => mutateOnce(EMAIL_VAL_REL, "  '1secmail.com',\n", '', 'M1')],
  ['M2 remove mail.tm da tela', () => mutateOnce(EMAIL_VAL_REL, "  'mail.tm',\n", '', 'M2')],
  ['M3 remove minitts.net da tela', () => mutateOnce(EMAIL_VAL_REL, "  'minitts.net',\n", '', 'M3')],
  ['M4 desliga recusa de subdomínio na tela', () => mutateOnce(EMAIL_VAL_REL, "return Array.from(DISPOSABLE_DOMAINS).some((d) => domain.endsWith('.' + d))", 'return false', 'M4')],
  ['M5 falso positivo adicionando duck.com', () => mutateOnce(EMAIL_VAL_REL, "  '1secmail.com',\n", "  '1secmail.com',\n  'duck.com',\n", 'M5')],
  ['M6 remove guarda isDisposableEmail em /signup', () => mutateOnce(SIGNUP_REL, 'if (isDisposableEmail(email)) {', 'if (false && isDisposableEmail(email)) {', 'M6')],
]

let killed = 0
for (const [desc, make] of MUTANTS) {
  const f = evaluate(make())
  if (f.length === 0) {
    console.error(`MUTANTE SOBREVIVEU: ${desc}`)
    process.exit(1)
  }
  killed++
  console.log(`  ✓ morto (${desc}) -> ${f[0]}`)
}

console.log(`\nPASS · test-fluxo-10x-0912-1-descartaveis: R0–R4 OK · ${killed}/${MUTANTS.length} mutantes mortos.`)
