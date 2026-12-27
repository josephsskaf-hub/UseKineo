#!/usr/bin/env node
// CENA-REESCRITA-2712 — as contraprovas de test-cena-reescrita-na-rota-2712.mjs: um defeito de cada vez em app/api/generate-video-cinematic/route.ts e em lib/cinematic/cenaReescrita2712.ts, e a parte da prova que tem de pegá-lo.
process.env.SO_MUT ??= 'todas'
await import('./test-cena-reescrita-na-rota-2712.mjs')
