import { source, moduleAt, checks } from './gpt-5h-test-support.mjs'
const { check, finish } = checks()
const { SORA_REPLACEMENTS, SORA_API_SOURCE, SORA_API_SHUTDOWN } = await moduleAt('lib/growth/soraMigrationFacts.ts')
const { PLANS } = await moduleAt('lib/pricing.ts')
const { DURATION_REFERENCE_SECONDS } = await moduleAt('lib/credits/engineCost.ts')
const { creditCostForDuration } = await moduleAt('lib/credits/vitrine2701.ts') // KINEO-CREDITO-POR-SEGUNDO-2612 — o preço de quem chega no dia em que o teste roda
const { enginePaused } = await moduleAt('lib/engineLaunch.ts')
let table = source('components/SoraReplacementTable.tsx')
if (process.argv.includes('--mutant')) table = table.replace('Paused — unavailable','Available today')
check('official API source and exact dated statement', SORA_API_SOURCE === 'https://developers.openai.com/api/docs/deprecations' && SORA_API_SHUTDOWN === 'Sora 2 shut down on September 24, 2026')
// MOTOR-PUBLICO-2712. MiniMax H3 deixou a oferta em 03/12. A chave avulsa
// omni permanece fora da oferta desde 12/10. O motor do Standard é Gemini
// Omni Flash 1.2, com Kling 4.0 de reserva. A chave de entrada permanece seedance.
const { STANDARD_FILM_NAME, STANDARD_FILM_ROUTE } = await moduleAt('lib/seo/citacoesRotina1711.ts')
const { GEMINI_OMNI_NOME_PUBLICO_2511 } = await moduleAt('lib/cinematic/geminiNaEsteiraChave2511.ts')
check('Standard follows the live engine name and backup', STANDARD_FILM_NAME === GEMINI_OMNI_NOME_PUBLICO_2511
  && STANDARD_FILM_ROUTE === GEMINI_OMNI_NOME_PUBLICO_2511 + ' first, with Kling 4.0 as backup')
const expectedLabels = new Map([
  ['seedance', [GEMINI_OMNI_NOME_PUBLICO_2511, 'cinematic_ai']],
  ['hollywood', ['Kling 4.0', 'cinematic_hollywood']],
])
const rows = process.argv.includes('--mutant-standard')
  ? SORA_REPLACEMENTS.map((row) => row.key === 'seedance' ? { ...row, name: 'Seedance 1.5' } : row)
  : SORA_REPLACEMENTS
const fitsOffer = list => list.length === expectedLabels.size
  && [...expectedLabels].every(([key, [name, quality]]) => list.some(row =>
    row.key === key && row.name === name && row.quality === quality))
check('two exact replacement routes, no standalone Omni or MiniMax H3', fitsOffer(rows))
for (const [key, quality, name] of [['h3','cinematic_h3','MiniMax H3'],['omni','cinematic_omni','Omni Flash']]) {
  const retired = { key, quality, name }
  check(key + ' cannot be added, disguised as Standard or substituted for it',
    !fitsOffer([...rows, retired])
    && !fitsOffer(rows.map(row => row.key === 'seedance' ? retired : row))
    && !fitsOffer(rows.map(row => row.key === 'seedance' ? { ...row, quality } : row)))
}
const archivedPage = source('app/omni-flash-vs-sora/page.tsx')
check('the archive respects retirement before a temporary pause', archivedPage.includes("!engineOffered('omni')")
  && archivedPage.includes('no longer offered as a standalone option')
  && archivedPage.includes('Standard uses {STANDARD_FILM_ROUTE}')
  && !archivedPage.includes('longer Seedance films, Kling and Veo'))
for (const engine of SORA_REPLACEMENTS) {
  check(`${engine.name} cost derives from engine and plan source`, engine.credits === creditCostForDuration(engine.quality,true,DURATION_REFERENCE_SECONDS) && engine.allocatedUsd === engine.credits * PLANS.pro.price / PLANS.pro.credits)
  check(`${engine.name} pause derives from shared gate`, Boolean(engine.paused) === Boolean(enginePaused(engine.key)))
}
check('paused row is not advertised as purchasable', table.includes('Paused — unavailable') && table.includes('Not for sale while paused') && table.includes("engine.paused ? '—' : engine.credits"))
check('cost allocation is not a new per-film offer', table.includes('Not a standalone film purchase') && table.includes('PLANS.pro.priceLabel'))
for (const route of ['sora-alternative','omni-flash-vs-sora']) {
  const page = source(`app/${route}/page.tsx`)
  check(`${route}: dated sourced API statement and shared Studio bridge`, page.includes('{SORA_API_SHUTDOWN} in the OpenAI API') && page.includes('SORA_API_SOURCE') && page.includes('<SoraReplacementTable />'))
  check(`${route}: no expired trial/ranking promise`, !page.includes('$1 Creator trial') && !page.includes('Free — 10 credits, every engine') && !page.includes('#1-ranked'))
}
// KINEO-OMNI-FORA-2026-10-12 — reancorado com motivo: /omni-flash-vs-sora virou 301 para /sora-alternative (next.config.js) e
// saiu do sitemap e do llms.txt; /sora-alternative segue descobrível.
check('sora-alternative: discoverable', source('app/sitemap.ts').includes(`'/sora-alternative'`) && source('app/llms.txt/route.ts').includes('/sora-alternative'))
check('omni-flash-vs-sora: 301 to /sora-alternative and out of sitemap/llms', source('next.config.js').includes("{ source: '/omni-flash-vs-sora', destination: '/sora-alternative', statusCode: 301 }") && !source('app/sitemap.ts').includes(`'/omni-flash-vs-sora'`) && !source('app/llms.txt/route.ts').includes('/omni-flash-vs-sora'))
// KINEO-CI-VERDE-0112 — reancorado com motivo (CEO 01/12): em 27/11 (3255ed9d6) o link passou a sair por publicCreateCtaHref, a porta
// pública de criação. Continua sendo o link do Studio: o guardião agora AVALIA a função e prova o destino real (o editor de filme ou o
// /studio, com a campanha intacta), e segue provando que a tabela não leva a gerar nem a pagar.
const { publicCreateCtaHref } = await moduleAt('lib/create/entry.ts')
const studioSrc = /href=\{publicCreateCtaHref\("(\/studio\?[^"]+)"\)\}/.exec(table)?.[1]
const studioDestino = studioSrc ? publicCreateCtaHref(studioSrc) : ''
check('Studio link, not generate/payment action', Boolean(studioSrc) && /^\/(create\/film|studio)\?/.test(studioDestino)
  && studioDestino.includes('utm_campaign=gpt_5h_20260924') && !/\/api\//.test(studioDestino)
  && !table.includes('/api/generate') && !table.includes('/api/stripe/checkout'))
finish()
