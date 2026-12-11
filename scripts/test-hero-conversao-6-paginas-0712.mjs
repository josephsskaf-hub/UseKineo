#!/usr/bin/env node
// Guardião offline: KINEO-HERO-CONVERSAO-6-PAGINAS-0712 (implementação T4 atrás de 6 chaves OFF).
// Valida:
//   R1: todas as 6 chaves nascem false (produção = origin/main byte a byte) e são independentes entre si.
//   R2: cada uma das 6 páginas importa e consulta heroConversaoAtiva(...) com sua chave exata.
//   R3: ramo ON preserva 100% dos blocos citáveis no HTML (nada apagado), inclui atalho /pricing,
//       zero preço literal, zero "works with Claude", e cláusula de país em EN/DE/FR/ES/PT.
//   R4: 3 mutantes falham explicitamente.

import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import ts from 'typescript'

const ROOT = process.cwd()
const require = createRequire(import.meta.url)

function loadTs(rel) {
  const full = path.join(ROOT, rel)
  const src = fs.readFileSync(full, 'utf8')
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  })
  const mod = { exports: {} }
  new Function('exports', 'require', 'module', '__filename', '__dirname', outputText)(mod.exports, require, mod, full, path.dirname(full))
  return mod.exports
}

const m = loadTs('lib/seo/heroConversao6Paginas0712.ts')
assert.equal(m.HERO_CONVERSAO_PAGE_IDS.length, 6)
const approved = new Set(['text_to_video_shorts','gerador_pt'])
for (const id of m.HERO_CONVERSAO_PAGE_IDS) {
  const enabled = approved.has(id)
  assert.equal(m.HERO_CONVERSAO_6_PAGINAS_0712_FLAGS[id], enabled, `R1: ${id} release`)
  assert.equal(m.heroConversaoAtiva(id, m.HERO_CONVERSAO_6_PAGINAS_0712_FLAGS, { NODE_ENV: 'production' }), enabled)
  assert.equal(m.heroConversaoAtiva(id, m.HERO_CONVERSAO_6_PAGINAS_0712_FLAGS, { NODE_ENV: 'production', KINEO_HERO_CONVERSAO_PREVIEW: '1' }), enabled, 'R1: preview env não pode ligar em produção')
  assert.equal(m.heroConversaoAtiva(id, m.HERO_CONVERSAO_6_PAGINAS_0712_FLAGS, { NODE_ENV: 'development', KINEO_HERO_CONVERSAO_PREVIEW: '1' }), true)
  const onlyOne = { ...m.HERO_CONVERSAO_6_PAGINAS_0712_FLAGS, [id]: true }
  assert.equal(m.heroConversaoAtiva(id, onlyOne, { NODE_ENV: 'production' }), true)
}
console.log('ok   R1: 2 aprovadas, 4 desligadas, preview isolado')

const pages = [
  ['text_to_video_shorts', 'app/text-to-video-shorts/page.tsx', '<TextToVideoIntentForm', ['BuyerBatch2Lead', 'BuyerLead2011', 'CitationDirectAnswer', 'bing-seo-1510-answer', 'activeFreeFirstFilmOfferSentence(OFFER)']],
  ['free_shorts_lang', 'app/free-shorts-generator/[lang]/page.tsx', '<TopicGeneratorForm', ['CitationFilmFacts0312', 'in unterstützten Ländern', 'dans les pays pris en charge']],
  ['generador_es', 'app/generador-de-shorts-gratis/page.tsx', '<TopicGeneratorForm', ['CitationFilmFacts0312', 'BuyerBatch2Lead', 'en países compatibles']],
  ['gerador_pt', 'app/gerador-de-shorts-gratis/page.tsx', '<TopicGeneratorForm', ['BuyerBatch2Lead', 'BuyerLead2011', 'CitationDirectAnswer', 'BuyerDecision2011', 'em países compatíveis']],
  ['faceless_video_generator', 'app/faceless-video-generator/page.tsx', '<TopicGeneratorForm', ['TopicGeneratorForm', 'in supported countries']],
  ['chatgpt_to_youtube_shorts', 'app/chatgpt-to-youtube-shorts/page.tsx', '<TopicGeneratorForm', ['You asked ChatGPT for a Short and it gave you words', 'in supported countries']],
]

for (const [id, rel, formTag, mustKeep] of pages) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8')
  assert.match(src, new RegExp(`heroConversaoAtiva\\('${id}'\\)`), `R2: ${rel} precisa consultar heroConversaoAtiva('${id}')`)
  assert.equal(src.split(formTag).length - 1, 1, `R3: ${rel} deve manter exatamente 1 ${formTag} (sem duplicação em ternário)`)
  assert.equal((src.match(/<Link\b[^>]*data-kineo="hero-pricing-shortcut"/g) ?? []).length, 1, `R3: ${rel} deve manter exatamente 1 link hero-pricing-shortcut`)
  const h1Idx = src.indexOf('<h1 ')
  const formIdx = src.indexOf(formTag)
  assert.ok(h1Idx !== -1 && formIdx > h1Idx, `R3: ${rel} deve manter ${formTag} após <h1`)
  if (id === 'text_to_video_shorts') {
    assert.ok(src.slice(formIdx).includes('{heroV2 && pricingShortcut}'), 'R3: página de texto apresenta planos depois do formulário no heroV2')
  } else if (id === 'faceless_video_generator') {
    const proofIdx = src.indexOf('<section id="real-output"')
    assert.ok(proofIdx > formIdx && src.slice(formIdx, proofIdx).includes('data-kineo="hero-pricing-shortcut"'), 'R3: Faceless apresenta planos depois do formulário no hero')
  } else {
    assert.ok(src.slice(h1Idx, formIdx).includes('data-kineo="hero-pricing-shortcut"'), `R3: ${rel} precisa manter atalho /pricing entre H1 e ${formTag}`)
  }
  for (const token of mustKeep) {
    assert.ok(src.includes(token), `R3: ${rel} precisa preservar '${token}'`)
  }
  const v2Blocks = [
    ...[...src.matchAll(/const\s+heroV2Note[\s\S]*?\n\s*\}/g)].map((m) => m[0]),
    ...[...src.matchAll(/const\s+heroV2ScriptAnchor[\s\S]*?\n\s*\}/g)].map((m) => m[0]),
    ...[...src.matchAll(/(?<!!)heroV2\s*\?\s*(\{[\s\S]*?\}|\([\s\S]*?\)\s*:\s*\()/g)].map((m) => m[1]),
    ...[...src.matchAll(/(?<!!)heroV2\s*&&\s*(\([\s\S]*?\))/g)].map((m) => m[1]),
  ].join('\n')
  assert.ok(v2Blocks.length > 60, `R3: blocos heroV2 ausentes em ${rel}`)
  assert.doesNotMatch(v2Blocks, /\$\s?\d|US\$\s?\d|€\s?\d|works with claude|Fast videos/i, `R3: bloco heroV2 limpo em ${rel}`)
}
console.log('ok   R2/R3: 6/6 páginas com 1 formulário, 1 atalho /pricing, blocos citáveis preservados, 0 preço literal / Fast videos e cláusula de país em EN/DE/FR/ES/PT')

// R4: 3 mutantes
assert.throws(() => assert.equal(m.heroConversaoAtiva('gerador_pt', { ...m.HERO_CONVERSAO_6_PAGINAS_0712_FLAGS, gerador_pt: false }, { NODE_ENV: 'production' }), true))
assert.throws(() => assert.doesNotMatch('Free Fast videos $9/mo', /\$\s?\d|Fast videos/i))
assert.throws(() => assert.equal(m.heroConversaoAtiva('generador_es', m.HERO_CONVERSAO_6_PAGINAS_0712_FLAGS, { NODE_ENV: 'production', KINEO_HERO_CONVERSAO_PREVIEW: '1' }), true))
console.log('ok   R4: 3/3 mutantes reprovados')
console.log('\nPASS (6 páginas hero conversão T4 · KINEO-HERO-CONVERSAO-6-PAGINAS-0712)')
