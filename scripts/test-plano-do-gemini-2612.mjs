// KINEO-PLANO-DO-GEMINI-2612 — guardião offline: no filme em blocos a ação de cada parte chega inteira ao Gemini; o plano do Kling 4 não muda uma letra.
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const NUM = 'lib/cinematic/planoDoGemini2612.ts', QUAL = 'lib/cinematic/filmQuality.ts', CENA = 'lib/cinematic/cenaKling4.ts', BLOCO = 'lib/cinematic/omniMultiBloco0612.ts', LONGO = 'lib/cinematic/omniLongoContinuidade0912.ts', JUIZ = 'lib/cinematic/juizMultiBloco1112.ts', DESP = 'lib/cinematic/omniMultiBlocoDespacho0612.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const lf = t => t.replace(/\r\n/g, '\n')
const mundo = (troca = null) => {
  const L = createOfflineLoader({ source: (rel, t) => {
    const s = lf(t)
    if (!troca || rel !== troca[0]) return s
    assert.equal(s.split(troca[1]).length, 2, 'alvo único: ' + troca[1])
    return s.replace(troca[1], () => troca[2])
  } })
  return { K: L(CENA), B: L(BLOCO), N: L(NUM), J: L(JUIZ), D: L(DESP), st: L('lib/cinematic/sceneStyle.ts').deriveStyleAnchor('x') }
}
// roteiro inventado: oito partes, duas por cena; as mesmas formas do corte (o objeto pego, o objeto na mão, a mancha)
const PARTES = [
  ['Ida kneels on a wet platform at dusk and lifts a small blue tin box', 'In 1928 Ida finds a box on the platform every Friday'],
  ['close-up of Ida on the platform reading a folded paper, wind in her green shawl', 'sent by a driver who left before she arrived.'],
  ['Ida at a bench in the station at night, touching her green shawl, tickets under a brass lamp', 'He knows her shawl, her hat, the bench where she waits.'],
  ['Ida lowers a small blue tin box under a loose floorboard full of boxes', 'She hides each box and tells nobody at home.'],
  ['Ida steps in from the snow, shivering, holding a dripping blue tin box', 'Tonight the train leaves one more on the rails.'],
  ['Ida unfolds a small brown paper under the brass lamp, her hair wet', 'Ida opens the paper and touches the first line.'],
  ['close-up of Ida staring at one fingertip stained with wet red paint', 'The paint is still wet on her hand.'],
  ['Ida at the tall station window at night, one small lamp swinging far down the track', 'She runs to the window and a lamp is swinging.'],
]
const FICHA = 'Ida, exactly as the author wrote; origin: an American person, with the natural features of American people; as the request describes: tall young woman with a loose black bun and brown eyes; a real person filmed in photorealistic live action, natural skin texture and real fabric clothing; period look: a person of 1928 with period-accurate 1920s hairstyle and clothing true to their own place and role'
const EPOCA = 'period piece set strictly in the year 1928: every person, building, street, vehicle and object belongs to that exact time — period clothing, period architecture and period transport only, as it really looked then'
const pleno = (acao, st, extra = '') => `Film visual medium: photorealistic, ultra-detailed. photorealistic, ultra-detailed. ${acao}. The same main character appears in this scene, consistent design: ${FICHA}. 9:16 vertical framing, subject framed in the upper two-thirds with the lower third clear for captions, smooth camera motion, no watermark, no logo, no readable text, letters, numbers, labels or signage anywhere in the frame${st.suffix}, characters act naturally within the scene without addressing the viewer, ${EPOCA}, 9:16 vertical framing. Period setting: 1928 (1920s). Every page shows only aged texture and faint decorative lines.${extra}`
const tem = (texto, acao) => texto.toLowerCase().includes(acao.toLowerCase())
const plano = (g, acao, i, extra) => g.K.promptDaCenaKling4(pleno(acao, g.st, extra), g.st, i, false, { gemini: true })
const blocos = (g, fazer) => g.B.montarBlocosOmni0612({
  modo: 'public', casaExata: false, segundosAlvo: 30, aspecto: '9:16', manualShots: true, estiloVisual: g.st.lookPhrase + g.st.suffix,
  cenas: [0, 1, 2, 3].map(i => ({ prompt: fazer(PARTES[2 * i][0], i), voiceover: `${PARTES[2 * i][1]} ${PARTES[2 * i + 1][1]}`, seconds: 7.5, stillUrl: null, partes: [0, 1].map(k => ({ prompt: fazer(PARTES[2 * i + k][0], i), voiceover: PARTES[2 * i + k][1] })) })),
  narracaoCompleta: PARTES.map(p => p[1]).join(' '), referencias: [{ url: 'https://example.invalid/ida.jpg', tipo: 'humano', descricao: 'Ida, tall young woman' }],
}).blocos.map(b => b.input.prompt)

// a impressão do plano do Kling 4, tirada da main antes desta peça
const KLING = 'e2886284fa9b9e3a8b6b180bca5ee93ed41626d3f13577ecf57b83e092c6f4e1'
const dedo = g => crypto.createHash('sha256').update(PARTES.flatMap(([a], i) => ['', ' Setting of this film: a wet platform.', ' Setting as the customer asked: a quiet station.'].flatMap(x => [g.K.promptDaCenaKling4(pleno(a, g.st, x), g.st, i), g.K.promptDaCenaKling4(pleno(a, g.st, x), g.st, i, true, { contaDaCasa: true })])).join('\n')).digest('hex')

function prova(g) {
  assert.equal(dedo(g), KLING, 'o plano do Kling 4 mudou')
  PARTES.forEach(([a], i) => {
    const p = plano(g, a, i)
    assert.ok(tem(p, a), 'ação inteira: ' + a)
    assert.ok(p.indexOf('Identity: Ida') > p.toLowerCase().indexOf(a.toLowerCase()), 'a ficha vem depois da ação')
    assert.ok(p.includes('loose black bun and brown eyes') && p.includes('clothing true to their own place and role'), 'a ficha chega inteira')
    assert.ok(/no readable text/.test(p) && p.endsWith('Mouth closed, no speaking.') && p.includes('faint decorative lines'), 'as proteções ficam')
    assert.ok(p.startsWith('Photoreal film. ') && p.includes('period piece set strictly in the year 1928. '), 'meio e época na frente')
    assert.ok(!/smooth camera motion|9:16|is an? ?\.| {2}|\. \.|, ,/.test(p), 'sem moldura nem toco: ' + p)
    assert.ok(p.length <= g.N.TETO_DO_PLANO_2612)
  })
  // a forma em que a época e o estilo vêm colados na ação: sem toco, sem estilo repetido, a origem uma vez só
  const colada = g.K.promptDaCenaKling4(`Film visual medium: photorealistic, ultra-detailed. photorealistic, ultra-detailed. ${PARTES[0][0]}. The scene is a ${EPOCA}. Everyone shown has the natural features of American people. The same main character appears in this scene, consistent design: a tall young woman, with a loose black bun. no readable text, letters, numbers, labels or signage anywhere in the frame`, g.st, 0, false, { gemini: true })
  assert.ok(tem(colada, PARTES[0][0]) && !/is an? ?\./.test(colada) && colada.split('natural features of American people').length === 2, colada)
  const semRosto = g.K.promptDaCenaKling4('Film visual medium: photorealistic, ultra-detailed. photorealistic, ultra-detailed. A blue tin box rests on wet rails, , rust around it, photorealistic, ultra-detailed, dramatic cinematic lighting, smooth camera motion, no readable text, letters, numbers, labels or signage anywhere in the frame', g.st, 0, false, { gemini: true })
  assert.ok(semRosto.includes('A blue tin box rests on wet rails, rust around it.') && !/dramatic cinematic|camera motion/.test(semRosto), semRosto)
  // no bloco inteiro, com a referência da pessoa
  const t = blocos(g, (a, i) => plano(g, a, i)), junto = t.join('\n')
  for (const [a] of PARTES) assert.ok(tem(junto, a), 'no bloco: ' + a)
  assert.ok(!/\. ;|; as the request[^.]*\. [^\n]*Identity:/.test(junto), 'a ficha não se parte')
  assert.equal((junto.match(/Identity: Ida, exactly as the author wrote; origin: an American person, with the natural features of American people; as the request describes/g) ?? []).length, 8)
  assert.ok(t.every(x => x.length < 9_000))
  // câmera: a que a cena pede não ganha outra por cima; e nenhuma entra que hoje não entrasse
  assert.ok(!/establishing shot|subject small/i.test(plano(g, PARTES[6][0], 0)))
  for (const [i, [a]] of PARTES.entries()) { const hoje = g.K.promptDaCenaKling4(pleno(a, g.st), g.st, i), eixo = g.K.eixoCurtoKling4(i); assert.ok(!plano(g, a, i).includes(eixo) || hoje.includes(eixo)) }
  const curta = 'Film visual medium: photorealistic, ultra-detailed. photorealistic, ultra-detailed. A lamp swings in the wind.'
  assert.ok(g.K.promptDaCenaKling4(curta, g.st, 0).includes(g.K.eixoCurtoKling4(0)) && g.K.promptDaCenaKling4(curta, g.st, 0, false, { gemini: true }).includes(g.K.eixoCurtoKling4(0)), 'a câmera de hoje continua')
  const perto = 'Film visual medium: photorealistic, ultra-detailed. photorealistic, ultra-detailed. A close-up of a lamp swinging in the wind.'
  assert.ok(g.K.promptDaCenaKling4(perto, g.st, 0).includes(g.K.eixoCurtoKling4(0)) && !g.K.promptDaCenaKling4(perto, g.st, 0, false, { gemini: true }).includes(g.K.eixoCurtoKling4(0)), 'o close que a cena pede não vira plano aberto')
  // lugar: o deduzido do filme só onde já entrava; o que o cliente pediu, sempre
  assert.ok(!plano(g, PARTES[4][0], 2, ' Setting of this film: a wet platform.').includes('Place: '))
  assert.ok(plano(g, PARTES[4][0], 2, ' Setting as the customer asked: a quiet station.').includes('Place: a quiet station. '))
}
// quem está em cena: o nome na ação, na fala ou abrindo a ficha; adereço, parente citado e foto não chamam ninguém
const REFS = [{ url: 'https://example.invalid/ida.jpg', tipo: 'humano', descricao: 'Ida, tall young woman' }, { url: 'https://example.invalid/rose.jpg', tipo: 'humano', descricao: 'Rose, older woman with grey hair' }]
const FICHA_FLOR = 'Identity: Ida, exactly as the author wrote; as the request describes: ' + 'tall young woman with a loose black bun, brown eyes and a calm face, '.repeat(4) + 'with a red rose pinned to her collar and a photograph of Rose in her pocket.'
function provaElenco(g) {
  const liga = (acao, fala = 'She waits for the last train.', refs = REFS, natural = true) => g.B.vincularReferenciasNoPlano0612(acao, fala, refs, natural)
  const dois = /Both Ida .* and Rose .*clearly visible together/
  for (const natural of [true, false]) {
    const so = liga('Photoreal film. Ida waits alone on the platform. ' + FICHA_FLOR + ' no readable text.', undefined, REFS, natural)
    assert.ok(!dois.test(so) && /Ida \([^)]*\) clearly visible in the foreground/.test(so), so)
    assert.ok(so.includes('red rose pinned to her collar'), 'a ficha segue inteira no plano')
  }
  assert.ok(!dois.test(liga('Photoreal film. Ida waits alone on the platform. Identity: Ida, tall young woman.', 'Ida still remembers Rose.')), 'sozinha: a fala não chama a outra')
  assert.ok(!dois.test(liga('Photoreal film. Ida picks a rose in the garden. Identity: Ida, tall young woman.')), 'a flor não é a pessoa')
  // forma fechada: o retrato DE alguém não é a pessoa, na ação ou na fala; e "alone" cala a fala
  for (const [acao, fala] of [
    ['Ida waits alone on the platform, holding a photograph of Rose.'], ['Ida holds a faded photo of her sister Rose near the window.'], ["Ida stands at Rose's old grave in the snow."], ['Ida looks at a painting of Rose Miller.'],
    ['Ida opens the drawer.', 'Ida still keeps a photograph of Rose.'], ['Ida waits alone on the platform.', 'Rose never came back.'],
  ]) for (const natural of [true, false]) { const p = liga('Photoreal film. ' + acao + ' Identity: Ida, tall young woman.', fala, REFS, natural); assert.ok(!dois.test(p) && /Ida \([^)]*\) clearly visible in the foreground/.test(p), p); assert.ok(p.includes(acao.replace(/\.$/, '')), 'a ação não muda: ' + p) }
  // na dúvida, as duas, como hoje
  for (const [acao, fala] of [['Ida shows a photograph to Rose.'], ['Ida takes a photograph of Rose, who smiles into the camera.'], ['Ida takes a photograph of Rose.'], ["Ida takes Rose's photograph by the lake."], ['Ida paints a portrait of Rose in the studio.'], ['Ida looks at a photograph of Rose, who sits beside her.'], ['Ida holds a photograph of Rose and smiles at her.'], ['Ida holds the camera and takes a picture of Rose.'], ['Ida holds a photograph of Rose Miller and smiles at her.'], ['Ida takes a picture.', 'She takes a photograph of Rose.'], ['Ida and Rose sit alone on the bench.'], ['Ida and Rose are alone in the empty house.'], ['Rose and Ida wait alone by the door.'], ['Ida takes the letter from Rose, who stands beside her.'], ['Ida reads a letter from Rose by the lamp.'], ['Ida waits for Rose at the station.'],
    ['Rose takes the letter from the table while Ida watches.'], ['Ida holds a photograph of Rose while Rose sits beside her.'], ['Ida waits for the train with Rose.'], ["Rose's hand closes around the box as Ida lets go."], ['Ida is not alone on the bench.', 'Rose sat beside her.'], ['Ida waits alone until Rose arrives.'], ['A woman waits alone.', 'Ida waited for Rose.'], ["Ida takes a photograph of Rose's hands."],
  ]) assert.ok(dois.test(liga('Photoreal film. ' + acao + ' Identity: ' + (/A woman/.test(acao) ? 'a woman.' : 'Ida, tall young woman.'), fala)), acao)
  assert.ok(!dois.test(liga('Photoreal film. Ida opens the door. Identity: Ida, tall young woman, younger sister of Rose and taller than Rose.')), 'o parente citado na ficha')
  assert.ok(dois.test(liga('Photoreal film. A photograph of Rose hangs on the wall. Visible: Ida, tall young woman; Rose, older woman. no readable text.')), 'as duas em Visible')
  assert.ok(dois.test(liga('Photoreal film. Ida hands the letter to Rose. Identity: Ida, tall young woman.')))
  assert.ok(dois.test(liga('Photoreal film. They sit on the bench. Visible: Ida, tall young woman, black bun; Rose, older woman, grey hair. no readable text.')))
  assert.ok(dois.test(liga('Photoreal film. Ida opens the door. Identity: Ida, tall young woman.', 'Ida lets Rose come in.')), 'a fala que cita as duas vale como hoje')
  assert.ok(dois.test(liga('Photoreal film. IDA and ROSE cross the bridge.')))
  // papel e nome composto valem em minúscula
  assert.ok(/clearly visible in the foreground/.test(liga('Photoreal film. The diver surfaces near the boat.', 'It was cold.', [{ url: 'https://example.invalid/d.jpg', tipo: 'humano', descricao: 'Diver, 40s, grey beard' }])))
  assert.ok(/clearly visible in the foreground/.test(liga('Photoreal film. The train conductor climbs the stairs.', 'It was cold.', [{ url: 'https://example.invalid/k.jpg', tipo: 'humano', descricao: 'Train Conductor, old man' }])))
}
// o juiz do protagonista lê o plano curto, com a abertura; o motor recebe a ação inteira; o que o resumo cortou ainda veta
async function provaJuiz(g) {
  const enche = 'while the wind lifts the snow around the empty benches and the brass lamp swings above the door, '.repeat(8)
  const cenas = [0, 1, 2, 3].map(i => ({ prompt: `Photoreal film. A woman in a green shawl walks along platform ${i}, ${enche}and lifts a small blue tin box. Identity: a woman, green shawl.`, resumo: `Photoreal film. A woman in a green shawl walks along platform ${i}. Identity: a woman, green shawl.`, voiceover: `She walks along the cold platform number ${i} and waits for the slow train that brings one more box`, seconds: 7.5, stillUrl: `https://example.invalid/s${i}.jpg` }))
  const ver = async (cs, extra = '') => {
    let lido = null, foi = null; const pedidos = []
    await g.D.despacharOmniMultiBloco0612({ modo: 'public', casaExata: false, ehStandard: true, estrelaAtiva: false, segundosAlvo: 30, aspecto: '9:16', cenas: cs.map((c, i) => (i === 2 && extra ? { ...c, prompt: c.prompt.replace(' Identity:', ' ' + extra + ' Identity:') } : c)), narracaoCompleta: cs.map(c => c.voiceover).join(' '), estiloVisual: 'photorealistic, ultra-detailed', manualShots: false,
      revisarBlocos1112: async e => { foi = await g.J.juizDoMultiBloco1112({ ...e, modo: 'public', casaExata: false, descrever: async texto => { lido = texto; return { descricao: 'a woman in her thirties, green shawl', motivo: 'ok', usd: 0, ms: 1, naParte1: true, pessoa: true, noStill: true, podeReutilizar: true } } }); return foi && { prompts: foi.prompts, narracoes: foi.narracoes, protagonista: null } },
      submit: async (input, model) => { pedidos.push(String(input.prompt)); return { requestId: 'r' + pedidos.length, request_id: 'r' + pedidos.length, model } } })
    return { lido, foi, pedidos }
  }
  const com = await ver(cenas)
  assert.ok(com.foi && com.lido, 'o juiz foi chamado')
  assert.ok(com.lido.startsWith('STILL OF PART 1') && com.lido.length <= 6000 && !com.lido.includes('brass lamp swings'), 'o juiz lê o resumo com a abertura')
  assert.equal(com.foi.planoDoStillEnviado, true); assert.equal(com.foi.protagonistaNoStill, true)
  assert.ok(com.pedidos.length >= 2 && cenas.every((_, i) => com.pedidos.join('\n').includes(`platform ${i}, while the wind`)) && com.pedidos.join('\n').split('lifts a small blue tin box').length >= 5, 'o motor recebe a ação inteira')
  const outra = await ver(cenas, 'Another woman takes the box.')
  assert.ok(!outra.lido.includes('Another woman') && outra.foi.protagonista === null && outra.foi.motivoProtagonista === 'elenco_ambiguo', 'a segunda mulher que o resumo cortou ainda veta')
  const sem = await ver(cenas.map(({ resumo, ...c }) => c))
  assert.notEqual(sem.foi?.protagonistaNoStill, true, 'a contraprova do defeito: com o plano inteiro o juiz perde a abertura')
}
if (process.argv[2] === 'dedo') { console.log(dedo(mundo())); process.exit(0) }
prova(mundo()); provaElenco(mundo()); await provaJuiz(mundo())
// o corte de antes existe: com o texto do Kling 4 o bloco perde as ações
const g0 = mundo()
const antes = blocos(g0, (a, i) => g0.K.promptDaCenaKling4(pleno(a, g0.st), g0.st, i)).join('\n')
assert.ok(PARTES.filter(([a]) => tem(antes, a)).length <= 3, 'a contraprova do defeito')
// a rota: partes, cenas e ensaio usam o plano do Gemini; o Kling 4 continua com o dele
const rota = lf(fs.readFileSync(ROTA, 'utf8'))
assert.equal(rota.split("(typeof planoNoMotor2612 === 'function' ? planoNoMotor2612(i) : null) ?? kling4Prompts[i] ?? classicScenePrompts[i]").length - 1, 2)
assert.ok(rota.includes('promptDaCenaKling4(p.prompt, styleAnchor, i, false, noGemini2612)') && rota.includes("(typeof planoDaCenaNoGemini2612 === 'function' ? planoDaCenaNoGemini2612(i) : null) ?? classicScenePrompts[i]"))
assert.ok(rota.includes('const kling4Prompts = classicScenePrompts.map((p, i) => promptDaCenaKling4(p, styleAnchor, i)) //') && rota.includes('kling4Prompts[i] === klingDeHoje2612[i] ? planoDaCenaNoGemini2612(i) : null'))
assert.ok(rota.includes('if (!noGemini2612 || semGente0112 || soBichos0112 || !classicScenePrompts[i]) return null'))
// desligado: 512 por plano, como antes
assert.equal(mundo([NUM, "PLANO_DO_GEMINI_2612: ModoPlanoDoGemini2612 = 'public'", "PLANO_DO_GEMINI_2612: ModoPlanoDoGemini2612 = 'off'"]).B.OMNI_SHOT_MAX_CODEPOINTS, 512)

const MUTANTES = [
  [NUM, 'NUCLEO_DO_GEMINI_2612 = 1_300', 'NUCLEO_DO_GEMINI_2612 = 410'], [NUM, 'TETO_DO_PLANO_2612 = 1_600', 'TETO_DO_PLANO_2612 = 512'], [NUM, 'FICHA_DO_GEMINI_2612 = 600', 'FICHA_DO_GEMINI_2612 = 220'],
  [QUAL, 'const nucleoMax2612 = gemini2612 ? NUCLEO_DO_GEMINI_2612 : 410', 'const nucleoMax2612 = NUCLEO_DO_GEMINI_2612'], [QUAL, 'const nucleoMax2612 = gemini2612 ? NUCLEO_DO_GEMINI_2612 : 410', 'const nucleoMax2612 = 410'],
  [QUAL, 'let core = gemini2612 ? ', 'let core = false ? '], [QUAL, 'if (gemini2612) action = acaoLimpaDoGemini2612(action, origemCurta)', ''],
  [CENA, '&& !planoQueACenaJaTem(gratis ? semEixoDoFilmeGratis(prompt) : prompt, style)', ''], [CENA, 'hoje.includes(`${eixo}. `) && ', ''],
  [CENA, "!hoje.includes('Place: ') && !/Setting as the customer asked:/.test(prompt) ? plano", "false ? plano"], [CENA, " && !/Setting as the customer asked:/.test(prompt) ? plano", " ? plano"],
  [BLOCO, 'planoDoGeminiLigado2612() ? TETO_DO_PLANO_2612 : 512', '512'], [LONGO, "planoDoGeminiLigado2612() ? /\\bIdentity:\\s/.exec(t) : null", 'null'],
  [BLOCO, 'const emCena2612 = planoDoGeminiLigado2612() ?', 'const emCena2612 = false ?'], [NUM, 'semRetrato2612(soQuemAparece2612(plano))', 'semRetrato2612(plano)'], [NUM, 'semRetrato2612(soQuemAparece2612(plano))', 'soQuemAparece2612(plano)'], [NUM, '`${semRetrato2612(fala)} ${cena}`', '`${fala} ${cena}`'], [NUM, 'SOZINHA.test(cena) ? citados(cena) : []', '[]'], [NUM, '(?<!\\b(?:not|never|no longer) )', ''], [NUM, 'naCena.length > 0 ? naCena : ', 'SOZINHA.test(cena) ? naCena : '], [NUM, ' && !PAPEL.test(t)', ''], [NUM, ' && !(t === completo && /\\s/.test(t))', ''],
  [DESP, '...(paraLer ? { paraLer } : {}),', ''], [JUIZ, 'castConflict(textoDoJuiz + inteiro2612,', 'castConflict(textoDoJuiz,'],
]
let caiu = 0
for (const m of MUTANTES) { let passou = true; try { prova(mundo(m)); provaElenco(mundo(m)); await provaJuiz(mundo(m)) } catch (e) { if (/alvo único/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova passou: ' + m[1].slice(0, 80)); caiu++ }
console.log(`ok: plano do Gemini (8 partes inteiras, ${caiu}/${MUTANTES.length} contraprovas reprovadas)`)
