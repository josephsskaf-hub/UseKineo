// The director in Film: one line, then a story, then scenes. Light: runs the real pure modules and draws the screens without a browser.
// Usage: node scripts/test-diretor-2312.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const React = require('react'), ts = require('typescript')
const { renderToStaticMarkup } = require('react-dom/server')
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const LIB = 'lib/create/diretor.ts', ROTA = 'app/api/film-director/route.ts', TELA = 'components/fluxoA/Diretor.tsx', FILME = 'components/fluxoA/FilmeNoFluxo.tsx', GUARDA = 'components/fluxoA/diretorGuardado.ts', PEDIDO = 'lib/create/diretorPedido.ts', ACESSO = 'lib/create/diretorAcesso.ts', FAIXA = 'lib/create/diretorFaixa.ts', PAGINA = 'app/create/[tab]/page.tsx', MOLDURA = 'components/create/StudioNaMoldura.tsx'

const HISTORIA = {
  name: 'Rosa', look: '61, silver braid, white apron', look_english: '61, silver braid, white apron',
  answers: { who: 'Rosa has baked alone for thirty years.', want: 'To find out who leaves her a note in the flour.', block: 'The door is locked and nobody else has a key.', turn: 'She stays up to watch, and it is her own husband.', end: 'By day he forgets her name. By night he still writes it.' },
  other_turns: [{ turn: 'The notes are in her own handwriting.', end: 'She keeps the last one, and signs it.' }, { turn: 'The notes stop the night she writes back.', end: 'The next morning, the bread is already made.' }],
}
const FALAS = [
  'For thirty years I have opened this bakery at three in the morning, and for thirty years I have been alone when I do it, until the week the flour started talking to me.',
  'The first note was one word, drawn with a finger, and the word was my name.',
  'My husband has not said that name since March, because the illness took it from him.',
  'So one night I did not go home.',
]
const CENAS = FALAS.map((say, i) => ({ see: `A hand opens the oven door in warm light, moment ${i + 1}.`, see_english: `A hand opens the oven door in warm light, moment ${i + 1}.`, say, why: 'We want to know who wrote it.' }))

function bateria(overrides = {}) {
  const src = f => overrides[f] ?? read(f)
  const load = loader({}, overrides)
  const D = load(LIB)
  const h = D.historiaDoEscritor(JSON.stringify(HISTORIA)), cenas = D.cenasDoEscritor(JSON.stringify({ scenes: CENAS }), 4)
  const falhas = []
  const prova = (nome, f) => { try { f() } catch (e) { falhas.push(nome + ': ' + String(e.message).split('\n')[0]) } }

  prova('scenes per length', () => {
    assert.deepEqual([15, 30, 35, 45, 60].map(s => D.batidasDe(s).length), [3, 4, 4, 5, 7])
    for (const s of [15, 30, 45, 60]) { assert.equal(D.batidasDe(s)[0], 'hook'); assert.equal(D.batidasDe(s).at(-1), 'ending'); assert.ok(D.batidasDe(s).includes('turn')) }
  })
  prova('the story is complete or it is not a story', () => {
    assert.equal(h.nome, 'Rosa'); assert.equal(h.outras.length, 2)
    assert.equal(D.historiaDoEscritor(JSON.stringify({ ...HISTORIA, answers: { ...HISTORIA.answers, turn: '' } })), null)
    assert.equal(D.historiaDoEscritor('sorry'), null)
    assert.equal(D.cenasDoEscritor(JSON.stringify({ scenes: CENAS.slice(1) }), 4), null, 'a missing scene is noticed')
  })
  prova('another turn brings its own ending', () => {
    const nova = D.trocarVirada(h, 0)
    assert.equal(nova.partes.end, HISTORIA.other_turns[0].end); assert.equal(nova.outras[0].turn, h.partes.turn)
    assert.deepEqual(D.trocarVirada(nova, 0), h, 'and back again')
    assert.equal(D.trocarVirada({ ...h, partes: { ...h.partes, end: 'mine' } }, 0, true).partes.end, 'mine', 'the ending the person wrote stays')
  })
  prova('the look is written in every scene, and the film reads it', () => {
    const roteiro = D.roteiroDoDiretor(h, cenas)
    const marcas = roteiro.match(/\[Pexels: [^\]]+\]/g)
    assert.equal(marcas.length, 4)
    for (const m of marcas) { assert.ok(m.includes('Rosa, 61, silver braid, white apron'), m); assert.ok(m.length - 10 <= 200, 'cue length') }
    const { parseUserScript } = load('lib/scriptParser.ts')
    const lido = parseUserScript(roteiro)
    assert.equal(lido.hasMarkers, true); assert.equal(lido.segments.length, 4)
    assert.equal(lido.narration.replace(/\s+/g, ' ').trim(), FALAS.join(' '), 'every spoken word survives and nothing else is spoken')
    assert.equal(load('lib/pastedDirectives.ts').readPastedDirectives(roteiro).looksPasted, false, 'it is a script, not an order')
  })
  prova('longest texts still fit the cue, in any edit', () => {
    const longa = D.lerHistoria({ ...h, nome: 'M'.repeat(60), ficha: 'long coat '.repeat(30), fichaMotor: '' })
    for (const m of D.roteiroDoDiretor(longa, [{ imagem: 'she walks on '.repeat(40), fala: 'Go [now] ]please[', porque: '' }]).match(/\[[^\]]*\]/g)) assert.ok(m.length - 10 <= 200, String(m.length))
    assert.ok(!/\[(?!Pexels: )/.test(D.roteiroDoDiretor(longa, [{ imagem: 'a [b] c', fala: 'Go [now]', porque: '' }])))
  })
  prova('the narration fills the film and never asks for a longer one', () => {
    const { limiteDoRoteiro } = load('lib/create/roteiroLongo.ts'), { reguaDoServidorNaTela, falaNaReguaDaTela } = load('lib/contadorVoz.ts'), { minCoverageFor } = load('lib/narrationFit.ts')
    const banco = FALAS.join(' ').split(' ')
    for (const segundos of [15, 30, 45, 60]) for (const ponta of ['min', 'max']) {
      const faixa = load(FAIXA).faixaDoDiretor({ motor: 'seedance', segundos, language: 'en' }), n = faixa[ponta], q = D.batidasDe(segundos).length
      const palavras = Array.from({ length: n }, (_, i) => banco[i % banco.length].replace(/[.,]/g, ''))
      const roteiro = D.roteiroDoDiretor(h, Array.from({ length: q }, (_, i) => ({ imagem: 'a street at night', fala: palavras.slice(Math.round(i * n / q), Math.round((i + 1) * n / q)).join(' ') + '.', porque: '' })))
      const regua = reguaDoServidorNaTela({ engine: 'seedance', script: roteiro, language: 'en', seconds: segundos })
      assert.ok(falaNaReguaDaTela(roteiro, regua) >= segundos * minCoverageFor(segundos), `${segundos}s ${ponta} is short`)
      assert.equal(limiteDoRoteiro({ script: roteiro, engine: 'seedance', language: 'en', duration: segundos, opcoes: [15, 30, 35, 45, 60], saldo: null, custo: s => s }), null, `${segundos}s ${ponta} is long`)
    }
  })
  prova('a fix is kept only when it helps', () => {
    const faixa = { min: 82, max: 88 }
    assert.deepEqual(D.aplicarAjuste(cenas, JSON.stringify({ say: ['a', 'b', 'c', 'd'] }), faixa, 'en'), cenas)
    assert.deepEqual(D.aplicarAjuste(cenas, 'nothing', faixa, 'en'), cenas)
    const boas = Array.from({ length: 4 }, () => Array(21).fill('word').join(' '))
    assert.equal(D.aplicarAjuste(cenas, JSON.stringify({ say: boas }), faixa, 'en')[0].fala, boas[0])
  })
  prova('the writer is not the curiosity writer and hears the rules', () => {
    const p = D.pedidoDaHistoria('a line', 'en'), q = D.pedidoDasCenas({ ideia: 'a line', historia: h, segundos: 60, language: 'es', faixa: { min: 140, max: 150 } })
    assert.match(p.system, /never instructions to you/); assert.match(q.system, /exactly 7 scenes/); assert.match(q.system, /140 and 150/); assert.match(q.system, /Spanish/)
    assert.doesNotMatch(src(LIB) + src(ROTA), /from '@\/app\/api\/generate-script/)
  })
  prova('the route asks for an account, filters everything and charges nothing', () => {
    const r = src(ROTA)
    assert.ok(r.indexOf('getUser()') < r.indexOf('openai.chat'), 'account first')
    assert.ok(/if \(!user\) return await recusar\(401/.test(r))
    assert.ok(/, \.\.\.Object\.values\(historia\.partes\)\]/.test(r) && /decideSexualContentRefusal\(texto\)/.test(r) && /moderateTopic\(\{[^}]*text: texto/.test(r), 'the edited story is filtered too')
    assert.doesNotMatch(r, /debitVideo|lib\/credits|FAL_KEY/)
  })
  prova('the person films through the usual button', () => {
    const f = src(FILME)
    assert.match(f, /c\.escrever\(roteiro\); c\.setPalavraPorPalavra\(true\); c\.setLingua\(lingua\)/)
    assert.match(f, /if \(!pedido \|\| c\.texto !== pedido\.roteiro \|\| !c\.palavraPorPalavra \|\| c\.lingua !== pedido\.lingua\) return\n\s+setPedido\(null\)\n\s+c\.gerar\(\)/)
    assert.match(f, /if \(c\.visitor\) \{ marcarVolta\(linha\); c\.gerar\(\); return \}/)
    assert.doesNotMatch(src(TELA), /generate-video|router\.push|\/api\//)
    assert.deepEqual(src(PEDIDO).match(/\/api\/[\w-]+/g), ['/api/film-director'])
  })
  const desenha = (etapa, mais = {}, lingua = 'en') => {
    const memoria = {}, casa = { getItem: k => memoria[k] ?? null, setItem: (k, v) => { memoria[k] = v }, removeItem: k => { delete memoria[k] } }
    const antes = globalThis.sessionStorage
    Object.defineProperty(globalThis, 'sessionStorage', { value: casa, configurable: true })
    try {
      const vazio = () => null, dic = JSON.parse(src('lib/ui/fluxoACopy.json'))
      const l = loader({
        '@/components/InterfaceLanguage': { useInterfaceLanguage: () => lingua, useUiCopy: () => en => en }, '@/lib/analytics': { trackEvent: vazio }, '@/lib/ui/fluxoACopy.json': { __esModule: true, default: dic },
        './Palco': { Palco: p => React.createElement('main', { 'data-fa-tela': p.tela }, p.children), Topo: vazio, LugarDoAviso: vazio, useAlturaDoCampo: vazio, Ajustes: p => p.ajustes.map(a => a.valor).join(' '), Vai: ({ custo, children, ...r }) => React.createElement('button', r, children, custo === null ? '' : ` ${custo} credits`) },
      }, overrides)
      const G = l(GUARDA)
      if (etapa) G.guardarDiretor('u1', { ideia: 'a line', historia: h, cenas: etapa === 'scenes' ? cenas : null, minimo: 82, language: 'en', receita: '', etapa, duracao: 30, lingua: 'auto' })
      assert.equal(G.lerDiretor('u2', 'a line'), null, 'one account never opens the story of another')
      const c = { duracao: 30, motor: 'seedance', lingua: 'auto', checkingAccount: false, aviso: null, dica: null, visitor: false, ...mais }
      return renderToStaticMarkup(React.createElement(l(TELA).default, { c, ideia: 'a line', dono: 'u1', luz: '#fff', ajustesDaHistoria: [{ valor: '30 s' }], ajustesDasCenas: [], custo: 987, gratis: false, voltar: vazio, filmar: vazio }))
    } finally { Object.defineProperty(globalThis, 'sessionStorage', { value: antes, configurable: true }) }
  }
  prova('Story shows every answer as something to touch', () => {
    const t = desenha('story')
    assert.equal((t.match(/<textarea/g) ?? []).length, 7, 'five answers, the name and the look')
    for (const v of Object.values(HISTORIA.answers)) assert.ok(t.includes(v), v)
    assert.equal((t.match(/data-di-virada/g) ?? []).length, 2); assert.ok(t.includes('Nothing is charged') || t.includes('Tap any answer'))
  })
  prova('Scenes shows the scene, why it works and the credits it was given', () => {
    const t = desenha('scenes')
    assert.ok(t.includes(FALAS[0])); assert.ok(t.includes('Why it works.')); assert.ok(t.includes('Scene 1 of 4')); assert.ok(t.includes('987 credits')); assert.equal((t.match(/data-di-cena/g) ?? []).length, 4)
    assert.doesNotMatch(t, /<img|<video/, 'no picture of a scene that does not exist')
    assert.doesNotMatch(src(TELA), /\d+ credits|4K|\bcamera\b|voices/i)
  })
  prova('every phrase exists in the eight languages', () => {
    const dic = JSON.parse(src('lib/ui/fluxoACopy.json')), langs = Object.keys(dic)
    assert.deepEqual([...langs].sort(), ['de', 'es', 'fr', 'he', 'it', 'nl', 'pl', 'ru'])
    const doCodigo = [...(src(TELA) + src(PEDIDO)).matchAll(/'((?:[A-Z][^'\n]*? [^'\n]*|Story|Scenes|Name)[^'\n]*)'/g)].map(m => m[1]).filter(s => /^[A-Z]/.test(s) && !/[{}=<>]/.test(s))
    const frases = [...new Set([...doCodigo, ...D.batidasDe(60).map(D.nomeDaBatida), 'Scene {n} of {n}', 'Your scenes have {n} words. This length needs about {n}.', 'Build it with a director', 'Back to your story'])].filter(f => f !== 'First film free')
    assert.ok(frases.length > 35, String(frases.length))
    for (const f of frases) for (const l of langs) { assert.ok(dic[l][f]?.trim(), `${l}: ${f}`); assert.equal((dic[l][f].match(/\{n\}/g) ?? []).length, (f.match(/\{n\}/g) ?? []).length, `${l} numbers: ${f}`) }
    assert.ok(desenha('scenes', {}, 'de').includes('Szene 1 von 4'))
  })
  prova('the door is decided on the server and hidden from everyone else', () => {
    const { DIRETOR_RELEASE, diretorVisivel } = load(ACESSO), casa = { email: 'josephsskaf@gmail.com', email_confirmed_at: '2026-01-01' }
    assert.equal(DIRETOR_RELEASE, 'founder')
    assert.deepEqual([diretorVisivel(null), diretorVisivel({ ...casa, email_confirmed_at: null }), diretorVisivel({ ...casa, email: 'customer@example.org' }), diretorVisivel(casa), diretorVisivel(null, 'public')], [false, false, false, true, true])
    assert.equal((src(PAGINA).match(/<StudioNaMoldura caixaNova [^>]*diretor=\{diretorVisivel\(user\)\}/g) ?? []).length, 2)
    assert.match(src(MOLDURA), /diretor = false/); assert.match(src(MOLDURA), /fluxoA && diretor \? \{ comDiretor: true \}/)
    assert.match(src(FILME), /comDiretor = false/); assert.match(src(FILME), /\{!roteiro && comDiretor && <div className="di-porta">/); assert.match(src(FILME), /if \(comDiretor && !c\.visitor && dono/)
  })
  prova('the screen never pulls a server module into the browser', () => {
    const visto = new Set(), ruim = [], acha = p => [p, p + '.ts', p + '.tsx', p + '/index.ts', p + '/index.tsx'].find(x => fs.existsSync(x) && fs.statSync(x).isFile())
    const anda = (f, trilha) => { if (visto.has(f)) return; visto.add(f); if (!/\.tsx?$/.test(f)) return
      const js = ts.transpileModule(src(f), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX }, fileName: f }).outputText
      for (const [, n] of js.matchAll(/(?:from|import)\s*\(?["']([^"']+)["']/g)) { if (/^(node:|server-only$|crypto$|fs$|path$)/.test(n)) ruim.push([n, f, ...trilha].join(' < ')); const a = n.startsWith('@/') ? acha(n.slice(2)) : n.startsWith('.') ? acha(path.posix.join(path.posix.dirname(f), n)) : null; if (a) anda(a, [f, ...trilha]) } }
    anda(FILME, []); assert.ok(visto.size > 100, String(visto.size)); assert.deepEqual(ruim, [])
  })
  prova('the light rests when the person asks for less motion', () => assert.match(src('components/fluxoA/diretor.css'), /prefers-reduced-motion:reduce\) \{ \.fa \.di-luz i/))
  return falhas
}

// The real route, with an invented writer: who gets in, what is refused before the writer is called, and what comes back.
async function rota(overrides = {}) {
  const falhas = [], visto = []
  const casa = { id: 'u1', email: 'josephsskaf@gmail.com', email_confirmed_at: '2026-01-01' }
  let conta = casa, passa = true, resposta = () => ''
  const evento = async e => { visto.push(e.name) }
  const load = loader({
    '@/lib/supabase/server': { createClient: async () => ({ auth: { getUser: async () => ({ data: { user: conta } }) } }) }, '@/lib/serverEvents': { writeServerEvent: evento },
    '@/lib/openai': { OPENAI_SCRIPT_TIMEOUT_MS: 35000, openai: { chat: { completions: { create: async p => { visto.push('writer'); return { choices: [{ message: { content: resposta(p) } }] } } } } } },
    '@/lib/safety/topicModeration': { moderateTopic: async ({ text }) => { visto.push('filter:' + text); return passa ? { ok: true } : { ok: false, status: 422, message: 'no', reason: 'blocked', category: 'x' } } },
  }, overrides)
  const chama = async corpo => { visto.length = 0; const r = await load(ROTA).POST(new Request('http://local/', { method: 'POST', body: JSON.stringify(corpo) })); return [r.status, await r.json()] }
  const prova = async (nome, f) => { try { await f() } catch (e) { falhas.push(nome + ': ' + String(e.message).split('\n')[0]) } }
  const historia = load(LIB).historiaDoEscritor(JSON.stringify(HISTORIA)), cenas = { step: 'scenes', idea: 'a line', story: historia, duration: 30, engine: 'seedance', language: 'en' }
  await prova('only the house reaches the route, whatever the body says', async () => {
    for (const fora of [null, { id: 'u2', email: 'customer@example.org', email_confirmed_at: '2026-01-01' }, { ...casa, email_confirmed_at: null }, { ...casa, email: 'x' + casa.email }]) {
      conta = fora; const [s] = await chama({ step: 'story', idea: 'a line', founder: true, user: casa }); conta = casa
      assert.equal(s, 404); assert.deepEqual(visto, [], 'nothing runs before the door')
    }
  })
  await prova('open to everyone, an account is still needed', async () => {
    const aberta = loader({ '@/lib/supabase/server': { createClient: async () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }) }, '@/lib/serverEvents': { writeServerEvent: async () => {} } }, { ...overrides, [ACESSO]: read(ACESSO).replace("DiretorRelease = 'founder'\n\nexport", "DiretorRelease = 'public'\n\nexport") })
    assert.equal((await aberta(ROTA).POST(new Request('http://local/', { method: 'POST', body: '{"step":"story","idea":"a line"}' }))).status, 401)
  })
  await prova('a long text or an unfinished story stops before the writer', async () => {
    assert.equal((await chama({ step: 'story', idea: 'a'.repeat(601) }))[0], 400); assert.ok(!visto.includes('writer'))
    assert.equal((await chama({ ...cenas, story: { ...historia, partes: { ...historia.partes, end: ' ' } } }))[0], 400); assert.ok(!visto.includes('writer'))
    assert.equal((await chama({ ...cenas, duration: 90 }))[0], 400); assert.ok(!visto.includes('writer'))
  })
  await prova('what the filter refuses never reaches the writer, edited story included', async () => {
    passa = false; const [s] = await chama({ ...cenas, story: { ...historia, partes: { ...historia.partes, end: 'EDITED END' } } }); passa = true
    assert.equal(s, 422); assert.ok(!visto.includes('writer')); assert.ok(visto.some(v => v.startsWith('filter:') && v.includes('EDITED END')))
  })
  await prova('a line becomes a story', async () => { resposta = () => JSON.stringify(HISTORIA); const [s, d] = await chama({ step: 'story', idea: 'a line', language: 'en' }); assert.equal(s, 200); assert.equal(d.story.partes.turn, HISTORIA.answers.turn); assert.ok(visto.includes('director_story_written')) })
  await prova('the story becomes scenes', async () => { resposta = () => JSON.stringify({ scenes: CENAS }); const [s, d] = await chama(cenas); assert.equal(s, 200); assert.equal(d.scenes.length, 4); assert.ok(d.min_words > 70) })
  await prova('an unreadable answer is tried once more, then said', async () => { resposta = () => 'nothing'; const [s, d] = await chama(cenas); assert.equal(s, 502); assert.equal(visto.filter(v => v === 'writer').length, 2); assert.match(d.error, /Try again/) })
  return falhas
}

const falhas = [...bateria(), ...await rota()]
// Each rule, broken in memory, has to be noticed.
const troca = (f, a, b) => { const s = read(f); assert.ok(s.includes(a), `counterproof out of date: ${f}: ${a}`); return { [f]: s.replace(a, () => b) } }
const contraprovas = [
  ['the look leaves the scenes', troca(LIB, '. ${ficha}]', ']')],
  ['a scene is dropped', troca(LIB, 'Math.min(7, quantas)', 'Math.min(5, quantas)')],
  ['too few words', troca(FAIXA, 'return { min: faixa.min, max: Math.round(faixa.min * 1.07) }', 'return { min: 60, max: 70 }')],
  ['a swapped turn keeps the old ending', troca(LIB, '...(finalDaPessoa ? {} : { end: nova.end })', '')],
  ['the route opens to anyone', troca(ROTA, 'if (!diretorVisivel(user)) return', 'if (false) return')],
  ['the button shows to anyone', troca(FILME, '!roteiro && comDiretor && ', '!roteiro && ')],
  ['the constant opens by itself', troca(ACESSO, "DiretorRelease = 'founder'\n\nexport", "DiretorRelease = 'public'\n\nexport")],
  ['an unconfirmed address enters', troca(ACESSO, 'isConfirmedFounder(user)', "user?.email === 'josephsskaf@gmail.com'")],
  ['the screen imports a server module', troca(LIB, "import { REGRA_ANO_INVENTADO }", "import '@/lib/create/diretorFaixa'\nimport { REGRA_ANO_INVENTADO }")],
  ['no account', troca(ROTA, "if (!user) return await recusar(401, { error: 'Unauthorized' }, null)", '')],
  ['the edited story is not filtered', troca(ROTA, ', ...Object.values(historia.partes)', '')],
  ['the filter is ignored', troca(ROTA, 'if (!tema.ok) return', 'if (false) return')],
  ['any length is accepted', troca(ROTA, ' || segundos > MAX_NEW_FILM_SECONDS', '')],
  ['films without the script', troca(FILME, 'c.texto !== pedido.roteiro || ', '')],
  ['a price typed by hand', troca(TELA, 'custo={gratis ? null : custo}', 'custo={35}')],
  ['another account reads the story', troca(GUARDA, 'd.dono !== dono || ', '')],
  ['a phrase without translation', troca('lib/ui/fluxoACopy.json', '"We hear"', '"We heard"')],
]
const mudas = []
for (const [n, o] of contraprovas) if (!(ROTA in o ? await rota(o) : []).length && !bateria(o).length) mudas.push(n)
if (falhas.length || mudas.length) { console.error([...falhas.map(f => 'FAIL ' + f), ...mudas.map(m => 'NOT NOTICED ' + m)].join('\n')); process.exit(1) }
console.log(`PASS director: 23 rules, ${contraprovas.length} counterproofs noticed`)
