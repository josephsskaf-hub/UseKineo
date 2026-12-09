#!/usr/bin/env node
// KINEO-FLUXO-10X-0912-3 — guardião + 4 mutantes dos 2 ajustes de produção na Library ao vivo (f2ba4031e):
//   1. Não fixar language: 'en' no botão Episódio 2 (preserva o idioma real do filme 1 no /api/next-episode/studio);
//   2. Checar proximoEpisodioOcupado() ANTES de disparar NEXT_STEP_CLICKED / LIBRARY_EP2_HERO_CLICKED_EVENT
//      (evita inflar eventos em clique repetido durante espera).
// Rodar: node scripts/test-fluxo-10x-0912-3-library-ep2.mjs

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r/g, '')

const PURE_REL = 'lib/library/libraryCinema0912.ts'
const UI_REL = 'components/library/LibraryCinema0912.tsx'

function evaluate(sources) {
  const fails = []
  const check = (cond, msg) => { if (!cond) fails.push(msg) }

  const pure = sources[PURE_REL]
  const ui = sources[UI_REL]

  // R1: Não forçar language: 'en' no link de reserva nem na chamada abrirProximoEpisodio
  const linkBlockStart = pure.indexOf('linkDoProximoEpisodio({')
  const linkBlockEnd = pure.indexOf('})', linkBlockStart)
  const linkBlock = linkBlockStart >= 0 && linkBlockEnd > linkBlockStart ? pure.slice(linkBlockStart, linkBlockEnd) : ''
  check(linkBlock.length > 0, 'R1: bloco linkDoProximoEpisodio encontrado em libraryCinema0912.ts')
  check(!/\blanguage\s*:\s*['"]en['"]/.test(linkBlock), "R1: libraryCinema0912.ts não deve fixar language: 'en'")

  const openStart = ui.indexOf('abrirProximoEpisodio(')
  const openEnd = ui.indexOf('ev,', openStart)
  const openBlock = openStart >= 0 && openEnd > openStart ? ui.slice(openStart, openEnd) : ''
  check(openBlock.length > 0, 'R1: bloco abrirProximoEpisodio encontrado em LibraryCinema0912.tsx')
  check(!/\blanguage\s*:\s*['"]en['"]/.test(openBlock), "R1: LibraryCinema0912.tsx não deve fixar language: 'en'")

  // R2: proximoEpisodioOcupado() roda ANTES de trackEvent(NEXT_STEP_CLICKED) e LIBRARY_EP2_HERO_CLICKED_EVENT
  const fnStart = ui.indexOf('function handleEpisode2Click(')
  const fnEnd = ui.indexOf('\n  }\n', fnStart)
  const fnBody = fnStart >= 0 && fnEnd > fnStart ? ui.slice(fnStart, fnEnd) : ''
  check(fnBody.length > 0, 'R2: handleEpisode2Click encontrado em LibraryCinema0912.tsx')
  const busyIdx = fnBody.indexOf('proximoEpisodioOcupado()')
  const stepClickIdx = fnBody.indexOf('trackEvent(NEXT_STEP_CLICKED')
  const heroClickIdx = fnBody.indexOf('trackEvent(LIBRARY_EP2_HERO_CLICKED_EVENT')
  check(
    busyIdx > 0 && stepClickIdx > busyIdx && heroClickIdx > busyIdx,
    'R2: proximoEpisodioOcupado() deve rodar ANTES de trackEvent(NEXT_STEP_CLICKED) e LIBRARY_EP2_HERO_CLICKED_EVENT',
  )
  check(
    fnBody.includes('if (!model.needsPlan && proximoEpisodioOcupado())'),
    'R2: guarda de ocupado só bloqueia o caminho do editor (!model.needsPlan), nunca /pricing',
  )

  return fails
}

const base = { [PURE_REL]: read(PURE_REL), [UI_REL]: read(UI_REL) }
const baseFails = evaluate(base)
if (baseFails.length > 0) {
  console.error('FALHA NA FONTE REAL:\n' + baseFails.map((x) => '  ✗ ' + x).join('\n'))
  process.exit(1)
}
console.log('BASE OK · R1–R2 verdes (idioma preservado do filme 1 + guarda de ocupado antes do clique).')

function mutateOnce(rel, from, to, id) {
  const src = base[rel]
  if (!src.includes(from)) throw new Error(`Mutante ${id}: âncora não encontrada em ${rel}`)
  return { ...base, [rel]: src.replace(from, to) }
}

const MUTANTS = [
  ["M1 fixa language: 'en' em libraryCinema0912.ts", () => mutateOnce(PURE_REL, 'duration: studioDuration,\n    })', "duration: studioDuration,\n      language: 'en',\n    })", 'M1')],
  ["M2 fixa language: 'en' em LibraryCinema0912.tsx", () => mutateOnce(UI_REL, 'durationSeconds: draft.parentDuration,\n        episodio:', "durationSeconds: draft.parentDuration,\n        language: 'en',\n        episodio:", 'M2')],
  ['M3 move proximoEpisodioOcupado() para depois de trackEvent', () => mutateOnce(UI_REL, 'if (!model.needsPlan && proximoEpisodioOcupado()) {\n      ev.preventDefault()\n      return\n    }', 'if (false) { ev.preventDefault() }', 'M3')],
  ['M4 bloqueia /pricing quando ocupado (tira !model.needsPlan)', () => mutateOnce(UI_REL, 'if (!model.needsPlan && proximoEpisodioOcupado())', 'if (proximoEpisodioOcupado())', 'M4')],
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

console.log(`\nPASS · test-fluxo-10x-0912-3-library-ep2: R1–R2 OK · ${killed}/${MUTANTS.length} mutantes mortos.`)
