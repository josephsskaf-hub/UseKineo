// KINEO-MOTORES-D1-2026-09-01 — provas dos motores novos (voz + música).
// Rodar: node scripts/test-motores-d1-2026-09-01.mjs
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
// KINEO-H3MAX-2026-10-13 — reancorado com motivo: a entrada do MiniMax H3 Max ([TRAVA 8.2 — vai do fundador 13/10 'vai H3 Max'])
// acrescentou SÓ linhas marcadas às rotas travadas e trocou de propósito linhas da base (o H3 Max ao lado do H3 em listas, ternários e
// frases). desfazH3max devolve, em memória, o arquivo sem essa entrada (pares exatos em scripts/test-support/h3max-2026-10-13-trocas.json;
// par que não casa = texto intocado = vermelho); linhasTrocadasH3max lista as linhas da base trocadas. Fora disso, o byte a byte de sempre.
import { desfazH3max, linhasTrocadasH3max } from './test-support/desfaz-h3max-2026-10-13.mjs'
const R = join(dirname(fileURLToPath(import.meta.url)), '..')
let ok = 0, bad = 0
const chk = (n, c, d = '') => { if (c) { ok++; console.log(`  ✓ ${n}`) } else { bad++; console.log(`  ✗ ${n}${d ? ' — ' + d : ''}`) } }
const ler = (p) => readFileSync(join(R, p), 'utf8')

console.log('\n═══ MOTORES D1 — voz 2.8 HD + música Lyria 3 Pro ═══\n')

console.log('A) VOZ — MiniMax Speech-2.8 HD no /audio')
const au = ler('app/api/audio/generate/route.ts')
chk('slug novo fal-ai/minimax/speech-2.8-hd', au.includes("slug: 'fal-ai/minimax/speech-2.8-hd'"))
chk('parâmetro é prompt (o 2.8 NÃO aceita text — schema conferido)', au.includes("input: (text) => ({ prompt: text, output_format: 'url', language_boost: 'auto' })"))
chk("output_format:'url' preservado (default do 2.8 é hex = hexdump gigante)", au.includes("output_format: 'url'"))
chk('voz clonada NÃO migrou (voice_id de clone é atado ao modelo criador)', ler('lib/avatar/voice.ts').includes("fal-ai/minimax/speech-02-hd"))

console.log('\nB) MÚSICA — Lyria 3 Pro no slot de trilha existente')
const ly = ler('lib/lyriaMusic.ts')
chk('endpoint correto fal-ai/lyria3/pro', ly.includes("'https://queue.fal.run/fal-ai/lyria3/pro'"))
// 11/09: direction is an internal argument, not a new provider field. The new
// executable music-direction suite inspects the actual fetch JSON as well.
chk('input só com prompt (schema: sem duração, sem seed; negative deprecado)', ly.includes('await submeterLyria(lyriaPromptFor(mood, direction))') && ly.includes('body: JSON.stringify({ prompt })'))
chk('lê a saída no campo certo (audio.url)', ly.includes('out.audio?.url'))
chk('instrumental por contrato (narração é o trilho mestre — C1)', ly.includes('Instrumental only'))
chk('prazo próprio: música nunca vira gargalo do compose', ly.includes('LYRIA_BUDGET_MS = 45_000'))
// Error text was intentionally removed: provider messages may echo raw prompts.
chk('nunca lança: qualquer falha devolve null', ly.includes('return null') && ly.includes('catch {'))

const co = ler('app/api/compose/route.ts')
// Same shared execution path now also serves unlock. Silence is the deliberate
// fallback for grief/joy until catalog tracks have valence-specific audition.
const score = ler('lib/musicScore.ts')
chk('compose importa o seletor compartilhado ligado ao Lyria', co.includes("from '@/lib/musicScore'") && score.includes("from '@/lib/lyriaMusic'"))
chk('caminho clássico: seletor com Lyria e rede compatível', co.includes('musicUrl = await selectMusicForScript(') && score.includes('await getLyriaMusicUrl(') && score.includes('direction.curatedFallback'))
chk('caminho hollywood: usa o mesmo seletor', co.includes('hollywoodMusicUrl = await selectMusicForScript('))
chk('o slot/mix do Creatomate não mudou (musicUrl continua o mesmo nome)', co.includes('musicUrl: hollywoodMusicUrl'))

console.log('\nC) IMAGEM — Nano Banana Pro (verificação: já estava no ar)')
const im = ler('app/api/images/generate/route.ts')
chk('slug fal-ai/nano-banana-pro presente no /images', im.includes("slug: 'fal-ai/nano-banana-pro'"))
chk('resolução NÃO enviada → default 1K (o 4K dobraria o custo em silêncio)', !im.includes("resolution"))
chk('débito idempotente com estorno em falha continua', im.includes('debitVideoCredits') && im.includes('refund'))

console.log('\nD) VIDEO — Seedance 2.5 (familia s25, gate interno)')
const rt = desfazH3max('lib/hollywood/router.ts', ler('lib/hollywood/router.ts')) // KINEO-H3MAX-2026-10-13 — reancorado (ver o import)
chk('slugs reais fal-ai/seedance-2.5/* (o do estudo dava 404)', rt.includes("'fal-ai/seedance-2.5/text-to-video'") && rt.includes("'fal-ai/seedance-2.5/image-to-video'"))
chk("familia 's25' no tipo CinematicFamily", rt.includes("'hollywood' | 'h3' | 'omni' | 's25'"))
chk('ponto unico de modelo conhece a familia', rt.includes("if (family === 's25') return hasAnchor ? S25_I2V_MODEL : S25_T2V_MODEL"))
chk('opcao esperta do fundador: 480p ($0.208/s) + Enhance no master', rt.includes('S25_USD_PER_SECOND = 0.208') && rt.includes("S25_RESOLUTION = '480p'"))
const rc = desfazH3max('app/api/generate-video-cinematic/route.ts', ler('app/api/generate-video-cinematic/route.ts')) // KINEO-H3MAX-2026-10-13
chk('s25 entra na MESMA estrada (contrato de cena de graca)', /wantsHollywood \|\| wantsH3 \|\| (?:wantsH3Max \|\| )?wantsOmni \|\| wantsS25/.test(rc))
chk('GATE le o interruptor unico (S25_PUBLIC) + conta interna', rc.includes("wantsS25 && !S25_PUBLIC && !isInternalEmail(user.email)"))
const lc = ler('lib/engineLaunch.ts')
// REANCORADO KINEO-S25-ABRE-2026-10-06: o interruptor abriu (aposta A do fundador, 06/10) — público para VER, só plano pago
// USA (o portão pago na rota, lib/s25Access.ts; provado em scripts/test-s25-abre-2026-10-06.mjs).
chk('interruptor unico existe e esta ABERTO (S25_PUBLIC=true, 06/10) com o portao pago na rota', lc.includes('export const S25_PUBLIC = true') && rc.includes("import { s25AccessFor } from '@/lib/s25Access'"))
// 22/12: em 11/12 a oferta de filme ficou só com Standard e Kling 4.0 (isPublicFilmEngine). A regra é a de sempre: nenhum botão que o público não pode apertar.
const oferta = ler('lib/create/publicFilmControls1112.ts')
chk('mega-menu da home nao oferece o 2.5, que saiu da oferta', !/engine=s25|key: 's25'/.test(ler('app/KineoLanding.tsx')) && oferta.includes("return engine === 'seedance' || engine === 'hollywood'"))
chk('/generate: Omni retirado da oferta aprovada + 2.5 atras do gate', /OFFER_RETIRED_ENGINE_KEYS: readonly string\[\] = \['omni'[^\]]*\]/.test(lc) && !/key: 'omni', label: 'Omni Flash'/.test(ler('app/(dashboard)/generate/GenerateClient.tsx')) && !ler('app/(dashboard)/generate/GenerateClient.tsx').includes("key: 's25'") && ler('app/(dashboard)/generate/GenerateClient.tsx').includes('if (isPublicFilmEngine(engine)) {'))
// 15/09 (KINEO-MOTOR-EM-MANUTENCAO): o pricing deixou de listar o 2.5 pelo interruptor S25_PUBLIC porque o motor está pausado (a linha do flagship virou só Kling 3); schema e calculadora seguem lendo o interruptor único.
chk('pricing / schema / calculadora atras do interruptor', (ler('app/pricing/PricingClient.tsx').includes('S25_PUBLIC ?') || ler('app/pricing/PricingClient.tsx').includes('KINEO-MOTOR-EM-MANUTENCAO')) && ler('components/StructuredData.tsx').includes('VIDEO_ENGINE_COUNT_WORD') && !/s25|Seedance 2\.5/i.test(ler('app/cheapest-ai-shorts-maker/ShortCostCalculator.tsx')))
chk("armadilha 1: duration e STRING '4'..'30'", rc.includes("duration: String(Math.max(4, Math.min(30,"))
chk("armadilha 2: t2v envia o quadro pedido explicitamente, com padrão 9:16", /S25_T2V_MODEL\) \{[^}]*aspect_ratio: frame\.falAspectRatio/s.test(rc) && rc.includes('const frame = aspectSpec(aspect)') && ler('lib/aspect.ts').includes("export const DEFAULT_ASPECT: Aspect = '9:16'"))
chk('armadilha 3: generate_audio false (C1 — narracao e do usuario)', /S25_I2V_MODEL\) \{[^}]*generate_audio: false/s.test(rc))
chk('preco FINAL 150cr espelhado nos dois lados da cobranca', rc.includes('S25_CREDIT_COST = 150') && ler('lib/credits/engineCost.ts').includes('return 150'))
chk('#128c CONSERTADO: claim assina o motor REAL (ramo omni existia so no quality)', /claimEngine = wantsS25[^;]*wantsOmni[^;]*'omni'/s.test(rc))
const co2 = ler('app/api/compose/route.ts')
chk('compose monta s25 pelo caminho hollywood (nao o classico)', co2.includes("quality === 'cinematic_omni' || quality === 'cinematic_s25') {"))
chk('mute no compose = segunda trava do audio', /muteClipAudio: [^\n]*\|\| quality === 'cinematic_s25',/.test(co2))
chk('selo honesto: engineLabel diz Seedance 2.5', ler('lib/engineLabel.ts').includes("cinematic_s25: 'Seedance 2.5'"))

console.log(`\n═══ ${ok} passaram, ${bad} falharam ═══\n`)
process.exit(bad === 0 ? 0 : 1)
