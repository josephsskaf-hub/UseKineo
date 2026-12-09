#!/usr/bin/env node
// KINEO-REGUA-DO-PORTAO-0812 — a expansão mede na régua que o portão usou na recusa.
// Caso real: 66c9f9ed (pagante, 08/12 20:58), 35 s no Seedance 1.5, roteiro em hebraico. O portão mediu 26 s de fala
// (voz da persona, ~2,3 pal/s); a expansão mediu o mesmo texto em 20 s (base clássica 3,1), cresceu até "29 s" na
// régua dela (≈39 s na do portão, que passaria), parou no teto e a tela ficou sem botão. Ele desistiu do 35 s.
// Trava: (1) o 422 do portão devolve a régua; (2) a tela guarda e manda à expansão; (3) a expansão usa a régua
// fora do 15 s; (4) valor fora da faixa é ignorado. Rodar: node scripts/test-regua-do-portao-0812.mjs
import { readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const ler = (p) => readFileSync(join(raiz, p), 'utf8')
let falhas = 0
const ok = (cond, msg) => { if (cond) console.log(`  ok  ${msg}`); else { falhas++; console.error(`  FALHOU  ${msg}`) } }

const { gateRulerFor, GATE_RULER_MIN_WPS, GATE_RULER_MAX_WPS } = await import(pathToFileURL(join(raiz, 'lib/gateRuler0812.ts')).href)

console.log('1. faixa da régua')
ok(gateRulerFor(35, 2.3) === 2.3, '35 s com 2,3 pal/s → 2,3')
ok(gateRulerFor(35, 2.304) === 2.3, 'arredonda a 2 casas')
ok(gateRulerFor(35, GATE_RULER_MIN_WPS) === GATE_RULER_MIN_WPS && gateRulerFor(35, GATE_RULER_MAX_WPS) === GATE_RULER_MAX_WPS, 'bordas da faixa entram')
ok(gateRulerFor(35, 1.49) === null && gateRulerFor(35, 3.51) === null, 'fora da faixa → null')
ok(gateRulerFor(35, '2.3') === null, 'texto não vale (só número)')
ok(gateRulerFor(35, undefined) === null && gateRulerFor(35, NaN) === null, 'ausente ou NaN → null')
ok(gateRulerFor(0, 2.3) === null && gateRulerFor(undefined, 2.3) === null, 'sem alvo → null')

console.log('2. o caso 66c9f9ed na aritmética')
// 20 s a 3,1 = 62 palavras de fala; a 2,3 são 27 s (o portão disse 26). Depois da 2ª rodada: 29 s a 3,1 ≈ 90 palavras.
const palavrasDepois = Math.round(29 * 3.1)
ok(palavrasDepois / 3.1 < 35 * 0.95, 'na régua antiga (3,1) o texto expandido ficava curto para 35 s')
ok(palavrasDepois / gateRulerFor(35, 2.3) >= 35 * 0.95, 'na régua do portão (2,3) o mesmo texto enche os 35 s')

console.log('3. o portão devolve a régua no 422')
const rota = ler('app/api/generate-video-cinematic/route.ts')
const i422 = rota.indexOf('error: mensagemComEspiral(msgGuard, espiralGuard),') // o 422 da trava de narração (o outro é o do filme falado)
const bloco = rota.slice(i422, i422 + 1400)
ok(i422 > 0 && /wordsPerSecond:\s*narrationRate\.wordsPerSecond/.test(bloco), 'wordsPerSecond: narrationRate.wordsPerSecond no corpo do 422')
ok(/let fit = narrationFitAt\(parsedScript\.narration, duration, narrationRate\)/.test(rota), 'o portão mede com a mesma narrationRate que devolve')

console.log('4. a tela guarda e manda')
const tela = ler('app/(dashboard)/generate/GenerateClient.tsx')
ok(/gateWordsPerSecond\?: number\s*\n\s*\} \| null>\(null\)/.test(tela), 'estado scriptTooShort tem gateWordsPerSecond')
ok(/offerScriptCompletion\(Number\(data\?\.speechSeconds\) \|\| 0, Number\(data\?\.missingWords\) \|\| 0, typeof data\?\.wordsPerSecond === 'number' \? data\.wordsPerSecond : undefined\)/.test(tela), 'o 422 do cinematic passa wordsPerSecond')
ok(/function offerScriptCompletion\(speechSeconds: number, missingWords: number, gateWordsPerSecond\?: number\)/.test(tela), 'offerScriptCompletion recebe a régua')
ok(/\{ gateWordsPerSecond \} : \{\}\) \}\) \/\/ KINEO-REGUA-DO-PORTAO-0812/.test(tela), 'a régua entra no estado')
const iFetch = tela.indexOf("fetch('/api/expand-script'")
ok(iFetch > 0 && /gateWordsPerSecond: scriptTooShort\.gateWordsPerSecond/.test(tela.slice(iFetch, iFetch + 2200)), 'o pedido de expansão leva gateWordsPerSecond')

console.log('5. a expansão usa a régua fora do 15 s')
const exp = ler('app/api/expand-script/route.ts')
const i15 = exp.indexOf('if (target === SEEDANCE_SHORT_SECONDS')
const iElse = exp.indexOf('} else if (gateRulerFor(target, body.gateWordsPerSecond) !== null) {')
ok(i15 > 0 && iElse > i15, 'o ramo da régua do portão vem DEPOIS do 15 s (o 15 s segue com o ritmo da língua)')
ok(/regua\.wordsPerSecond = gateRulerFor\(target, body\.gateWordsPerSecond\) as number/.test(exp), 'a régua do portão substitui a da família')
const iWps = exp.indexOf('const WORDS_PER_SECOND = regua.wordsPerSecond')
ok(iWps > iElse, 'a troca acontece antes de WORDS_PER_SECOND e das funções de medida')
ok(/import \{ gateRulerFor \} from '@\/lib\/gateRuler0812'/.test(exp), 'importa gateRulerFor')

if (falhas) { console.error(`\n${falhas} falha(s)`); process.exit(1) }
console.log('\nregua-do-portao-0812: tudo verde')
