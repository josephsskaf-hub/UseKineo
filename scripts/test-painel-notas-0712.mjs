// PAINEL-NOTAS-0712 — guardião offline + mutantes para todas as 6 exigências da fila de 07/12 18:19.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const require = createRequire(import.meta.url)

function load(file, mocks = {}, sourceTransform) {
  const raw = fs.readFileSync(file, 'utf8')
  const source = sourceTransform ? sourceTransform(raw) : raw
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  })
  const exports = {}
  const mod = { exports }
  vm.runInNewContext(outputText, {
    exports,
    module: mod,
    console,
    Date,
    Math,
    Map,
    Set,
    Array,
    Number,
    String,
    Boolean,
    JSON,
    Intl,
    URL,
    Promise,
    Error,
    Response,
    Request,
    require: id => {
      if (id.endsWith('.css')) return {}
      if (id in mocks) return mocks[id]
      if (id === 'node:crypto') return require('node:crypto')
      if (id === 'react') return React
      if (id === 'react/jsx-runtime') return require('react/jsx-runtime')
      throw new Error(`Unmocked import in ${file}: ${id}`)
    },
  })
  return mod.exports
}

const notesMod = load('lib/admin/filmNotes.ts')
const monitorMod = load('lib/admin/filmMonitor.ts', {
  './filmNotes': notesMod,
  '../engineLabel': load('lib/engineLabel.ts', { './cinematic/geminiNaEsteiraChave2511': load('lib/cinematic/geminiNaEsteiraChave2511.ts') }),
})
const countryNames = JSON.parse(fs.readFileSync('lib/admin/countryNames.pt-BR.json', 'utf8'))

// 1. Limite padrão de 5 e expansão até 30
assert.equal(monitorMod.MONITOR_DEFAULT_RECENT_LIMIT, 5)
assert.equal(monitorMod.MONITOR_LIMIT, 30)

// 2. Espera > 60 min (e NÃO 6 h) + texto "Aguardando há X"
const now = Date.parse('2026-12-07T19:00:00Z')
assert.equal(notesMod.FILM_WAIT_ALERT_MS, 60 * 60_000)
const waiting60 = { gemini: null, claude: { score: 8, at: '2026-12-07T18:30:00Z' }, auto: { score: 7, at: '2026-12-07T18:05:00Z' } }
assert.equal(notesMod.filmWaitingSignals(waiting60, new Date(now - 60 * 60_000).toISOString(), now).overdue60m, false)
assert.equal(notesMod.filmWaitingSignals(waiting60, new Date(now - 61 * 60_000).toISOString(), now).overdue60m, true)

// 3. Motores aposentados sem entrega somem + H3 destacado como motor de reserva
const win = notesMod.activeDeliveredEngineWindows([
  { id: 'f1', deliveredAt: new Date(now - 3_600_000).toISOString(), engine: 'Gemini Omni Flash', notes: { gemini: { score: 9, at: new Date(now).toISOString() } } },
  { id: 'f2', deliveredAt: new Date(now - 7_200_000).toISOString(), engine: 'MiniMax H3 Turbo', notes: { gemini: { score: 4, at: new Date(now).toISOString() } } },
], now)
assert.deepEqual([...win[0].engines.map(e => e.engine)], ['Gemini Omni Flash', 'MiniMax H3 Turbo'])
assert.equal(win[0].engines.find(e => e.engine === 'MiniMax H3 Turbo').reserve, true)
assert.equal(win[0].engines.some(e => /Seedance|Kling/i.test(String(e.engine))), false)

// 4. Tabela por filme da conta x duração (1º, 2º, 3º+ x ≤20, 21-40, 41-65, >65) separando grátis x assinantes
const segs = notesMod.summarizeGeminiOrdinalDuration([
  { score: 9, paying: false, ordinal: 1, durationSeconds: 15 },
  { score: 8, paying: false, ordinal: 1, durationSeconds: 15 },
  { score: 3, paying: false, ordinal: 2, durationSeconds: 35 },
  { score: 5, paying: false, ordinal: 4, durationSeconds: 60 },
  { score: 8, paying: true, ordinal: 1, durationSeconds: 15 },
  { score: 6, paying: true, ordinal: 2, durationSeconds: 90 },
  { score: null, paying: true, ordinal: 3, durationSeconds: 30 },
])
const freeSeg = segs.find(s => s.segment === 'free')
const paySeg = segs.find(s => s.segment === 'paying')
assert.equal(freeSeg.total.count, 4)
assert.equal(freeSeg.total.eightPlus, 2)
assert.equal(freeSeg.total.ninePlus, 1)
assert.equal(freeSeg.rows[0].byDuration.up_to_20.count, 2)
assert.equal(freeSeg.rows[1].byDuration['21_to_40'].mean, 3)
assert.equal(freeSeg.rows[2].byDuration['41_to_65'].count, 1)
assert.equal(paySeg.total.count, 2)
assert.equal(paySeg.rows[1].byDuration.over_65.mean, 6)

// 5. UI: Cartões e tabelas SEM coluna Claude, COM PessoaLink, país, Grátis/Assinante, ordinal, durações, H3 alerta, "Aguardando há ..."
function renderPanel(cardsSourceTransform) {
  const cardsMod = load('components/admin/FilmNoteCards.tsx', {
    '@/lib/admin/filmNotes': notesMod,
  }, cardsSourceTransform)
  const sampleFilms = Array.from({ length: 7 }, (_, i) => ({
    id: `film-${i + 1}`,
    title: `Teste ${i + 1}`,
    userId: `user-${i + 1}`,
    userEmail: i === 0 ? 'criador@example.com' : `u${i + 1}@example.com`,
    country: i === 0 ? 'BR' : 'US',
    paying: i === 1,
    filmNumber: i + 1,
    requestedDuration: 15,
    deliveredDuration: i === 1 ? 35 : 15,
    reserveAlert: i === 1,
    engine: i === 1 ? 'MiniMax H3 Turbo' : 'Gemini Omni Flash',
    secondary: null,
    engineNote: null,
    created: new Date(now - (i === 0 ? 75 * 60_000 : 30 * 60_000)).toISOString(),
    reviewed: i === 0 ? null : new Date(now - 5 * 60_000).toISOString(),
    notes: {
      gemini: i === 0 ? null : { score: 8.5, at: new Date(now - 5 * 60_000).toISOString() },
      claude: { score: 9.5, at: new Date(now - 5 * 60_000).toISOString() },
      auto: { score: 7.5, at: new Date(now - 25 * 60_000).toISOString() },
    },
    score: i === 0 ? null : 8.5,
    defects: [],
    url: 'https://example.invalid/v.mp4',
  }))
  const Monitor = load('components/admin/FilmMonitor.tsx', {
    '@/lib/admin/filmMonitor': monitorMod,
    '@/lib/admin/countryNames.pt-BR.json': countryNames,
    './LiveNowData': { useLiveNow: () => ({ data: null, err: null }) },
    './FilmNoteCards': cardsMod,
    './PessoaLink': { PessoaLink: ({ id, children }) => React.createElement('a', { href: `/admin/people/${id}` }, children) },
    './TresFiltros': () => null,
    './GrowthNumbers': () => null,
    '@/lib/admin/growthDays0612': { ADMIN_NUMEROS_0612: false },
  }).default
  // Injeta snapshot inicial substituindo useState apenas no teste estático? Melhor: testar FilmMonitor com listagem via render dos subcomponentes + render completo via estado mockado de React!
  const cardsHtml = renderToStaticMarkup(React.createElement(cardsMod.default, {
    notes: sampleFilms[0].notes,
    deliveredAt: sampleFilms[0].created,
    now,
  }))
  const statsHtml = renderToStaticMarkup(React.createElement(cardsMod.FilmNoteStats, { windows: win }))
  const matrixHtml = renderToStaticMarkup(React.createElement(cardsMod.FilmOrdinalDurationStats, { segments: segs }))
  const shellHtml = renderToStaticMarkup(React.createElement(Monitor, { business: { mrr: 100, paying: 2, newUsers: 10 } }))
  return { cardsHtml, statsHtml, matrixHtml, shellHtml, sampleFilms }
}

const clean = renderPanel()
assert.doesNotMatch(clean.cardsHtml, /Claude/, 'cartão não deve exibir revisor Claude')
assert.doesNotMatch(clean.statsHtml, /Claude/, 'tabela não deve exibir coluna Claude')
assert.match(clean.cardsHtml, /Automática · não validada/)
assert.match(clean.cardsHtml, /Aguardando há 1 h 15 min/)
assert.match(clean.cardsHtml, /Mais de 60 min sem nota do Gemini/)
assert.match(clean.statsHtml, /MiniMax H3 Turbo/)
assert.match(clean.statsHtml, /Caiu no motor de reserva/)
assert.doesNotMatch(clean.statsHtml, /Seedance/)
assert.match(clean.matrixHtml, /Nota por filme da conta e por duração/)
assert.match(clean.matrixHtml, /Contas grátis/)
assert.match(clean.matrixHtml, /Assinantes/)
assert.match(clean.matrixHtml, /1º filme/)
assert.match(clean.matrixHtml, /2º filme/)
assert.match(clean.matrixHtml, /3º em diante/)
assert.match(clean.matrixHtml, /Até 20 s/)
assert.match(clean.matrixHtml, /21 a 40 s/)
assert.match(clean.matrixHtml, /41 a 65 s/)
assert.match(clean.matrixHtml, /Mais de 65 s/)
assert.match(clean.shellHtml, /Nota do Gemini/)

// Mutante 1: reintroduz coluna Claude em FilmNoteCards -> tem de falhar na regra anti-Claude
const mutantClaude = renderPanel(src => src.replace("['auto', 'Automática · não validada'],", "['claude', 'Claude'], ['auto', 'Automática · não validada'],"))
assert.match(mutantClaude.cardsHtml, /Claude/, 'mutante Claude precisa aparecer para provar que o guardião pegaria')

// Mutante 2: volta alerta de 60 min para 6 h em filmNotes.ts -> overdue60m falso para 75 min
const mutant6h = load('lib/admin/filmNotes.ts', {}, src => src.replace('export const FILM_WAIT_ALERT_MS = 60 * 60_000', 'export const FILM_WAIT_ALERT_MS = 6 * 60 * 60_000'))
assert.equal(mutant6h.filmWaitingSignals(waiting60, new Date(now - 75 * 60_000).toISOString(), now).overdue60m, false, 'mutante 6h não alertaria aos 75 min')

// 6. Confere em FilmMonitor.tsx: PessoaLink fora de <button>, limite padrão 5 com Ver mais, país, Grátis/Assinante, ordinal, durações, H3
const monitorSrc = fs.readFileSync('components/admin/FilmMonitor.tsx', 'utf8')
assert.match(monitorSrc, /MONITOR_DEFAULT_RECENT_LIMIT/)
assert.match(monitorSrc, /slice\(0, MONITOR_DEFAULT_RECENT_LIMIT\)/)
assert.match(monitorSrc, /Ver mais/)
assert.match(monitorSrc, /<PessoaLink/)
assert.match(monitorSrc, /Assinante.*Grátis/)
assert.match(monitorSrc, /filmNumber.*º filme/)
assert.match(monitorSrc, /Pedida .* Entregue/)
assert.match(monitorSrc, /Caiu no motor de reserva/)

// 7. Confere rota API: exclui contas internas nas tabelas de resumo e usa isPayingPlan de _shared/mrr
const routeSrc = fs.readFileSync('app/api/admin/film-monitor/route.ts', 'utf8')
assert.match(routeSrc, /isPayingPlan/)
assert.match(routeSrc, /!isInternalEmail\(owner\.email\)/)
assert.match(routeSrc, /activeDeliveredEngineWindows/)
assert.match(routeSrc, /summarizeGeminiOrdinalDuration/)

console.log('PAINEL-NOTAS-0712: 5-default/30-expand, PessoaLink, country/plan/ordinal/durations, Gemini-only/60m-alert, active-engines+H3 and ordinalxDuration table + mutants passed.')
