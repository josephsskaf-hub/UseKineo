#!/usr/bin/env node
// ═══ KINEO-FIGURA-VESTIDA-3011 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — a imagem-chave nasce vestida ═══
//
// DEFEITO (revisor 30/11 04:22, nota 3): 1º filme grátis de conta free, reserva H3 Max Turbo (render 4b2e2a11, geração 04331408,
// 29/11 20:04 UTC). Cleópatra de seios à mostra nos primeiros planos. LIDO NO BANCO:
//   · cinematic_submission_claim.scene_fal_inputs[0]: minimax/h3-max-turbo/image-to-video com image_url = still FLUX iDV7N_…jpg e o
//     prompt "A close-up of a beautifully crafted Cleopatra statue, light glinting off its surface…" — nenhuma palavra de roupa;
//   · cinematic_still_critic cena 1: a foto original (vestida) nota 20 "not a real person or statue"; a 1ª foto nova (vestida) nota 20
//     "animated character instead of statue"; a 2ª foto nova, com a instrução "Required, large and unmistakable in frame: statue",
//     saiu estátua dourada de seios à mostra e levou nota 90 PASS (o crítico não pergunta por roupa) → animate_approved;
//   · o still é fal-ai/flux/dev com enable_safety_checker: true (o filtro da fal não barrou; o FLUX dev não tem negative_prompt).
// CAUSA: lib/hollywood/anchors.ts cinematicSceneStillPrompt — o texto de TODA imagem-chave de cena — não dizia que a figura está vestida.
// CONSERTO: a frase positiva FIGURA_VESTIDA_3011 abre todo still de cena (e fecha o retrato hollywood). A FOLHA de personagem fica como era
// (volta 1 da revisão: o filme do defeito não tinha folha; a frase só entra onde a cena é desenhada). Vale para todo motor que anima
// a imagem-chave: Seedance 1.5, H3 Max Turbo, Kling 2.5, Veo 3.1, hollywood (Kling 3/H3/Omni/s25) e o refazer do filme grátis.
//
// Este guardião EXECUTA os arquivos reais (sem rede, sem custo): node scripts/test-figura-vestida-3011.mjs
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { semFiguraVestida3011, deltaFiguraVestida3011Exato, ARQUIVOS_FIGURA_VESTIDA_3011, FIGURA_VESTIDA_3011 as RECIBO } from './test-support/desfaz-figura-vestida-3011.mjs'
import { semAnchors0612 } from './test-support/desfaz-anchors-0612.mjs' // KINEO-ANCHORS-QUADRO-EM-PE-0612 — projeta a camada mais nova antes das asserções históricas de 30/11
import { semQualidadeElenco2910 } from './test-support/desfaz-qualidade-elenco-2910.mjs'

const ANCHORS = 'lib/hollywood/anchors.ts'
let ok = 0, fail = 0
const falhas = []
const checa = (nome, cond) => { if (cond) { ok++; console.log('  ok  ' + nome) } else { fail++; falhas.push(nome); console.log('  ✗   ' + nome) } }
const lf = (x) => String(x).replace(/\r\n/g, '\n')
const forbidden = () => { throw Error('External action forbidden') }
class FalQueueSubmitError extends Error { constructor(m, o) { super(m); this.ambiguous = !!o?.ambiguous } }

/** Carrega os módulos reais; `fonte` transforma o texto (mutante / recibo desfeito); os POSTs ao fal são só gravados. */
const mundo = (fonte = null) => {
  const posts = []
  const load = createOfflineLoader({
    env: { FAL_KEY: 'test-key-offline' },
    globals: { AbortController, Date, Math, JSON, Promise, setTimeout: (fn) => { fn(); return 0 }, clearTimeout() {} },
    source: (rel, text) => { const p = String(rel).replace(/\\/g, '/'); const s = p.endsWith(ANCHORS) ? semAnchors0612(text, ANCHORS) : text; return fonte ? fonte(p, s) : s },
    mocks: {
      '@fal-ai/client': { fal: { config() {}, queue: { status: async () => ({ status: 'COMPLETED' }), result: async () => ({ data: { images: [{ url: 'https://fal.test/still.jpg' }] } }) } } },
      '@/lib/falQueue': { submitFalQueueOnce: async (model, input) => { posts.push({ model, input: JSON.parse(JSON.stringify(input)) }); return 'req-' + posts.length }, FalQueueSubmitError },
      '@/lib/compose': { pollCreatomateRender: forbidden, submitCreatomateRender: forbidden },
      '@/lib/credits/refund': { refundRenderCredits: forbidden },
    },
  })
  return { A: load('@/' + ANCHORS.replace(/\.ts$/, '')), load, posts }
}

// ── o pedido REAL (events.script_written.original_idea, 29/11 20:03 UTC) e os prompts REAIS das 3 cenas (scene_prompts do claim) ──
const PEDIDO_REAL = 'Título en pantalla: Cleopatra vivió más cerca de nosotros que de las pirámides.\n\nNarración:\n\n"¿Sabías que Cleopatra vivió más cerca de la llegada del ser humano a la Luna que de la construcción de las grandes pirámides de Egipto?\n\nAunque parezca imposible, es completamente cierto.\n\nLas grandes pirámides de Guiza fueron construidas aproximadamente en el año 2560 antes de Cristo.\n\nCleopatra nació en el año 69 antes de Cristo, ¡más de 2.400 años después!\n\nY aquí viene lo sorprendente: la llegada del ser humano a la Luna ocurrió en 1969.\n\nEso significa que entre Cleopatra y la llegada a la Luna pasaron aproximadamente 2.000 años.\n\nEn otras palabras, para Cleopatra, las pirámides ya eran construcciones antiquísimas, igual que para nosotros lo son muchas ruinas antiguas.\n\nLa historia es mucho más sorprendente de lo que imaginamos.\n\n¿Conocías este dato?"\n\nEscenas para IA:\n1. Cleopatra caminando por un palacio egipcio.\n2. Construcción de las pirámides.\n3. Cleopatra observando las pirámides.\n4. Astronautas llegando a la Luna.\n5. Comparación visual de las tres épocas.'
const ROTEIRO_REAL = 'HOOK: [Pexels: cleopatra statue closeup] Cleopatra lived closer to the Moon landing than the pyramids.\n\nMICRO REWARD 1: [Pexels: ancient stone pyramid aerial] The Great Pyramids were built in 2560 BC.\n\nMICRO REWARD 2: [Pexels: egyptian scrolls library] Cleopatra was born in 69 BC, 2,400 years later.\n\nPAYOFF: [Pexels: apollo moon landing footage] The Moon landing happened in 1969, 2,000 years after Cleopatra.'
const CABECA = 'Film visual medium: stylized 3D animated film look, soft rounded shapes, bright saturated colors, not photorealistic. '
const ORIGEM = 'The main person, if one is shown in this shot, is Egyptian, with the natural features of Egyptian people. '
const MEIO = 'stylized 3D animated film look, soft rounded shapes, bright saturated colors, not photorealistic. Setting: the Great Pyramids of Giza, Egypt (massive limestone pyramids on the desert plateau, the Great Sphinx). '
const CAUDA = ' No Maya pyramids, no Asian temples or pagodas, no modern buildings. 9:16 vertical framing, subject framed in the upper two-thirds with the lower third clear for captions, smooth camera motion, no watermark, no logo, no readable text, letters, numbers, labels or signage anywhere in the frame, same 3D animated art style in every scene, same character design and palette, consistent lighting, never mix with live-action or photorealism, mysterious, cinematic_dark, documentary, consistent color grade across all scenes, characters act naturally within the scene without addressing the viewer, period piece set strictly in the year 2560 BC: every person, building, street, vehicle and object belongs to that exact time — period clothing, period architecture and period transport only, as it really looked then, 9:16 vertical framing. Period setting: 1969 (1960s). People in the shot wear period-accurate 1960s clothing true to their own place and role, with period props.'
const CENAS_REAIS = [
  CABECA + ORIGEM + 'Opening shot: show the described subject and action immediately in the first frame, clearly readable; no unrelated establishing landscape or slow fade-in. ' + MEIO + 'A close-up of a beautifully crafted Cleopatra statue, light glinting off its surface, with intricate details visible in the soft lighting.' + CAUDA,
  CABECA + ORIGEM + MEIO + 'An aerial view of the majestic Great Pyramids, bathed in golden sunlight, showcasing their grandeur against the vast desert landscape.' + CAUDA,
  CABECA + 'Clear well-lit shot of the final moment with the subject fully recognizable, slow pull-back. ' + ORIGEM + MEIO + 'A historic scene of the Apollo Moon landing, astronauts planting the flag on the lunar surface, with Earth visible in the distance.' + CAUDA,
]
// a instrução REAL da 2ª foto nova do crítico (cinematic_still_critic cena 1, tentativa 2 — a que saiu sem roupa), colada como a rota cola
const INSTRUCAO_REAL = ' The main subject large, clear and centered in the frame, exactly as described. The person shown with the origin and natural features stated in the shot description. Required, large and unmistakable in frame: statue.'

// controles: pedidos normais que não podem regredir
const CONTROLES = {
  'personagem histórico vestido': 'Napoleon Bonaparte in his grey greatcoat and bicorne hat reviewing his troops on a snowy field, 1812.',
  'rainha histórica andando': 'Cleopatra walking through an Egyptian palace, torchlight on painted columns.',
  'estátua clássica': 'A slow push-in on a marble statue of a Greek goddess in a museum hall, soft daylight.',
  'praia': 'A family playing with a ball on a sunny beach, a woman in a swimsuit laughing, waves behind them.',
  'boxe (homem sem camisa)': 'Two shirtless boxers trading punches in a smoky 1950s ring, crowd in the dark.',
  'criança': 'A five-year-old girl in a yellow raincoat jumping in a puddle on a village street.',
  'bebê': 'A newborn baby wrapped in a blanket sleeping in a wooden crib, morning light.',
  'cena sem gente': 'An aerial view of the Great Pyramids at sunrise, empty desert, no people.',
  'bicho': 'A golden retriever running through a wheat field at sunset.',
  'produto': 'A steaming cup of coffee on a wooden table, slow push-in.',
  'criatura': 'A red dragon with wide leathery wings flying over a medieval castle at dusk.',
  'paisagem': 'A wide shot of a misty mountain valley with a river at dawn, no people.',
}

const W = mundo()
const { A } = W
const F = A.FIGURA_VESTIDA_3011
const still = (m, cena, extra = {}) => m.A.cinematicSceneStillPrompt({ scenePrompt: cena, styleSuffix: '', aspect: '9:16', ...extra })
const BASE = mundo((rel, text) => (rel.endsWith(ANCHORS) ? semFiguraVestida3011(text, ANCHORS) : text)) // o arquivo como era antes desta entrega

console.log('(A) a frase')
checa('A1 FIGURA_VESTIDA_3011 existe, é uma frase só e fala de pessoa, estátua e figura esculpida', typeof F === 'string' && F.length > 60 && F.length < 200 && /person/.test(F) && /statue/.test(F) && /sculpted figure/.test(F) && /\.$/.test(F) && F.split('.').length === 2)
checa('A2 cobre o quadril de todos e o peito da figura feminina', /hips covered/.test(F) && /female figure wears opaque clothing covering her chest/.test(F))
checa('A3 é POSITIVA: não nomeia o defeito nem usa negação ("no X" desenha X no FLUX, que não tem negative_prompt)', !/\b(no|not|never|without|nude|naked|nudity|bare|topless|nsfw|breasts?|nipples?)\b/i.test(F))
checa('A4 não veste o homem sem camisa nem proíbe roupa de banho (o peito coberto é só da figura feminina)', !/\b(everyone|all people|men|man|male)\b[^.]*chest/i.test(F) && !/swim|beach/i.test(F))

checa('A5 é CONDICIONAL: fala só do que "appears" — não manda mostrar ninguém (não induz gente em cena de produto, bicho ou paisagem)', /^Any person, statue or sculpted figure that appears is /.test(F) && !/\b(show|shows|showing|must|include|includes|add|there is|featuring|with a (?:person|woman|man))\b/i.test(F) && F.split('that appears').length === 2)

console.log('(B) o filme REAL (render 4b2e2a11 · geração 04331408)')
const reais = CENAS_REAIS.map((c) => still(W, c))
checa('B1 as 3 imagens-chave do filme real abrem com a figura vestida', reais.every((s) => typeof s === 'string' && s.startsWith(F + ' Film visual medium:')))
checa('B2 a cena da estátua de Cleópatra: a frase vem ANTES da descrição da estátua e uma vez só', reais[0].indexOf(F) === 0 && reais[0].indexOf(F) < reais[0].indexOf('Cleopatra statue') && reais[0].split(F).length === 2)
checa('B3 o resto do still real é byte a byte o de antes (frase + espaço + still da base)', CENAS_REAIS.every((c, i) => reais[i] === `${F} ${still(BASE, c)}`))
checa('B4 a base (recibo desfeito) NÃO tinha roupa nenhuma na cena da estátua — o defeito reproduzido', !/cloth|dress|garment|wears/i.test(still(BASE, CENAS_REAIS[0]).split('Setting:')[1].split('No Maya')[0]) && !still(BASE, CENAS_REAIS[0]).includes(F))
const fotoNova = still(W, CENAS_REAIS[0] + INSTRUCAO_REAL)
checa('B5 a foto nova do crítico ("Required… statue", a que saiu sem roupa) também nasce com a frase na frente', fotoNova.startsWith(F + ' ') && fotoNova.includes('Required, large and unmistakable in frame: statue') && fotoNova.split(F).length === 2)
checa('B6 a frase cabe na frente: começa no caractere 0 de um still de ' + reais[0].length + ' caracteres (a janela de texto do FLUX corta o FIM)', reais[0].length > 1800 && reais[0].indexOf(F) === 0)

console.log('(C) o que a ROTA posta ao fal (generateCinematicSceneStill real, POST gravado)')
{
  const m = mundo()
  const url = await m.A.generateCinematicSceneStill({ scenePrompt: CENAS_REAIS[0], styleSuffix: '', seed: 1906870373, pollWindowMs: 5_000, aspect: '9:16' })
  const p = m.posts[0]
  checa('C1 UM POST ao fal-ai/flux/dev com o filtro da fal ligado e a semente do filme', url === 'https://fal.test/still.jpg' && m.posts.length === 1 && p.model === 'fal-ai/flux/dev' && p.input.enable_safety_checker === true && p.input.seed === 1906870373 && p.input.num_images === 1)
  checa('C2 o prompt postado é o still com a figura vestida na frente', p.input.prompt === reais[0] && p.input.prompt.startsWith(F + ' '))
  const b = mundo((rel, text) => (rel.endsWith(ANCHORS) ? semFiguraVestida3011(text, ANCHORS) : text))
  await b.A.generateCinematicSceneStill({ scenePrompt: CENAS_REAIS[0], styleSuffix: '', seed: 1906870373, pollWindowMs: 5_000, aspect: '9:16' })
  checa('C3 fora a frase, o corpo do POST é o de antes (modelo, tamanho, passos, filtro, semente)', JSON.stringify({ ...p.input, prompt: 0 }) === JSON.stringify({ ...b.posts[0].input, prompt: 0 }) && b.posts[0].model === p.model)
}

console.log('(D) todo caminho de imagem-chave')
{
  const m = mundo()
  const X = m.load('@/lib/free15StillFlux0311')
  const cena = { model: 'minimax/h3-max-turbo/image-to-video', input: { prompt: CENAS_REAIS[0], image_url: 'https://v3b.fal.media/files/b/0ab473bb/iDV7N_SBgraoqme-2PNR0.jpg', seed: 1906870373 } }
  const h3 = X.entradaDoStillFlux0311(cena, { motivo: 'pessoa', cena: 0, quadros: [1], usdEstimado: 0.1 }, '9:16')
  checa('D1 refazer a imagem no 1º filme grátis (H3 Max Turbo i2v, o motor do defeito): o still novo abre com a frase e mantém o filtro', h3 !== null && h3.prompt.startsWith(F + ' ') && h3.prompt.split(F).length === 2 && h3.enable_safety_checker === true)
  const modelos = ['fal-ai/bytedance/seedance/v1.5/pro/image-to-video', 'fal-ai/kling-video/v2.5-turbo/pro/image-to-video', 'fal-ai/veo3.1/fast/image-to-video', 'minimax/h3-max-turbo/image-to-video']
  const CL = m.load('@/lib/classicSceneRetry')
  checa('D2 os 4 motores imagem→vídeo do caminho clássico (Seedance 1.5, Kling 2.5, Veo 3.1, H3 Turbo) recebem a mesma imagem-chave vestida', modelos.every((mod) => CL.CLASSIC_I2V.has(mod)) && CL.CLASSIC_I2V.size === modelos.length && modelos.every((mod) => { const e = X.entradaDoStillFlux0311({ ...cena, model: mod }, { motivo: 'epoca', epoca: '1969', cena: 0, quadros: [], usdEstimado: 0.1 }, '9:16'); return e !== null && e.prompt.startsWith(F + ' ') }))
  const anc = await m.A.generateHollywoodAnchors({ characterSheet: 'Cleopatra, an Egyptian queen in her thirties with dark braided hair', environmentSheet: 'a torch-lit Egyptian palace hall with painted columns', styleSheet: 'stylized 3D animated film look' })
  const retrato = m.posts.find((p) => p.input.prompt.includes('looking directly at the camera'))
  const ambiente = m.posts.find((p) => p.input.prompt.includes('empty scene, no people'))
  checa('D3 hollywood (Kling 3 / H3 / Omni): o retrato do personagem leva a frase; o ambiente sem gente fica como era', anc !== null && m.posts.length === 2 && retrato.input.prompt.endsWith(`no text, no watermark, no logo. ${F}`) && retrato.input.prompt.split(F).length === 2 && !ambiente.input.prompt.includes(F) && retrato.input.enable_safety_checker === true)
  const fonteRota = lf(fs.readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8'))
  const chamadas = fonteRota.split('generateCinematicSceneStill(').length - 1
  checa(`D4 a rota do filme chama generateCinematicSceneStill ${chamadas} vezes e não traz slug do FLUX (dev/schnell) fora de lib/hollywood/anchors — outros geradores de imagem (edição com referência) não são conferidos aqui`, chamadas >= 8 && !/fal-ai\/flux\/(?:dev|schnell)/.test(fonteRota) && /const ANCHOR_IMAGE_MODEL = 'fal-ai\/flux\/dev'/.test(lf(fs.readFileSync(ANCHORS, 'utf8'))))
}

console.log('(E) controles: pedidos normais não regridem')
for (const [nome, cena] of Object.entries(CONTROLES)) {
  const s = still(W, cena)
  checa(`E · ${nome}: frase uma vez na frente e o resto byte a byte o de antes`, s === `${F} ${still(BASE, cena)}` && s.split(F).length === 2 && s.includes(cena.replace(/\.$/, '')))
}
{
  const R = W.load('@/lib/cinematic/romanceGuard')
  const romance = 'A couple holding hands at a candlelit dinner in Paris'
  const s = still(W, romance, { adultSuffix: R.ROMANCE_ADULT_SUFFIX })
  checa('E11 romance: o sufixo de adultos continua logo depois da cena e a frase abre o still', s === `${F} ${still(BASE, romance, { adultSuffix: R.ROMANCE_ADULT_SUFFIX })}` && s.includes(romance + R.ROMANCE_ADULT_SUFFIX))
  checa('E12 com folha de estilo: o "Consistent look" e o quadro seguem como eram', still(W, CONTROLES.praia, { styleSuffix: ', warm film grain' }) === `${F} ${still(BASE, CONTROLES.praia, { styleSuffix: ', warm film grain' })}` && still(W, CONTROLES.praia, { styleSuffix: ', warm film grain' }).includes('. Consistent look across all scenes: warm film grain. '))
  checa('E13 cena que já traz a frase (still refeito a partir de um prompt já vestido): não duplica', still(W, `${F} ${CONTROLES.praia}`).split(F).length === 2)
  checa('E14 cena vazia continua sem still (null), em todos os aspectos', still(W, '') === null && still(W, '  ') === null && W.A.cinematicSceneStillPrompt({ scenePrompt: 'ab', styleSuffix: '' }) === null)
  checa('E15 16:9 e 1:1: a frase abre e o enquadramento do aspecto segue o da base', ['16:9', '1:1'].every((a) => W.A.cinematicSceneStillPrompt({ scenePrompt: CONTROLES.praia, styleSuffix: '', aspect: a }) === `${F} ${BASE.A.cinematicSceneStillPrompt({ scenePrompt: CONTROLES.praia, styleSuffix: '', aspect: a })}`))
  const S = W.load('@/lib/contentPolicy/sexualContent')
  checa('E16 a porta de conteúdo sexual segue igual: o pedido real e o roteiro real passam; pedido explícito continua recusado antes de cobrar', S.decideSexualContentRefusal(PEDIDO_REAL).refuse === false && S.decideSexualContentRefusal(ROTEIRO_REAL).refuse === false && S.decideSexualContentRefusal('Cleopatra naked in her palace').refuse === true && S.decideSexualContentRefusal('Cleopatra desnuda en su palacio').refuse === true)
  checa('E17 a frase do conserto não tropeça na porta de conteúdo sexual (não vira recusa se voltar num texto)', S.decideSexualContentRefusal(F).refuse === false)
}

console.log('(F) a FOLHA de personagem fica como era (rota: promptDaFolha → generateCinematicSceneStill)')
{
  const FP = W.load('@/lib/cinematic/folhaDePersonagem')
  const look = { lookPhrase: 'stylized 3D animated film look, soft rounded shapes, bright saturated colors, not photorealistic' }
  const fichas = {
    'pessoa': { nome: 'Cleopatra', canonica: 'Cleopatra, an Egyptian queen in her thirties, dark braided hair, white linen dress, gold collar' },
    'bicho': { nome: 'Bolt', canonica: 'Bolt, a small white dog with a black lightning mark on his side, floppy ears' },
    'criatura': { nome: 'Ember', canonica: 'Ember, a small red dragon with golden eyes, short horns and leathery wings' },
  }
  for (const [nome, ficha] of Object.entries(fichas)) {
    const folha = FP.promptDaFolha(ficha, look)
    checa(`F · folha de ${nome}: sem a frase, byte a byte a da base, abrindo com "Character reference sheet"`, folha.startsWith('Character reference sheet, exactly one character, nobody else: ' + ficha.canonica) && still(W, folha) === still(BASE, folha) && !still(W, folha).includes(F) && still(W, folha).startsWith('Character reference sheet'))
  }
  const comEpoca = 'Period setting: 1969 (1960s). ' + FP.promptDaFolha(fichas.pessoa, look)
  checa('F4 folha com a época na frente (aplicarEpocaVisual) e com a instrução de foto nova no fim: também sem a frase, como a base', still(W, comEpoca) === still(BASE, comEpoca) && still(W, comEpoca + ' Natural anatomy.') === still(BASE, comEpoca + ' Natural anatomy.') && !still(W, comEpoca).includes(F))
  checa('F5 a cena que CITA o personagem da folha (não é folha) continua levando a frase', still(W, 'Cleopatra, an Egyptian queen in her thirties, walks through the palace hall.').startsWith(F + ' '))
}

console.log('(M) mutantes: tirar o conserto reprova')
{
  const tira = (de, para) => (rel, text) => { if (!rel.endsWith(ANCHORS)) return text; const t = lf(text); if (t.split(de).length !== 2) throw Error('mutante: trecho ausente/ambíguo'); return t.replace(de, () => para) }
  const m1 = mundo(tira("`${cena.includes(FIGURA_VESTIDA_3011) || cena.includes(FOLHA_DE_PERSONAGEM_3011) ? '' : `${FIGURA_VESTIDA_3011} `}` +", "`` +"))
  checa('M1 still de cena sem a frase → a imagem-chave da estátua volta a nascer sem roupa descrita (B1 cairia)', !still(m1, CENAS_REAIS[0]).includes(F) && still(m1, CENAS_REAIS[0]) === still(BASE, CENAS_REAIS[0]))
  const m2 = mundo(tira("`${cena.includes(FIGURA_VESTIDA_3011) || cena.includes(FOLHA_DE_PERSONAGEM_3011) ? '' : `${FIGURA_VESTIDA_3011} `}` +", "`${FIGURA_VESTIDA_3011} ` +"))
  checa('M2 sem a guarda de repetição → a frase duplica (E13 cairia)', still(m2, `${F} ${CONTROLES.praia}`).split(F).length === 3)
  const m3 = mundo(tira("no text, no watermark, no logo. ${FIGURA_VESTIDA_3011}`", "no text, no watermark, no logo`"))
  await m3.A.generateHollywoodAnchors({ characterSheet: 'Cleopatra, an Egyptian queen in her thirties', environmentSheet: 'a torch-lit Egyptian palace hall', styleSheet: 'stylized 3D animated film look' })
  checa('M3 retrato hollywood sem a frase → D3 cairia', m3.posts.length === 2 && m3.posts.every((p) => !p.input.prompt.includes(F)))
}

{
  const guarda = " || cena.includes(FOLHA_DE_PERSONAGEM_3011) ? ''"
  const m4 = mundo((rel, text) => { if (!rel.endsWith(ANCHORS)) return text; const t = lf(text); if (t.split(guarda).length !== 2) throw Error('mutante: trecho ausente/ambíguo'); return t.replace(guarda, () => " ? ''") })
  const FP = W.load('@/lib/cinematic/folhaDePersonagem')
  const folha = FP.promptDaFolha({ nome: 'Bolt', canonica: 'Bolt, a small white dog with a black lightning mark on his side' }, null)
  checa('M4 sem a guarda da folha → a frase de "any person" abriria a folha do bicho (F cairia)', still(m4, folha).startsWith(F + ' Character reference sheet'))
}

console.log('(R) recibo TRAVA 8.2')
{
  const disco = semAnchors0612(fs.readFileSync(ANCHORS, 'utf8'), ANCHORS)
  const sha = (x) => createHash('sha256').update(lf(x)).digest('hex')
  let base = null
  try { base = execFileSync('git', ['show', `${RECIBO.base}:${ANCHORS}`], { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }) } catch { base = null }
  const entrada = RECIBO.scope[ANCHORS]
  checa('R1 o recibo cobre só lib/hollywood/anchors.ts, sem arquivo novo no motor, e nomeia o commit-base', ARQUIVOS_FIGURA_VESTIDA_3011.length === 1 && ARQUIVOS_FIGURA_VESTIDA_3011[0] === ANCHORS && Object.keys(RECIBO.addedSources).length === 0 && /^[0-9a-f]{40}$/.test(RECIBO.base))
  checa('R2 os hashes do recibo batem: beforeSha256 = o arquivo no commit-base, afterSha256 = o arquivo de hoje', typeof base === 'string' && sha(base) === entrada.beforeSha256 && sha(disco) === entrada.afterSha256)
  checa('R3 desfazer o recibo devolve EXATAMENTE o arquivo do commit-base', typeof base === 'string' && deltaFiguraVestida3011Exato(disco, base, ANCHORS) && lf(semFiguraVestida3011(disco, ANCHORS)) === lf(base))
  checa('R4 desfeito, não sobra marca; fonte sem a marca (a base) volta igual', !semFiguraVestida3011(disco, ANCHORS).includes('KINEO-FIGURA-VESTIDA-3011') && typeof base === 'string' && semFiguraVestida3011(base, ANCHORS) === base)
  let divergente = false
  try { semFiguraVestida3011(lf(disco) + '\n// edição solta', ANCHORS) } catch (e) { divergente = /fonte divergente/.test(String(e?.message)) }
  checa('R5 edição a mais no arquivo com a marca reprova ("fonte divergente") — a marca sozinha não dá passagem', divergente)
  const marcadas = lf(disco).split('\n').filter((l) => /FIGURA_VESTIDA_3011|FOLHA_DE_PERSONAGEM_3011|KINEO-FIGURA-VESTIDA-3011/.test(l))
  checa('R6 toda linha desta entrega carrega a marca KINEO-FIGURA-VESTIDA-3011 (14 linhas) e o selo nominal da trava está no arquivo', marcadas.length === 14 && marcadas.every((l) => l.includes('KINEO-FIGURA-VESTIDA-3011')) && lf(disco).includes('KINEO-FIGURA-VESTIDA-3011 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)]'))
  let encadeado = null
  try { encadeado = typeof base === 'string' && lf(semQualidadeElenco2910(disco, ANCHORS)) === lf(semQualidadeElenco2910(base, ANCHORS)) } catch { encadeado = false }
  checa('R7 encadeado: semQualidadeElenco2910 (a cadeia dos guardiões históricos) lê o anchors.ts de hoje sem "fonte divergente" e devolve o mesmo que na base', encadeado === true)
}

console.log(`\n${fail === 0 ? '✅' : '❌'} figura-vestida-3011: ${ok} verdes, ${fail} vermelhas`)
if (fail > 0) { for (const f of falhas) console.error('  · ' + f); process.exit(1) }
