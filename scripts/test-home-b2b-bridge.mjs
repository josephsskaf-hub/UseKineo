#!/usr/bin/env node
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

const read = (file) => fs.readFileSync(file, 'utf8')
let checks = 0
const check = (value, message) => { assert.ok(value, message); checks++ }
const equal = (actual, expected, message) => { assert.equal(actual, expected, message); checks++ }

const compiled = ts.transpileModule(read('lib/agencyDistribution.ts'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
const moduleBox = { exports: {} }
vm.runInNewContext(compiled, {
  module: moduleBox,
  exports: moduleBox.exports,
  require(id) { throw new Error(`unexpected import ${id}`) },
  Set,
  URLSearchParams,
})
const distribution = moduleBox.exports

check(distribution.AGENCY_DISTRIBUTION_ENTRIES.includes('home'), 'home is an explicit measured entry')
equal(distribution.agencyPacksHref('home'), '/ai-shorts-for-agencies?entry=home#agency-pack-heading', 'home builds the exact B2B destination')
equal(distribution.readAgencyDistributionEntry('?entry=home'), 'home', 'home round-trips through the destination reader')
equal(distribution.readAgencyDistributionEntry('?entry=homepage'), null, 'nearby unapproved alias fails closed')
check(!distribution.agencyPacksHref('home').includes('utm_'), 'bridge preserves original acquisition attribution')

const landing = read('app/KineoLanding.tsx')
// reancorado KINEO-HOME-LIMPA-1410 — o fundador tirou o banner Business da HOME (14/10, "coisas velhas"). A home tem de
// provar a AUSÊNCIA (import, render e marcador); a ponte em si (componente, rota, destino) segue guardada abaixo.
check(!landing.includes("import AgencyVolumeBridge from '@/components/AgencyVolumeBridge'"), 'home no longer imports the bridge (KINEO-HOME-LIMPA-1410)')
check(!landing.includes('<AgencyVolumeBridge'), 'home no longer renders the bridge (KINEO-HOME-LIMPA-1410)')
check(!landing.includes('data-growth-surface="home_b2b_bridge"'), 'home bridge surface marker is gone (KINEO-HOME-LIMPA-1410)')
check(landing.includes('<section id="how">') && landing.includes('<section id="compare">'), 'workflow and comparison sections remain on the home')

const bridge = read('components/AgencyVolumeBridge.tsx')
check(bridge.includes("home: 'Making Shorts for your company or for paying clients?'"), 'home copy names both B2B audiences')
check(bridge.includes('BULK_PACKS, formatCheckoutMoney'), 'price derives from canonical packs')
check(bridge.includes('agencyPacksHref(entry)'), 'CTA uses the allow-listed route builder')
check(bridge.includes('commercial-use MP4s'), 'outcome remains within approved commercial-use promise')
check(bridge.includes('Self-service · one account · no recurring contract'), 'offer boundaries remain visible')

const destination = read('app/ai-shorts-for-agencies/AgencyPacksClient.tsx')
check(destination.includes('readAgencyDistributionEntry(window.location.search)'), 'destination reads the home entry')
check(destination.includes("entry: entry ?? 'direct'"), 'destination measures actual arrival instead of the static link')

// REANCORADO 30/09 — fundador: "tira essa parte" (a grade de tiles de motor saiu). A vitrine aprovada que abre a home
// agora é a fileira de filmes do hero (<HomeFeaturedFilms />); ela continua antes da ponte B2B.
const engineWallStart = landing.indexOf('<HomeFeaturedFilms />')
// REANCORADO 23/12 (dono 12:43: "Eu mudaria mais a parte de baixo do site"): as seções de baixo nascem em constantes; a ordem que vale é a de uso na página.
const howStart = landing.indexOf('{!homeZero && comoFunciona}')
check(landing.slice(landing.indexOf('const comoFunciona ='), landing.indexOf('const perguntas =')).includes('<section id="how">'), 'the How section lives inside the block placed after the wall')
check(engineWallStart >= 0 && engineWallStart < howStart, 'approved engine wall remains before the new bridge')
check(landing.includes('<TrendingRow videos={trending} />'), 'approved multi-engine row remains mounted')

const visualPath = 'docs/previews/HOME-B2B-BRIDGE-2026-08-28.html'
check(fs.existsSync(visualPath), 'self-contained comparison exists')
const visual = read(visualPath)
for (const label of ['BEFORE', 'AFTER', 'DESKTOP', 'MOBILE', 'HOW IT WORKS', 'FOR AGENCIES']) {
  check(visual.includes(label), `visual includes ${label.toLowerCase()}`)
}
check(!/https?:\/\//i.test(visual), 'visual comparison has no external dependency')

console.log(`PASS — ${checks}/${checks} home B2B bridge checks`)
