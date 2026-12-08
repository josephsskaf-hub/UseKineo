#!/usr/bin/env node
// KINEO-CADASTRO-RASCUNHO-0812 — guardião executável com mutantes.
// O visitante escreve em /create/film; o texto fica em localStorage `kineo:guest-film:<id>` e o
// cadastro recebe só ?redirect=/create/film?draft=<id>&volta=1. Sem leitura do rascunho, o cartão
// "Your idea is waiting" sumia do /signup. Valida, sem rede, banco ou .env:
//   C1. lib/create/publicEditor.ts grava { draft, at } na mesma chave que o cadastro lê.
//   C2. app/(auth)/signup/page.tsx chama buildSignupGuestFilmPreview com a prova da URL e o
//       localStorage, junta com `urlSavedCreation ?? guestFilmPreview` e desenha UM cartão só.
//   C3. lib/growth/signupGuestFilmPreview.ts recusa texto vazio antes de montar a prévia.
//   B1. Rascunho com texto e menos de 2 h vira prévia (ideia; script quando verbatim).
//   B2. Prova pela URL presente: nada do rascunho (nunca dois cartões).
//   B3. 2 h ou mais, data no futuro ou sem data: nada (igual a restoreFilm).
//   B4. Texto vazio ou só espaços: nada.
//   B5. Caminho que não é /create/film?draft=<id>&volta=1: nada, e o storage nem é lido.
//   M.  Mutantes em memória (âncora única) — todos têm de ficar vermelhos.
// Rodar: node scripts/test-cadastro-rascunho-0812.mjs

import { existsSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const nodeRequire = createRequire(join(ROOT, 'package.json'))
const ts = nodeRequire('typescript')

const HELPER_REL = 'lib/growth/signupGuestFilmPreview.ts'
const PREVIEW_REL = 'lib/growth/signupCreationPreview.ts'
const PAGE_REL = 'app/(auth)/signup/page.tsx'
const EDITOR_REL = 'lib/create/publicEditor.ts'
const AUTH_REDIRECT_REL = 'lib/authRedirect.ts'

const disk = new Map()
const readSrc = (rel) => {
  if (!disk.has(rel)) disk.set(rel, readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n'))
  return disk.get(rel)
}

function resolveFile(rel) {
  for (const cand of [rel, `${rel}.ts`, `${rel}.tsx`, `${rel}/index.ts`]) {
    const abs = join(ROOT, cand)
    if (existsSync(abs) && statSync(abs).isFile()) return cand
  }
  return null
}

function loadModule(entry, overrides = {}) {
  const cache = new Map()
  const load = (rel) => {
    if (cache.has(rel)) return cache.get(rel).exports
    const src = overrides[rel] ?? readSrc(rel)
    const out = ts.transpileModule(src, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
      fileName: rel,
    }).outputText
    const mod = { exports: {} }
    cache.set(rel, mod)
    const req = (spec) => {
      let target = null
      if (spec.startsWith('@/')) target = resolveFile(spec.slice(2))
      else if (spec.startsWith('.')) target = resolveFile(posix.normalize(posix.join(posix.dirname(rel), spec)))
      if (target) return load(target)
      return nodeRequire(spec)
    }
    new Function('require', 'module', 'exports', out)(req, mod, mod.exports)
    return mod.exports
  }
  return load(entry)
}

const count = (src, needle) => src.split(needle).length - 1

function fakeStorage(entries) {
  const map = new Map(Object.entries(entries))
  const reads = []
  return {
    reads,
    getItem(key) {
      reads.push(key)
      return map.has(key) ? map.get(key) : null
    },
  }
}

const NOW = 1_800_000_000_000
const HOUR = 3600_000
const ID = '1b4e28ba-2d1a-4a3b-9c6d-1f2e3d4c5b6a'
const KEY = `kineo:guest-film:${ID}`
const IDEA = 'A lighthouse keeper finds a message in a bottle from his future self.'
const draftValue = (text, at, verbatim = false) => JSON.stringify({ draft: { text, verbatim, duration: 35 }, at })

function runSuite(overrides = {}) {
  const failures = []
  const check = (cond, label) => { if (!cond) failures.push(label) }

  // C1 — quem grava e quem lê falam a mesma chave e o mesmo formato.
  const editor = overrides[EDITOR_REL] ?? readSrc(EDITOR_REL)
  check(editor.includes("const prefix = 'kineo:guest-film:'"), 'C1: publicEditor deve gravar em kineo:guest-film:')
  check(editor.includes('JSON.stringify({ draft, at, '), 'C1: publicEditor deve gravar { draft, at }')

  // C2 — a tela lê o rascunho só como complemento da prova pela URL e desenha um cartão.
  const page = overrides[PAGE_REL] ?? readSrc(PAGE_REL)
  check(page.includes("import { buildSignupGuestFilmPreview } from '@/lib/growth/signupGuestFilmPreview'"),
    'C2: signup deve importar buildSignupGuestFilmPreview')
  check(page.includes('setGuestFilmPreview(buildSignupGuestFilmPreview(nextDestination, savedCreationProof, window.localStorage))'),
    'C2: signup deve ler o rascunho com nextDestination, a prova da URL e o localStorage')
  check(page.includes('const savedCreation = urlSavedCreation ?? guestFilmPreview'),
    'C2: a prova da URL vence; o rascunho só entra quando ela falta')
  check(count(page, '<AuthSavedCreationCard') === 1, 'C2: o cadastro deve desenhar um único AuthSavedCreationCard')
  check(page.includes('<AuthSavedCreationCard preview={savedCreation} />'), 'C2: o cartão deve usar savedCreation')
  check(count(page, 'guestFilmPreview') === 2, `C2: guestFilmPreview só no estado e no ?? (veio ${count(page, 'guestFilmPreview')})`)

  // C3 — trava própria contra texto vazio (não depender só da trava do handoff).
  const helperSrc = overrides[HELPER_REL] ?? readSrc(HELPER_REL)
  check(helperSrc.includes('if (!text) return null'), 'C3: signupGuestFilmPreview deve recusar texto vazio')

  const { buildSignupGuestFilmPreview: build, GUEST_FILM_SIGNUP_PREVIEW_MAX_AGE_MS } = loadModule(HELPER_REL, overrides)
  const { normalizeInternalRedirect } = loadModule(AUTH_REDIRECT_REL, overrides)
  check(GUEST_FILM_SIGNUP_PREVIEW_MAX_AGE_MS === 2 * HOUR, 'B3: prazo do rascunho deve ser 2 h')

  // Destino como o cadastro recebe de publicEditorSignup (com atribuição colada no fim).
  const dest = normalizeInternalRedirect(`/create/film?draft=${ID}&volta=1&utm_source=chatgpt`)
  check(typeof dest === 'string' && dest.startsWith('/create/film?'), `B1: redirect do editor deve sobreviver à normalização (veio ${dest})`)

  // B1
  const fresh = fakeStorage({ [KEY]: draftValue(`  ${IDEA}  `, NOW - 30 * 60_000) })
  const idea = build(dest, null, fresh, NOW)
  check(idea?.kind === 'idea', `B1: rascunho fresco deve virar prévia de ideia (veio ${idea?.kind ?? null})`)
  check(idea?.excerpt?.join(' ').includes('lighthouse keeper'), 'B1: a prévia deve mostrar o texto do rascunho')
  check(fresh.reads.includes(KEY), `B1: deve ler a chave ${KEY}`)
  const almost = build(dest, null, fakeStorage({ [KEY]: draftValue(IDEA, NOW - (2 * HOUR - 60_000)) }), NOW)
  check(almost?.kind === 'idea', 'B1: rascunho de 1h59 ainda aparece')
  const script = build(dest, null, fakeStorage({ [KEY]: draftValue('HOOK: one\nPAYOFF: two', NOW - 60_000, true) }), NOW)
  check(script?.kind === 'script', `B1: rascunho verbatim deve virar prévia de script (veio ${script?.kind ?? null})`)

  // B2
  const urlProof = { kind: 'idea', eyebrow: 'x', heading: 'x', description: 'x', excerpt: ['from url'] }
  check(build(dest, urlProof, fakeStorage({ [KEY]: draftValue(IDEA, NOW - 60_000) }), NOW) === null,
    'B2: com prova pela URL o rascunho não pode gerar segundo cartão')

  // B3
  for (const [label, at] of [['3 h', NOW - 3 * HOUR], ['2 h exatas', NOW - 2 * HOUR], ['futuro', NOW + HOUR], ['sem data', undefined], ['data texto', String(NOW)]]) {
    check(build(dest, null, fakeStorage({ [KEY]: draftValue(IDEA, at) }), NOW) === null, `B3: rascunho ${label} não pode aparecer`)
  }

  // B4
  for (const [label, text] of [['vazio', ''], ['só espaços', '   \n  '], ['não texto', 42]]) {
    check(build(dest, null, fakeStorage({ [KEY]: draftValue(text, NOW - 60_000) }), NOW) === null, `B4: texto ${label} não pode aparecer`)
  }

  // B5
  for (const path of [`/create/film?draft=${ID}`, `/create/clip?draft=${ID}&volta=1`, '/studio/create?welcome=1', `/create/film?draft=nao-e-uuid&volta=1`]) {
    const s = fakeStorage({ [KEY]: draftValue(IDEA, NOW - 60_000) })
    check(build(path, null, s, NOW) === null && s.reads.length === 0, `B5: ${path} não pode ler nem mostrar rascunho`)
  }
  check(build(dest, null, fakeStorage({ [KEY]: '{quebrado' }), NOW) === null, 'B5: JSON quebrado não pode derrubar o cadastro')
  check(build(dest, null, fakeStorage({}), NOW) === null, 'B5: sem rascunho guardado, nada')

  return failures
}

const baseFailures = runSuite()
if (baseFailures.length > 0) {
  console.error('FALHA NA SUITE BASE:')
  for (const f of baseFailures) console.error('  ✗', f)
  process.exit(1)
}
console.log('BASE OK · C1–C3 e B1–B5 verdes.')

function mutateOnce(rel, target, replacement, label) {
  const src = readSrc(rel)
  const parts = src.split(target)
  if (parts.length !== 2) {
    throw new Error(`Âncora do mutante ${label} não é única em ${rel} (ocorrências=${parts.length - 1})`)
  }
  const mutated = parts.join(replacement)
  if (mutated === src) throw new Error(`Mutante ${label} não alterou ${rel}`)
  return { [rel]: mutated }
}

const MUTANTS = [
  {
    id: 'M1',
    desc: 'tira a leitura do localStorage no helper',
    overrides: () => mutateOnce(HELPER_REL,
      'const raw = storage.getItem(GUEST_FILM_DRAFT_KEY_PREFIX + draftId)',
      'const raw = null as string | null', 'M1'),
  },
  {
    id: 'M1b',
    desc: 'a tela deixa de chamar a leitura do rascunho',
    overrides: () => mutateOnce(PAGE_REL,
      'setGuestFilmPreview(buildSignupGuestFilmPreview(nextDestination, savedCreationProof, window.localStorage))',
      'void buildSignupGuestFilmPreview', 'M1b'),
  },
  {
    id: 'M2',
    desc: 'tira o teto de 2 h',
    overrides: () => mutateOnce(HELPER_REL, ' || now - at >= GUEST_FILM_SIGNUP_PREVIEW_MAX_AGE_MS', '', 'M2'),
  },
  {
    id: 'M2b',
    desc: 'teto de 2 h vira 24 h',
    overrides: () => mutateOnce(HELPER_REL,
      'export const GUEST_FILM_SIGNUP_PREVIEW_MAX_AGE_MS = 2 * 3600_000',
      'export const GUEST_FILM_SIGNUP_PREVIEW_MAX_AGE_MS = 24 * 3600_000', 'M2b'),
  },
  {
    id: 'M2c',
    desc: 'aceita rascunho sem data (o "!draftAt ||" do patch original)',
    overrides: () => mutateOnce(HELPER_REL,
      "if (typeof at !== 'number' || at > now || now - at >= GUEST_FILM_SIGNUP_PREVIEW_MAX_AGE_MS) return null",
      "if (typeof at === 'number' && (at > now || now - at >= GUEST_FILM_SIGNUP_PREVIEW_MAX_AGE_MS)) return null", 'M2c'),
  },
  {
    id: 'M3',
    desc: 'mostra o rascunho mesmo com prova pela URL (helper)',
    overrides: () => mutateOnce(HELPER_REL, '  if (urlProof) return null\n', '', 'M3'),
  },
  {
    id: 'M3b',
    desc: 'a tela passa null no lugar da prova da URL',
    overrides: () => mutateOnce(PAGE_REL,
      'buildSignupGuestFilmPreview(nextDestination, savedCreationProof, window.localStorage)',
      'buildSignupGuestFilmPreview(nextDestination, null, window.localStorage)', 'M3b'),
  },
  {
    id: 'M3c',
    desc: 'a tela desenha um segundo cartão com o rascunho',
    overrides: () => mutateOnce(PAGE_REL,
      '<AuthSavedCreationCard preview={savedCreation} />',
      '<AuthSavedCreationCard preview={savedCreation} />\n                )}\n                {guestFilmPreview && (\n                  <AuthSavedCreationCard preview={guestFilmPreview} />', 'M3c'),
  },
  {
    id: 'M3d',
    desc: 'o rascunho passa a vencer a prova da URL',
    overrides: () => mutateOnce(PAGE_REL,
      'const savedCreation = urlSavedCreation ?? guestFilmPreview',
      'const savedCreation = guestFilmPreview ?? urlSavedCreation', 'M3d'),
  },
  {
    id: 'M4',
    desc: 'aceita texto vazio (tira a trava do helper)',
    overrides: () => mutateOnce(HELPER_REL, '    if (!text) return null\n', '', 'M4'),
  },
  {
    id: 'M4b',
    desc: 'aceita texto vazio de ponta a ponta (tira a trava do helper e a do handoff)',
    overrides: () => ({
      ...mutateOnce(HELPER_REL, '    if (!text) return null\n', '', 'M4b'),
      ...mutateOnce(PREVIEW_REL, '  if (!handoff.prompt) return null\n\n  const markerCount', '\n  const markerCount', 'M4b'),
    }),
  },
]

let killed = 0
for (const m of MUTANTS) {
  let f
  try {
    f = runSuite(m.overrides())
  } catch (err) {
    if (String(err?.message).startsWith('Âncora') || String(err?.message).startsWith('Mutante')) throw err
    f = [`exceção: ${err?.message}`]
  }
  if (f.length === 0) {
    console.error(`MUTANTE SOBREVIVEU: ${m.id} (${m.desc})`)
    process.exit(1)
  }
  killed++
  console.log(`  ✓ ${m.id} morto (${m.desc}) -> ${f[0]}`)
}

console.log(`\nPASS · test-cadastro-rascunho-0812: C1–C3 e B1–B5 OK · ${killed}/${MUTANTS.length} mutantes mortos.`)
