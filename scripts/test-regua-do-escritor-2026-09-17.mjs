// KINEO-REGUA-DO-ESCRITOR-2026-09-17 — guardião do "vai pro item 1" do fundador (17/09): a parede "narração
// curta" do Kineo 1 (90 recusas/7 d, 38 pessoas, 10 nunca fizeram filme) nascia no ESCRITOR, que dimensionava
// todo roteiro a 2,3 pal/s (régua hollywood) e 60 s, enquanto o portão do Kineo 1 mede na voz da persona (~2,8).
// Prova: (a) a régua do escritor é a MESMA função do portão (lib/speechRate) e, com motor conhecido, o piso é
// a duração inteira (folga de 5% sobre os 0,95 do portão); (b) o roteiro de 60 s para o Kineo 1 nasce com
// palavras suficientes para PASSAR no portão na régua da persona; (c) sem `engine` nada muda (2,3 × 0,95);
// (d) o cliente manda duração e motor; (e) a rota usa a régua no prompt, no alvo e no rastro `script_written`
// com await; (f) o portão C1 do roteiro PRÓPRIO continua onde estava (não reescrevemos o autor em silêncio).
import { lerSemLeva3, deltaLeva3Revisor0311Exato } from './test-support/desfaz-leva3-revisor-0311.mjs' // KINEO-LEVA3-REVISOR-0311 — [TRAVA 8.2 — fundador 03/11, Canal do Revisor]: a camada mais nova (legenda e fits do 15 s) sai primeiro, pelo recibo exato
const readFileSync = lerSemLeva3 // KINEO-LEVA3-REVISOR-0311
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { readFileSync as atual } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import ts from 'typescript'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const rd = (p) => readFileSync(join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n')
let ok = 0
const falhas = []
const checa = (n, c) => { if (c) ok++; else falhas.push(n) }
function transpile(file) { return ts.transpileModule(rd(file), { compilerOptions: { module: 1, target: 9 } }).outputText }
function loadWith(file, requireMap, env = {}) {
  const exports = {}
  vm.runInNewContext(transpile(file), { exports, require: (m) => requireMap[m] ?? {}, process: { env }, console, Math, Date, Number, Set, Map, Array, JSON, Promise }, { filename: file })
  return exports
}

console.log('== (a) a régua do escritor é a régua do portão ==')
const narrationFit = loadWith('lib/narrationFit.ts', {})
const speechRate = loadWith('lib/speechRate.ts', { '@/lib/narrationFit': narrationFit, './narrationFit': narrationFit })
// Catálogo REAL de personas (voz + velocidade) e a persona que o tema cru escolheria (a LENTA, de propósito):
// auditoria 17/09 — escritor (tema cru) e portão (roteiro pronto) podem escolher personas diferentes, de 2,25 a
// 2,81 pal/s; o escritor tem de dimensionar pela MAIS RÁPIDA para nunca nascer curto para o portão.
const personas = loadWith('lib/narration/personas.ts', {})
const catalogo = Array.isArray(personas.VOICE_PERSONAS) ? personas.VOICE_PERSONAS : []
const maisRapida = Math.max(...catalogo.map((p) => speechRate.speechRateFor({ family: 'classic', language: 'en', voice: p.voice, personaSpeed: p.defaultSpeed }).wordsPerSecond))
const maisLenta = Math.min(...catalogo.map((p) => speechRate.speechRateFor({ family: 'classic', language: 'en', voice: p.voice, personaSpeed: p.defaultSpeed }).wordsPerSecond))
const personaLenta = { selectPersonaForScript: () => ({ id: 'calm', voice: 'onyx', defaultSpeed: 0.9 }) }
const W = loadWith('lib/scriptWriterRate.ts', { '@/lib/narrationFit': narrationFit, '@/lib/speechRate': speechRate, '@/lib/narration/niche-mapping': personaLenta, '@/lib/narration/personas': personas })
const portaoFast = speechRate.speechRateFor({ family: 'classic', language: 'en', voice: 'fable', personaSpeed: 1.1 }) // a persona do log real ("→ 2.81 pal/s")
const reguaFast = W.writerRateFor('fast', '5 shocking facts about money', 'en')
checa(`catálogo real tem ${catalogo.length} personas, de ${maisLenta} a ${maisRapida} pal/s (a divergência que a folga de 5% não cobria)`, catalogo.length >= 5 && maisRapida - maisLenta > 0.3)
checa('Kineo 1: régua = persona MAIS RÁPIDA do catálogo (≥ a do portão real), mesmo quando o tema cru escolheria a lenta; piso = duração inteira', reguaFast.family === 'classic' && reguaFast.wordsPerSecond === maisRapida && reguaFast.wordsPerSecond >= portaoFast.wordsPerSecond && reguaFast.coverage === 1 && reguaFast.voice === 'onyx')
checa('roteiro dimensionado assim PASSA no portão para TODA persona do catálogo (60 s)', catalogo.every((p) => W.minWordsFor(60, reguaFast.wordsPerSecond, 1) / speechRate.speechRateFor({ family: 'classic', language: 'en', voice: p.voice, personaSpeed: p.defaultSpeed }).wordsPerSecond >= 60 * narrationFit.MIN_COVERAGE))
checa('com a persona lenta o filme sai no máximo ~25% acima do alvo (passar é bom; ficar abaixo é defeito)', W.maxWordsFor(60, reguaFast.wordsPerSecond, 1) / maisLenta <= 60 * 1.5)
checa('clássico sem persona (Seedance) = 3,1 pal/s; hollywood (Kling 3/H3/Omni/S25) = 2,3', W.writerRateFor('cinematic_ai', 't', 'en').wordsPerSecond === 3.1 && W.writerRateFor('cinematic_hollywood', 't', 'en').wordsPerSecond === 2.3 && W.writerRateFor('cinematic_h3', 't', 'en').family === 'hollywood')
checa('sem engine: régua histórica (2,3 × 0,95), chamadores antigos intocados', W.writerRateFor(undefined, 't', 'en').family === 'legacy' && W.writerRateFor('', 't', 'en').wordsPerSecond === 2.3 && W.writerRateFor(undefined, 't', 'en').coverage === narrationFit.MIN_COVERAGE && W.minWordsFor(60) === Math.ceil(60 * 0.95 * 2.3))

console.log('== (b) o roteiro de 60 s nasce passando no portão ==')
const min60 = W.minWordsFor(60, reguaFast.wordsPerSecond, reguaFast.coverage)
const fala60 = min60 / portaoFast.wordsPerSecond
checa(`60 s: piso ${min60} palavras → ${fala60.toFixed(1)} s na régua do portão ≥ 57 s (0,95 × 60)`, fala60 >= 60 * narrationFit.MIN_COVERAGE)
checa('35 s e 90 s: idem (o pedido de 90 s deixou de nascer como roteiro de 60)', W.minWordsFor(35, reguaFast.wordsPerSecond, 1) / portaoFast.wordsPerSecond >= 35 * 0.95 && W.minWordsFor(90, reguaFast.wordsPerSecond, 1) / portaoFast.wordsPerSecond >= 90 * 0.95)
checa('o piso ANTIGO (2,3 × 0,95) NÃO passava no portão do Kineo 1 — é a causa, provada em número', W.minWordsFor(60) / portaoFast.wordsPerSecond < 60 * narrationFit.MIN_COVERAGE)
checa('teto = 1,2 × piso (folga sem convidar outro tamanho)', W.maxWordsFor(60, 2.8, 1) === Math.round(W.minWordsFor(60, 2.8, 1) * 1.2))

console.log('== (d) o cliente manda duração e motor ==')
const gc = atual(join(RAIZ, 'app/(dashboard)/generate/GenerateClient.tsx'), 'utf8').replaceAll('\r','')
// Reancorado 29/09 (revisão da E2b, achado 1): a duração vem de duracaoPedida = override do chamador ?? estado da tela (o
// onboarding fixava 15 s e o escritor lia o estado velho, 35). Sem override é exatamente a duração da tela, como antes.
checa('as três chamadas preservam a qualidade do roteiro e a principal leva a duração do pedido',
  gc.includes("const [quality, setQuality] = useState<Quality>(initialMode)") &&
  gc.includes("const writerEngine = mode === 'fast' || mode === 'creator' ? 'fast' : quality") &&
  /topic: ideia,[^}]*forceAuthoring: true,[\s\S]*?engine: writerEngine,/.test(gc) &&
  gc.includes("targetSeconds: falaGratis.segundos, engine: quality, shorten_to_words:") &&
  /topic: rawSource,[^}]*targetSeconds: duracaoPedida,[^}]*engine: writerEngine,/.test(gc) &&
  gc.includes('    const duracaoPedida: Duration = opts?.targetSeconds ?? duration'))

console.log('== (e) a rota usa a régua ==')
// Reancorado 29/09 (KINEO-RITMO-POR-IDIOMA-15S-2026-09-29, [TRAVA 8.2 — "vai conserta" do fundador]): alvo e prompt levam o 4º/5º
// argumento idiomaDoRitmo (a língua do filme curto do Seedance; undefined fora dele = a régua de sempre).
const rt = rd('app/api/generate-script/route.ts')
checa('rota importa a régua da lib (route.ts não exporta função solta — quebraria o build)', rt.includes("import { minWordsFor, maxWordsFor, writerRateFor } from '@/lib/scriptWriterRate'") && !/^export function (minWordsFor|maxWordsFor|writerRateFor)/m.test(rt))
// Verifica as duas decisões de motor da rota atual, inclusive no caminho sem motor explícito.
const real = createOfflineLoader()
const { motorDoEscritor } = real('lib/growth/motor15s.ts')
const { reguaSemMotorLonga } = real('lib/growth/reguaSemMotor.ts')
for (const curto of [true, false]) {
  for (const motor of ['fast','cinematic_ai','seedance','hollywood']) {
    checa('a régua respeita ' + motor, reguaSemMotorLonga(motor, curto, 'en') === null && motorDoEscritor(motor, curto) === motor)
  }
  checa('a régua mantém o padrão sem motor', curto ? motorDoEscritor(null, true) === 'cinematic_ai' : reguaSemMotorLonga(null, false, 'en')?.family === 'classic')
}
checa('alvo de palavras nasce da régua do motor pedido', rt.includes('    const regua = reguaSemMotorLonga(body.engine, isShortFilmTarget(alvoSegundos), language) ?? writerRateFor(motorDoEscritor(body.engine, isShortFilmTarget(alvoSegundos)), topic, language)') && rt.includes(': minWordsFor(alvoSegundos, regua.wordsPerSecond, regua.coverage, idiomaDoRitmo)') /* KINEO-ROTEIRO-COLADO-2026-09-18: ternário — roteiro colado usa a contagem da pessoa */)
checa('o prompt fala na régua certa (palavras/s e piso) e não mais em 2,3 fixo', rt.includes('const SYSTEM_PROMPT = comTresPartes2512(buildSystemPrompt(language, alvoSegundos, regua.wordsPerSecond, regua.coverage, idiomaDoRitmo, faixaEmBlocos0912, shortPlan, comCena3012), tresPartes2512, false) + storyOrder') && (rt.includes('at the measured narration rate of ${wordsPerSecond} words per second') || (rt.includes('at the measured narration rate of ${passoDoPrompt0912} words per second') && rt.includes('const passoDoPrompt0912 = emBlocos0912 ? emBlocos0912.palavrasPorSegundo : wordsPerSecond'))) /* reancorado KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912: fora do filme em blocos, a régua de sempre (guardião test-multibloco-revisor-0912) */ && !rt.includes('at the measured narration rate of ${WORDS_PER_SECOND}'))
checa('rastro script_written com AWAIT (void antes do return morre na Vercel), com régua, alvo e fits', rt.includes("await writeServerEvent({ // await: `void` antes do return morre na Vercel (memória da casa)\n      name: 'script_written',") && (rt.includes('const cabe = !curtoParaOAlvo(script) && !acima(script)') && rt.includes('fits: faixaNossa ? cabe : filmeCurto ? palavrasDoFilmeCurto(script) >= pisoFilmeCurto : scriptWordCount(script) >= alvoPalavras'))) /* reancorado KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912: com o generate-script editado a camada KINEO-LEVA3-REVISOR-0311 não se desfaz mais (hash exato); aceita o fits dela, que mede o filme curto pelo piso dele */
checa('resposta devolve wordsPerSecond/family/minWords/words (medição no cliente e no dry-run)',
  rt.includes("return NextResponse.json({ script, alreadyStructured: false, wordsPerSecond: regua.wordsPerSecond, family: regua.family, targetSeconds: alvoSegundos, minWords: minimoFinal, words: palavrasFinais, ...tamanhoFinal, pastedScript: colado.pasted, pastedReason: colado.reason })") &&
  rt.includes("const palavrasFinais = faixaNossa ? falaNaReguaDaGuarda(script) : scriptWordCount(script)") &&
  rt.includes("const minimoFinal = regua3112 ? Math.min(regua3112.faixa.max, regua3112.piso(parseUserScript(script).narration, palavrasFinais)) : alvoPalavras"))

console.log('== (f) o portão do roteiro PRÓPRIO segue (C1: não reescrever o autor em silêncio) ==')
const fast = rd('app/api/generate-video-fast/route.ts')
checa('portão narration_too_short continua na rota fast, 422 antes do gasto, sem expansão automática', fast.includes("reason: 'narration_too_short',") && fast.includes('retryable: false,\n        }, { status: 422 })') && !fast.includes('/api/expand-script'))

console.log(`\n${ok} ok · ${falhas.length} falhas`)
for (const f of falhas) console.log('  ✗ ' + f)
process.exit(falhas.length ? 1 : 0)
