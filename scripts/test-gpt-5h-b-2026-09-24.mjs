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
// KINEO-OMNI-FORA-2026-10-12 — reancorado com motivo: a linha do Omni Flash saiu (motor fora da oferta); a tabela fica com os
// três motores que o cliente aperta e não pode voltar a listar o Omni.
// A standard-lane row sells today's engine; a historical video can still bear an old badge.
const { STANDARD_FILM_NAME } = await moduleAt('lib/seo/citacoesRotina1711.ts')
const expectedLabels = new Map([['seedance', STANDARD_FILM_NAME], ['hollywood', 'Kling 4.0'], ['h3', 'MiniMax H3']])
const rows = process.argv.includes('--mutant-standard')
  ? SORA_REPLACEMENTS.map((row) => row.key === 'seedance' ? { ...row, name: 'Seedance 1.5' } : row)
  : SORA_REPLACEMENTS
check('three named replacement rows, no Omni', rows.length === expectedLabels.size
  && [...expectedLabels].every(([key, label]) => rows.some((row) => row.key === key && row.name === label))
  && !rows.some((row) => /omni/i.test(row.name) || row.key === 'omni'))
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
