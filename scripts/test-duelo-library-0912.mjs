#!/usr/bin/env node
// KINEO-DUELO-LIBRARY-0912 — guardião + 8 mutantes da nova Library ("Screening Room · Luz de set").
// Rodar: node scripts/test-duelo-library-0912.mjs

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const requireFromRepo = createRequire(join(ROOT, 'package.json'))
const ts = requireFromRepo('typescript')

const read = (rel) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r/g, '')

const PURE_REL = 'lib/library/libraryCinema0912.ts'
const SERVER_REL = 'lib/library/libraryEpisode2Server.ts'
const UI_REL = 'components/library/LibraryCinema0912.tsx'
const CSS_REL = 'components/library/libraryCinema0912.css'
const PAGE_REL = 'app/(dashboard)/library/page.tsx'

function transpile(src) {
  return ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText
}

function loadPure(src) {
  const stubs = {
    '@/lib/internalAccounts': {
      contaDaCasaExata: (email) => (email ?? '').trim().toLowerCase() === 'josephsskaf@gmail.com',
    },
    '@/lib/engineLabel': {
      engineLabelFor: (q, e) => {
        if (e === 'gemini_omni_flash' || e === 'omni') return 'Gemini Omni Flash 1.2'
        if (e === 'kling4') return 'Kling 4.0'
        if (q === 'seedance' || q === 'cinematic_ai') return 'Seedance 1.5'
        return null
      },
    },
    '@/lib/proximoEpisodioLink': {
      motorDoStudio: (q) => (q === 'cinematic_ai' ? 'seedance' : q || 'seedance'),
      duracaoDoStudio: (_e, s) => String(s || 15),
      linkDoProximoEpisodio: (p) =>
        p.prompt && p.prompt.length >= 12
          ? `/studio?engine=${p.engine || 'seedance'}&duration=${p.duration || '15'}&script_mode=ai&prompt=${encodeURIComponent(p.prompt)}&series=1&continuation_source=next_episode_button`
          : null,
    },
  }
  const mod = { exports: {} }
  const req = (id) => {
    if (id in stubs) return stubs[id]
    throw new Error(`Unexpected require: ${id}`)
  }
  new Function('require', 'module', 'exports', transpile(src))(req, mod, mod.exports)
  return mod.exports
}

function evaluate(sources) {
  const fails = []
  const check = (cond, msg) => { if (!cond) fails.push(msg) }

  let pure
  try {
    pure = loadPure(sources[PURE_REL])
  } catch (e) {
    return [`R0: falha ao carregar ${PURE_REL}: ${e.message}`]
  }

  // R1: Chave nasce em 'internal' (só conta da casa exata)
  check(pure.LIBRARY_CINEMA_0912_MODE === 'public', `R1: LIBRARY_CINEMA_0912_MODE deve ser 'public' (dono 09/12 abriu a todos), veio ${pure.LIBRARY_CINEMA_0912_MODE}`)
  check(pure.libraryCinema0912Ativo('customer@gmail.com') === true, 'R1: cliente externo vê a Library nova em public')
  check(pure.libraryCinema0912Ativo('josephsskaf@gmail.com', 'internal') === true, 'R1: casa exata ativa em internal')
  check(pure.libraryCinema0912Ativo('customer@gmail.com', 'internal') === false, 'R1: cliente externo bloqueado em internal')
  check(pure.libraryCinema0912Ativo('test999@gmail.com', 'internal') === false, 'R1: test* LIKE não vaza em internal')
  check(pure.libraryCinema0912Ativo('josephsskaf@gmail.com', 'off') === false, 'R1: off desliga até para casa')
  check(pure.libraryCinema0912Ativo('customer@gmail.com', 'public') === true, 'R1: public libera para todos')

  // R2: Ordem real das fontes do episódio 2 (next_episode_written -> season_written -> film_title honesto)
  const rWritten = pure.resolverFonteEpisodio2({
    written: {
      title: 'The Signal Beneath the Fog',
      script: 'HOOK\nAt 3:14 a.m., the lighthouse bell rang three times with nobody inside the tower.\nPAYOFF\nAnd the foghorn answered from underwater.',
      words: 24,
      episodeNumber: 2,
    },
    season: { title: 'Season Title Should Lose', seed: 'Season seed' },
    filmTitle: 'The Lighthouse Keeper',
    completedFilmCount: 1,
  })
  check(rWritten?.source === 'next_episode_written', 'R2: next_episode_written vence season_written')
  check(rWritten?.episodeTitle === 'The Signal Beneath the Fog', 'R2: preserva título gravado')
  check(Boolean(rWritten?.scriptPreview) && !rWritten.scriptPreview.includes('HOOK'), 'R2: prévia limpa remove marcador HOOK')

  const rSeason = pure.resolverFonteEpisodio2({
    written: null,
    season: { title: 'The Second Storm', seed: 'The harbor wakes to an empty pier.' },
    filmTitle: 'The Lighthouse Keeper',
    completedFilmCount: 1,
  })
  check(rSeason?.source === 'season_written', 'R2: season_written é a 2ª fonte')
  check(rSeason?.episodeTitle === 'The Second Storm', 'R2: preserva título da temporada')

  const rFallback = pure.resolverFonteEpisodio2({
    written: null,
    season: null,
    filmTitle: 'The Lighthouse Keeper',
    completedFilmCount: 1,
  })
  check(rFallback?.source === 'film_title', 'R2: sem roteiro gravado cai no fallback honesto')
  check(rFallback?.episodeTitle === null && rFallback?.scriptPreview === null, 'R2: fallback honesto nunca inventa título nem roteiro')

  // R3: Com saldo -> editor preenchido (sem auto-start); sem saldo -> /pricing (sem preço literal)
  const baseDraft = {
    parentVideoId: '11111111-1111-4111-8111-111111111111',
    parentTitle: 'The Lighthouse Keeper',
    parentThumbnailUrl: '/previews/site-novo-0812/navio-tempestade-ff52f3d4.webp',
    parentVideoUrl: '/previews/site-novo-0812/navio-tempestade-ff52f3d4.mp4',
    parentEngineLabel: 'Gemini Omni Flash 1.2',
    parentQualityMode: 'cinematic_ai',
    parentDuration: 15,
    episodeNumber: 2,
    source: 'next_episode_written',
    episodeTitle: 'The Signal Beneath the Fog',
    scriptPreview: 'At 3:14 a.m., the lighthouse bell rang three times with nobody inside.',
    fullScript: 'HOOK\nAt 3:14 a.m., the lighthouse bell rang three times with nobody inside.',
    words: 24,
    balance: 20,
    estimatedCost: 10,
  }
  const withBalance = pure.buildEpisode2CardModel(baseDraft)
  check(withBalance.needsPlan === false, 'R3: saldo 20 >= custo 10 não exige plano')
  check(withBalance.ctaHref.startsWith('/studio?'), `R3: CTA com saldo abre editor /studio?, veio ${withBalance.ctaHref}`)
  check(!withBalance.ctaHref.includes('autoanalyze') && !withBalance.ctaHref.includes('create_intent'), 'R3: nunca ativa auto-start')

  const noBalance = pure.buildEpisode2CardModel({ ...baseDraft, balance: 0, estimatedCost: 10 })
  check(noBalance.needsPlan === true, 'R3: saldo 0 < custo 10 direciona para planos')
  check(noBalance.ctaHref === '/pricing?intent_campaign=library_episode2_upgrade', `R3: sem saldo vai para /pricing, veio ${noBalance.ctaHref}`)
  check(noBalance.headline === withBalance.headline && noBalance.scriptExcerpt === withBalance.scriptExcerpt, 'R3: sem saldo mantém o mesmo cartão e roteiro')

  const honestFallback = pure.buildEpisode2CardModel({
    ...baseDraft,
    source: 'film_title',
    episodeTitle: null,
    scriptPreview: null,
    fullScript: null,
    words: null,
  })
  check(/prefilled/i.test(honestFallback.truthLine), 'R3: sem roteiro gravado diz a verdade ("prefilled")')

  const mixed = pure.resolverFonteEpisodio2({completedFilmCount:678, filmTitle:'An unrelated film'})
  check(mixed.episodeNumber===2,'R3: quantidade no acervo não é número de episódio')
  const older = pure.buildEpisode2CardModel({...baseDraft,episodeNumber:679})
  check(![older.headline,older.eyebrow,older.truthLine,older.ctaLabel].join(' ').includes('679'),'R3: sequência não herda a contagem antiga')

  // R4: Zero preço literal em todos os arquivos novos/tocados
  const priceRe = /(?:\$\s*\d|\bUS\$\s*\d|\bR\$\s*\d|€\s*\d|\/mo\b)/i
  for (const rel of [PURE_REL, SERVER_REL, UI_REL, CSS_REL, PAGE_REL]) {
    const codeNoComments = sources[rel].replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    check(!priceRe.test(codeNoComments), `R4: preço literal proibido encontrado em ${rel}`)
  }

  // R5: Selo honesto, eventos de impressão/clique, temas claro+escuro, fallback legado em page.tsx
  const ui = sources[UI_REL]
  check(ui.includes('engineLabelFor('), 'R5: UI usa engineLabelFor (selo honesto)')
  check(!/MiniMax\s+H3/i.test(ui), 'R5: UI não fixa texto MiniMax H3')
  check(ui.includes('trackEvent(NEXT_STEP_SHOWN') && ui.includes('trackEvent(NEXT_STEP_CLICKED'), 'R5: UI emite eventos film_next_step_shown/clicked')
  check(ui.includes('trackEvent(LIBRARY_EP2_HERO_SHOWN_EVENT') && ui.includes('trackEvent(LIBRARY_EP2_HERO_CLICKED_EVENT'), 'R5: UI emite eventos do cartão ep2')
  check(ui.includes('abrirProximoEpisodio'), 'R5: UI usa abrirProximoEpisodio (nunca gera sozinho)')
  check(sources[CSS_REL].includes("html[data-theme='light']"), 'R5: CSS suporta tema claro e escuro')
  check(sources[CSS_REL].includes('@media (max-width: 480px)'), 'R5: CSS responsivo para 390 px')
  check(sources[PAGE_REL].includes('libraryCinema0912Ativo(user.email)') && sources[PAGE_REL].includes('<LibraryClient'), 'R5: page.tsx protege atrás da chave e mantém LibraryClient legado')
  check(sources[SERVER_REL].includes('EPISODIO_ESCRITO_EVENT') && sources[SERVER_REL].includes('temporadaGravada'), 'R5: servidor lê next_episode_written e season_written na ordem certa')

  return fails
}

const base = {
  [PURE_REL]: read(PURE_REL),
  [SERVER_REL]: read(SERVER_REL),
  [UI_REL]: read(UI_REL),
  [CSS_REL]: read(CSS_REL),
  [PAGE_REL]: read(PAGE_REL),
}

const baseFails = evaluate(base)
if (baseFails.length > 0) {
  console.error('FALHA NA FONTE REAL:\n' + baseFails.map((x) => '  ✗ ' + x).join('\n'))
  process.exit(1)
}
console.log('BASE OK · R0–R5 verdes (chave internal, ordem de fontes Ep.2, editor vs planos, 0 preço literal, selo honesto).')

function mutateOnce(rel, from, to, id) {
  const src = base[rel]
  if (!src.includes(from)) throw new Error(`Mutante ${id}: âncora não encontrada em ${rel}`)
  return { ...base, [rel]: src.replace(from, to) }
}

const MUTANTS = [
  ['M1 chave volta a internal', () => mutateOnce(PURE_REL, "export const LIBRARY_CINEMA_0912_MODE: LibraryCinema0912Modo = 'public'", "export const LIBRARY_CINEMA_0912_MODE: LibraryCinema0912Modo = 'internal'", 'M1')],
  ['M2 season_written sobrescreve next_episode_written', () => mutateOnce(PURE_REL, "if (wTitle && wScript.length >= 20) {", 'if (false && wTitle && wScript.length >= 20) {', 'M2')],
  ['M3 fallback sem roteiro inventa título', () => mutateOnce(PURE_REL, 'episodeTitle: null,\n    scriptPreview: null,', "episodeTitle: 'Invented Ep 2',\n    scriptPreview: null,", 'M3')],
  ['M4 sem saldo não vai para /pricing', () => mutateOnce(PURE_REL, 'ctaHref: needsPlan ? LIBRARY_EP2_UPGRADE_HREF : editorHref,', 'ctaHref: editorHref,', 'M4')],
  ['M5 vaza preço literal ($19) no texto', () => mutateOnce(PURE_REL, 'Choose a plan to make the next film.', 'Only $19/mo to unlock Episode 2.', 'M5')],
  ['M6 remove evento de impressão NEXT_STEP_SHOWN', () => mutateOnce(UI_REL, 'void trackEvent(NEXT_STEP_SHOWN, {', 'void (0 && {', 'M6')],
  ['M7 remove guarda da chave em page.tsx', () => mutateOnce(PAGE_REL, 'if (user && libraryCinema0912Ativo(user.email)) {', 'if (user) {', 'M7')],
  ['M8 remove tema claro do CSS', () => mutateOnce(CSS_REL, "html[data-theme='light'] .klib0912,", '.unused-light-selector,', 'M8')],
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

console.log(`\nPASS · test-duelo-library-0912: R0–R5 OK · ${killed}/${MUTANTS.length} mutantes mortos.`)
