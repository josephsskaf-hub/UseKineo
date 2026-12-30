#!/usr/bin/env node
// KINEO-BOTAO-COMPRAR-0812 — guardião executável com mutantes (Faixa 3).
// Valida components/BuyCreatorCta.tsx e lib/growth/buyCreatorOffer.ts sem rede, banco ou .env:
//   R1. Chave BOTAO_COMPRAR_PUBLICO_0812: 'off'|'internal'|'public', nascendo 'off'.
//   R2. Chave 'off' = comportamento de hoje idêntico (link Stripe, copy, ordem dos botões, sem <style> extra).
//   R3. Chave ligada ('public' ou 'internal'+interno): href -> /pricing?intent_campaign=buy_creator_<página>,
//       preços 100% derivados de lib/checkoutPricing.ts, motor real de lib/engineLabel.ts + chave Gemini,
//       zero "H3", zero "MiniMax", zero "60-second"/"60 s".
//   R4. Botão de planos nunca some; onde há caixa de ideia/botão grátis (secondary), o grátis vira primário
//       e o botão de planos fica ao lado, visível; onde não há secondary (vs_*_alternative), "ver planos" é primário.
//   R5. trackEvent('buy_creator_cta_clicked') dispara ANTES da navegação (executando onClick real).
//   R6. 8 mutantes em memória (âncora única + prova de aplicação) — todos têm de ficar vermelhos.
// Rodar: node scripts/test-botao-comprar-0812.mjs

import { existsSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const nodeRequire = createRequire(join(ROOT, 'package.json'))
const ts = nodeRequire('typescript')

const OFFER_REL = 'lib/growth/buyCreatorOffer.ts'
const CTA_REL = 'components/BuyCreatorCta.tsx'
const GEMINI_KEY_REL = 'lib/cinematic/geminiNaEsteiraChave2511.ts'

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

function loadModule(entry, { overrides = {}, stubs = {} } = {}) {
  const cache = new Map()
  const load = (rel) => {
    if (cache.has(rel)) return cache.get(rel).exports
    const src = overrides[rel] ?? readSrc(rel)
    const isTsx = rel.endsWith('.tsx')
    const out = ts.transpileModule(src, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: isTsx ? ts.JsxEmit.React : undefined,
        esModuleInterop: true,
      },
      fileName: rel,
    }).outputText
    const mod = { exports: {} }
    cache.set(rel, mod)
    const req = (spec) => {
      if (spec in stubs) return stubs[spec]
      if (spec === 'react') return React
      let target = null
      if (spec.startsWith('@/')) target = resolveFile(spec.slice(2))
      else if (spec.startsWith('.')) target = resolveFile(posix.normalize(posix.join(posix.dirname(rel), spec)))
      if (target) return load(target)
      return nodeRequire(spec)
    }
    new Function('require', 'module', 'exports', 'React', out)(req, mod, mod.exports, React)
    return mod.exports
  }
  return load(entry)
}

function findElements(node, predicate, acc = []) {
  if (!node || typeof node !== 'object') return acc
  if (Array.isArray(node)) {
    for (const item of node) findElements(item, predicate, acc)
    return acc
  }
  if (predicate(node)) acc.push(node)
  const children = node.props?.children
  if (children !== undefined) findElements(children, predicate, acc)
  return acc
}

function runSuite(overrides = {}) {
  const failures = []
  const check = (cond, label) => { if (!cond) failures.push(label) }

  const calls = []
  const stubs = {
    '@/lib/analytics': {
      trackEvent: (name, meta) => {
        calls.push({ kind: 'track', name, meta })
        return Promise.resolve(true)
      },
    },
    '@/lib/checkoutTelemetry': {
      useCheckoutLaunch: (surface) => ({
        pending: null,
        error: null,
        launch: (tier, url, meta) => {
          calls.push({ kind: 'launch', surface, tier, url, meta })
          return true
        },
        release: () => {},
      }),
    },
    '@/lib/growth/useWelcome20Deadline': {
      useWelcome20OfferLive: (live) => live,
    },
    // Fora de janeiro de 2027 o botão mostra a mensalidade; a metade de janeiro é conferida em scripts/test-janeiro-50-3012.mjs.
    '@/components/pricing/usePrimeiroMes': { useMetadeDeJaneiro: () => 0, usePlanPercent: regular => () => regular },
  }

  const offer = loadModule(OFFER_REL, { overrides, stubs })
  const pricing = loadModule('lib/checkoutPricing.ts', { overrides, stubs })
  const { TIER_CREDITS } = loadModule('lib/credits/vitrine2701.ts', { overrides, stubs }) // KINEO-CREDITO-POR-SEGUNDO-2612 — o plano de quem chega no dia em que o teste roda
  const ctaMod = loadModule(CTA_REL, { overrides, stubs })
  const BuyCreatorCta = ctaMod.default

  // R1. Flag starts 'off' and respects 'off' | 'internal' | 'public'
  check(offer.BOTAO_COMPRAR_PUBLICO_0812 === 'off', 'R1: BOTAO_COMPRAR_PUBLICO_0812 deve nascer off')
  check(offer.botaoComprarPublico0812Ativo('off', false) === false, 'R1: off+false => false')
  check(offer.botaoComprarPublico0812Ativo('off', true) === false, 'R1: off+true => false')
  check(offer.botaoComprarPublico0812Ativo('internal', false) === false, 'R1: internal+false => false (público protegido)')
  check(offer.botaoComprarPublico0812Ativo('internal', true) === true, 'R1: internal+true => true')
  check(offer.botaoComprarPublico0812Ativo('public', false) === true, 'R1: public+false => true')

  // R2. Chave 'off' = comportamento de hoje idêntico
  const offHref = offer.buyCreatorHref('text_to_video_shorts')
  check(
    offHref === '/api/stripe/checkout?tier=basic&billing=monthly&intent_campaign=buy_creator_text_to_video_shorts',
    `R2: href off alterado (${offHref})`,
  )
  const offCopy = offer.buyCreatorCopy('en', false)
  check(/^Get Creator · \d+ films of 60 s$/.test(offCopy.button), `R2: button off alterado (${offCopy.button})`)
  const freeLink = React.createElement('a', { href: '#try-text-to-video', 'data-free-btn': '1' }, 'Try text to video free')
  const htmlOff = renderToStaticMarkup(React.createElement(BuyCreatorCta, { page: 'text_to_video_shorts', align: 'left', secondary: freeLink }))
  check(htmlOff.includes('href="/api/stripe/checkout?tier=basic&amp;billing=monthly&amp;intent_campaign=buy_creator_text_to_video_shorts"'), 'R2: html off deve manter href Stripe')
  check(!htmlOff.includes('data-kineo-cta-mode="pricing_0812"'), 'R2: html off não deve ter marca pricing_0812')
  check(!htmlOff.includes('<style>'), 'R2: html off não deve injetar <style>')
  check(htmlOff.indexOf('/api/stripe/checkout') < htmlOff.indexOf('data-free-btn="1"'), 'R2: html off mantém botão Creator antes do secondary')

  // R3. Chave ligada: destino /pricing, preços da fonte única, motor real, sem H3 / MiniMax / 60-second / 60 s
  const expectedStarter = pricing.formatCheckoutMoney('usd', pricing.TIER_PRICES.starter.usd)
  const expectedCreator = pricing.formatCheckoutMoney('usd', pricing.TIER_PRICES.basic.usd)
  const pubHrefText = offer.buyCreatorHref('text_to_video_shorts', 'public')
  const pubHrefVs = offer.buyCreatorHref('vs_fliki_alternative', 'public')
  const intHrefText = offer.buyCreatorHref('text_to_video_shorts', 'internal', true)
  const intPublicHref = offer.buyCreatorHref('text_to_video_shorts', 'internal', false)
  check(pubHrefText === '/pricing?intent_campaign=buy_creator_text_to_video_shorts', `R3: href public text-to-video (${pubHrefText})`)
  check(pubHrefVs === '/pricing?intent_campaign=buy_creator_vs_fliki_alternative', `R3: href public vs_fliki (${pubHrefVs})`)
  check(intHrefText === '/pricing?intent_campaign=buy_creator_text_to_video_shorts', `R3: href internal+true (${intHrefText})`)
  check(intPublicHref === '/api/stripe/checkout?tier=basic&billing=monthly&intent_campaign=buy_creator_text_to_video_shorts', 'R3: internal+false deve ficar no legado')

  for (const lang of ['en', 'pt', 'es']) {
    const c = offer.buyCreatorCopy(lang, false, 'public')
    const all = `${c.button} | ${c.priceLine} | ${c.note}`
    check(!/\bH3\b/i.test(all), `R3(${lang}): contém H3 -> ${all}`)
    check(!/MiniMax/i.test(all), `R3(${lang}): contém MiniMax -> ${all}`)
    check(!/60-second|60\s*s\b/i.test(all), `R3(${lang}): contém 60-second/60 s -> ${all}`)
    check(c.button.includes(expectedStarter), `R3(${lang}): button deve trazer preço Starter ${expectedStarter}`)
    check(c.priceLine.includes(expectedStarter) && c.priceLine.includes(expectedCreator), `R3(${lang}): priceLine deve derivar Starter e Creator`)
    check(c.priceLine.includes(String(TIER_CREDITS.starter)) && c.priceLine.includes(String(TIER_CREDITS.basic)), `R3(${lang}): priceLine deve derivar créditos da fonte`)
    check(c.note.includes('Gemini Omni Flash 1.2') && c.note.includes('Kling 4.0'), `R3(${lang}): note deve mostrar rótulo real do motor`)
  }

  // Rollback automático do nome do motor quando GEMINI_NA_ESTEIRA_2511 sai de 'public'
  const geminiOffSrc = readSrc(GEMINI_KEY_REL).replace(
    "export const GEMINI_NA_ESTEIRA_2511: ModoGeminiNaEsteira2511 = 'public'",
    "export const GEMINI_NA_ESTEIRA_2511: ModoGeminiNaEsteira2511 = 'off'",
  )
  const offerGeminiOff = loadModule(OFFER_REL, { overrides: { ...overrides, [GEMINI_KEY_REL]: geminiOffSrc }, stubs })
  const labelRollback = offerGeminiOff.buyCreatorPublicEngineLabel()
  check(labelRollback === 'Kling 4.0', `R3: rollback Gemini deve virar Kling 4.0 (${labelRollback})`)

  // R4. Botão de compra NÃO some + ordem de primário/secundário
  const htmlPubText = renderToStaticMarkup(
    React.createElement(BuyCreatorCta, { page: 'text_to_video_shorts', align: 'left', secondary: freeLink, modo0812: 'public' }),
  )
  check(htmlPubText.includes('data-kineo-cta-mode="pricing_0812"'), 'R4: html public deve marcar pricing_0812')
  check(htmlPubText.includes('data-kineo="buy-creator-plans-link"'), 'R4: botão de planos deve existir e ficar visível')
  check(htmlPubText.includes('href="/pricing?intent_campaign=buy_creator_text_to_video_shorts"'), 'R4: botão de planos deve apontar para /pricing com campanha')
  check(!htmlPubText.includes('/api/stripe/checkout'), 'R4: html public não deve apontar para /api/stripe/checkout')
  const idxPrimary = htmlPubText.indexOf('class="kbc0812-primary"')
  const idxPlans = htmlPubText.indexOf('data-kineo="buy-creator-plans-link"')
  check(idxPrimary > 0 && idxPlans > idxPrimary, 'R4: com secondary (dobra com caixa de ideia), grátis vira primário e planos fica ao lado')
  check(!/\bH3\b|MiniMax|60-second|60\s*s\b/i.test(htmlPubText), 'R4: html public text-to-video sem H3/MiniMax/60-second')

  const htmlPubVs = renderToStaticMarkup(
    React.createElement(BuyCreatorCta, { page: 'vs_fliki_alternative', align: 'left', modo0812: 'public' }),
  )
  check(htmlPubVs.includes('data-kineo="buy-creator-plans-link"'), 'R4: página vs_*_alternative mantém botão de planos visível')
  check(htmlPubVs.includes('href="/pricing?intent_campaign=buy_creator_vs_fliki_alternative"'), 'R4: vs_fliki aponta para /pricing com campanha')
  check(!htmlPubVs.includes('kbc0812-primary'), 'R4: sem secondary, botão de planos é o próprio primário')
  check(!/\bH3\b|MiniMax|60-second|60\s*s\b/i.test(htmlPubVs), 'R4: html public vs_fliki sem H3/MiniMax/60-second')

  // R5. Execução real de onClick: trackEvent('buy_creator_cta_clicked') ANTES da navegação em ambos os modos
  // (a) Modo public -> pricing_handoff, sem preventDefault, sem checkout.launch
  calls.length = 0
  const treePub = BuyCreatorCta({ page: 'text_to_video_shorts', align: 'left', secondary: freeLink, modo0812: 'public' })
  const plansAnchors = findElements(treePub, (el) => el.type === 'a' && el.props?.['data-kineo'] === 'buy-creator-plans-link')
  check(plansAnchors.length === 1, 'R5(public): deve encontrar exatamente 1 âncora de planos')
  if (plansAnchors.length === 1) {
    let prevented = false
    plansAnchors[0].props.onClick({
      defaultPrevented: false,
      button: 0,
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      preventDefault: () => { prevented = true },
    })
    check(calls.length === 1 && calls[0].kind === 'track' && calls[0].name === 'buy_creator_cta_clicked', 'R5(public): dispara buy_creator_cta_clicked no clique')
    check(calls[0]?.meta?.destination === 'pricing' && calls[0]?.meta?.intent_campaign === 'buy_creator_text_to_video_shorts', 'R5(public): metadata com destination=pricing e intent_campaign')
    check(prevented === false, 'R5(public): não bloqueia navegação nativa para /pricing')
  }

  // (b) Modo off -> trackEvent ANTES de checkout.launch
  calls.length = 0
  const treeOff = BuyCreatorCta({ page: 'text_to_video_shorts', align: 'left', secondary: freeLink, modo0812: 'off' })
  const offAnchors = findElements(treeOff, (el) => el.type === 'a' && typeof el.props?.href === 'string' && el.props.href.includes('/api/stripe/checkout'))
  check(offAnchors.length === 1, 'R5(off): deve encontrar âncora do checkout no modo off')
  if (offAnchors.length === 1) {
    let prevented = false
    offAnchors[0].props.onClick({
      defaultPrevented: false,
      button: 0,
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      preventDefault: () => { prevented = true },
    })
    check(prevented === true, 'R5(off): usa navegação protegida no modo off')
    check(calls.length === 2, `R5(off): esperado track + launch, veio ${calls.length}`)
    check(calls[0]?.kind === 'track' && calls[0]?.name === 'buy_creator_cta_clicked', 'R5(off): trackEvent deve rodar ANTES de checkout.launch')
    check(calls[1]?.kind === 'launch' && calls[1]?.tier === 'basic', 'R5(off): checkout.launch roda DEPOIS de trackEvent')
  }

  // Verificação estática: nenhum preço literal novo na área 08/12 nem import de next/link em BuyCreatorCta
  const ctaSrc = overrides[CTA_REL] ?? readSrc(CTA_REL)
  check(!/from\s+['"]next\/link['"]/.test(ctaSrc), 'R5: BuyCreatorCta não importa next/link')

  return failures
}

// 1. Execução limpa no código real
const baseFailures = runSuite()
if (baseFailures.length > 0) {
  console.error('FALHA NA SUITE BASE:')
  for (const f of baseFailures) console.error('  ✗', f)
  process.exit(1)
}
console.log('BASE OK · todas as asserções R1–R5 verdes.')

// 2. Mutantes em memória (âncora única + prova de aplicação)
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
    desc: 'chave nasce public em vez de off',
    overrides: () => mutateOnce(
      OFFER_REL,
      "export const BOTAO_COMPRAR_PUBLICO_0812: BotaoComprarPublico0812Modo = 'off'",
      "export const BOTAO_COMPRAR_PUBLICO_0812: BotaoComprarPublico0812Modo = 'public'",
      'M1',
    ),
  },
  {
    id: 'M2',
    desc: 'modo internal vaza para visitante público (interno=false)',
    overrides: () => mutateOnce(
      OFFER_REL,
      "if (modo === 'internal') return interno === true",
      "if (modo === 'internal') return true",
      'M2',
    ),
  },
  {
    id: 'M3',
    desc: 'chave ligada ainda aponta para /api/stripe/checkout',
    overrides: () => mutateOnce(
      OFFER_REL,
      'if (botaoComprarPublico0812Ativo(modo, interno)) {\n    return buyCreatorPricingHref(page)\n  }',
      'if (botaoComprarPublico0812Ativo(modo, interno)) {\n    return `/api/stripe/checkout?tier=basic&billing=monthly&intent_campaign=${encodeURIComponent(buyCreatorCampaign(page))}`\n  }',
      'M3',
    ),
  },
  {
    id: 'M4',
    desc: 'texto com chave ligada vaza MiniMax H3 Turbo',
    overrides: () => mutateOnce(
      OFFER_REL,
      'note: `Watermark-free MP4 exports on ${engineLabel}. Cancel anytime.`,',
      'note: `Watermark-free MP4 exports on MiniMax H3 Turbo. Cancel anytime.`,',
      'M4',
    ),
  },
  {
    id: 'M5',
    desc: 'texto com chave ligada vaza 60-second',
    overrides: () => mutateOnce(
      OFFER_REL,
      'button: `See plans — from ${starterFull}/mo`,',
      'button: `See plans — 60-second films from ${starterFull}/mo`,',
      'M5',
    ),
  },
  {
    id: 'M6',
    desc: 'esconde o botão de planos quando há secondary (viola regra da casa)',
    overrides: () => mutateOnce(
      CTA_REL,
      `          {hasSecondary && <span className="kbc0812-primary">{secondary}</span>}
          <a
            href={href}
            data-kineo="buy-creator-plans-link"
            onClick={(event) => {
              const mode = isModifiedClick(event) ? 'native_modified' : 'pricing_handoff'
              void trackEvent('buy_creator_cta_clicked', { ...pricingMetadata, navigation_mode: mode })
            }}
            style={plansButtonStyle}
          >
            {copy.button}
          </a>`,
      `          {hasSecondary && <span className="kbc0812-primary">{secondary}</span>}
          {!hasSecondary && (
            <a
              href={href}
              data-kineo="buy-creator-plans-link"
              onClick={(event) => {
                const mode = isModifiedClick(event) ? 'native_modified' : 'pricing_handoff'
                void trackEvent('buy_creator_cta_clicked', { ...pricingMetadata, navigation_mode: mode })
              }}
              style={plansButtonStyle}
            >
              {copy.button}
            </a>
          )}`,
      'M6',
    ),
  },
  {
    id: 'M7',
    desc: 'põe botão de planos antes do grátis na dobra com caixa de ideia',
    overrides: () => mutateOnce(
      CTA_REL,
      `          {hasSecondary && <span className="kbc0812-primary">{secondary}</span>}
          <a
            href={href}
            data-kineo="buy-creator-plans-link"
            onClick={(event) => {
              const mode = isModifiedClick(event) ? 'native_modified' : 'pricing_handoff'
              void trackEvent('buy_creator_cta_clicked', { ...pricingMetadata, navigation_mode: mode })
            }}
            style={plansButtonStyle}
          >
            {copy.button}
          </a>`,
      `          <a
            href={href}
            data-kineo="buy-creator-plans-link"
            onClick={(event) => {
              const mode = isModifiedClick(event) ? 'native_modified' : 'pricing_handoff'
              void trackEvent('buy_creator_cta_clicked', { ...pricingMetadata, navigation_mode: mode })
            }}
            style={plansButtonStyle}
          >
            {copy.button}
          </a>
          {hasSecondary && <span className="kbc0812-primary">{secondary}</span>}`,
      'M7',
    ),
  },
  {
    id: 'M8',
    desc: 'no modo off, checkout.launch roda ANTES de trackEvent(buy_creator_cta_clicked)',
    overrides: () => mutateOnce(
      CTA_REL,
      "            if (!pending) void trackEvent('buy_creator_cta_clicked', { ...metadata, navigation_mode: 'protected_same_tab' })\n            checkout.launch('basic', href, metadata)",
      "            checkout.launch('basic', href, metadata)\n            if (!pending) void trackEvent('buy_creator_cta_clicked', { ...metadata, navigation_mode: 'protected_same_tab' })",
      'M8',
    ),
  },
  {
    id: 'M9',
    desc: 'no modo public, clique no botão de planos não dispara buy_creator_cta_clicked',
    overrides: () => mutateOnce(
      CTA_REL,
      "void trackEvent('buy_creator_cta_clicked', { ...pricingMetadata, navigation_mode: mode })",
      "void mode",
      'M9',
    ),
  },
]

let killed = 0
for (const m of MUTANTS) {
  const f = runSuite(m.overrides())
  if (f.length === 0) {
    console.error(`MUTANTE SOBREVIVEU: ${m.id} (${m.desc})`)
    process.exit(1)
  }
  killed++
  console.log(`  ✓ ${m.id} morto (${m.desc}) -> ${f[0]}`)
}

console.log(`\nPASS · test-botao-comprar-0812: R1–R5 OK · ${killed}/${MUTANTS.length} mutantes mortos.`)
