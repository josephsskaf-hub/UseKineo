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
const curtoDe = g => (a, i) => g.K.promptDaCenaKling4(pleno(a, g.st), g.st, i)
const blocos = (g, fazer, inteiro = () => null) => g.B.montarBlocosOmni0612({
  modo: 'public', casaExata: false, segundosAlvo: 30, aspecto: '9:16', manualShots: true, estiloVisual: g.st.lookPhrase + g.st.suffix,
  cenas: [0, 1, 2, 3].map(i => ({ prompt: fazer(PARTES[2 * i][0], i), inteiro: inteiro(PARTES[2 * i][0], i), voiceover: `${PARTES[2 * i][1]} ${PARTES[2 * i + 1][1]}`, seconds: 7.5, stillUrl: null, partes: [0, 1].map(k => ({ prompt: fazer(PARTES[2 * i + k][0], i), inteiro: inteiro(PARTES[2 * i + k][0], i), voiceover: PARTES[2 * i + k][1] })) })),
  narracaoCompleta: PARTES.map(p => p[1]).join(' '), referencias: [{ url: 'https://example.invalid/ida.jpg', tipo: 'humano', descricao: 'Ida, tall young woman' }],
}).blocos.map(b => g.N.comTextoDaCamera2612(b.input.prompt, b.trocas2612))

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
  const t = blocos(g, curtoDe(g), (a, i) => plano(g, a, i)), junto = t.join('\n')
  for (const [a] of PARTES) assert.ok(tem(junto, a), 'no bloco: ' + a)
  assert.ok(!/\. ;|; as the request[^.]*\. [^\n]*Identity:/.test(junto), 'a ficha não se parte')
  for (const l of junto.split('\n').filter((x) => x.includes('Identity: Ida') && x.includes('no readable text'))) assert.ok(l.indexOf('Identity: Ida') < l.indexOf('no readable text'), 'a ficha fica onde nasceu, logo depois da ação: ' + l) // KINEO-FICHA-INTEIRA-2912: ela já não se parte ao mudar de lugar; o que a chave guarda é o lugar
  assert.equal((junto.match(/Identity: Ida, exactly as the author wrote; origin: an American person, with the natural features of American people; as the request describes/g) ?? []).length, 8)
  assert.ok(t.every(x => x.length < 9_000))
  // câmera: a que a cena pede não ganha outra por cima; e nenhuma entra que hoje não entrasse
  assert.ok(!/establishing shot|subject small/i.test(plano(g, PARTES[6][0], 0)))
  for (const [i, [a]] of PARTES.entries()) { const hoje = g.K.promptDaCenaKling4(pleno(a, g.st), g.st, i), eixo = g.K.eixoCurtoKling4(i); assert.ok(!plano(g, a, i).includes(eixo) || hoje.includes(eixo)) }
  const curta = 'Film visual medium: photorealistic, ultra-detailed. photorealistic, ultra-detailed. A lamp swings in the wind.'
  assert.ok(g.K.promptDaCenaKling4(curta, g.st, 0).includes(g.K.eixoCurtoKling4(0)) && g.K.promptDaCenaKling4(curta, g.st, 0, false, { gemini: true }).includes(g.K.eixoCurtoKling4(0)), 'a câmera de hoje continua')
  const perto = 'Film visual medium: photorealistic, ultra-detailed. photorealistic, ultra-detailed. A close-up of a lamp swinging in the wind.'
  assert.ok(!g.K.promptDaCenaKling4(perto, g.st, 0).includes(g.K.eixoCurtoKling4(0)) /* KINEO-ENQUADRAMENTO-CABE-2612: nem no texto de hoje */ && !g.K.promptDaCenaKling4(perto, g.st, 0, false, { gemini: true }).includes(g.K.eixoCurtoKling4(0)), 'o close que a cena pede não vira plano aberto')
  // lugar: o deduzido do filme só onde já entrava; o que o cliente pediu, sempre
  assert.ok(!plano(g, PARTES[4][0], 2, ' Setting of this film: a wet platform.').includes('Place: '))
  assert.ok(plano(g, PARTES[4][0], 2, ' Setting as the customer asked: a quiet station.').includes('Place: a quiet station. '))
}
// quem entra em cena é provado na grade: scripts/test-plano-do-gemini-elenco-2612.mjs
// o envio: o juiz e a conferência recebem o pedido de sempre, letra por letra; só a câmera recebe a ação inteira; a linha que o juiz mudou fica com a mudança
async function provaEnvio(g) {
  const enche = 'while the wind lifts the snow around the empty benches and the brass lamp swings above the door, '.repeat(6)
  const cenas = (inteiro) => [0, 1, 2, 3].map(i => ({ prompt: g.K.promptDaCenaKling4(pleno(`Ida walks along platform ${i}, ${enche}and lifts a small blue tin box`, g.st), g.st, i), ...(inteiro ? { inteiro: g.K.promptDaCenaKling4(pleno(`Ida walks along platform ${i}, ${enche}and lifts a small blue tin box`, g.st), g.st, i, false, { gemini: true }) } : {}), voiceover: `She walks along the cold platform number ${i} and waits for the slow train that brings one more box`, seconds: 7.5, stillUrl: `https://example.invalid/s${i}.jpg` }))
  const envia = async (inteiro, revisar, falha) => {
    const juiz = [], camera = []
    const r = await g.D.despacharOmniMultiBloco0612({ modo: 'public', casaExata: false, ehStandard: true, estrelaAtiva: false, segundosAlvo: 30, aspecto: '9:16', cenas: cenas(inteiro), narracaoCompleta: cenas(false).map(c => c.voiceover).join(' '), estiloVisual: 'photorealistic, ultra-detailed', manualShots: true,
      ...(falha ? { referencias: [{ url: 'https://example.invalid/ida.jpg', tipo: 'humano', descricao: 'Ida, tall young woman' }] } : {}),
      revisarBlocos1112: async e => { juiz.push(JSON.stringify(e)); return { prompts: e.blocos.map((b, i) => revisar ? revisar(b.prompt, i) : b.prompt), narracoes: e.blocos.map(b => b.narracaoDoBloco), protagonista: null } },
      submit: async (input, model) => { if (falha && Array.isArray(input.image_urls)) { const err = new Error('422'); err.http = 422; throw err } camera.push(String(input.prompt)); return { requestId: 'r' + camera.length, model } } })
    return { juiz, camera, r }
  }
  const hoje = await envia(false), agora = await envia(true)
  assert.deepEqual(agora.juiz, hoje.juiz, 'o juiz recebe o pedido de sempre')
  assert.ok(hoje.r.ok && agora.r.ok && agora.camera.length === hoje.camera.length)
  assert.ok(!hoje.camera.join(' ').includes('lifts a small blue tin box'), 'a contraprova do defeito: hoje a ação não chega')
  for (const i of [0, 1, 2, 3]) assert.ok(agora.camera.join('\n').includes(`platform ${i}, ${enche}and lifts a small blue tin box`), 'a câmera recebe a ação inteira: ' + agora.camera.join('\n'))
  assert.deepEqual(agora.camera.map(p => p.split('\n')[0]), hoje.camera.map(p => p.split('\n')[0]), 'o cabeçalho é o de sempre')
  assert.deepEqual([...agora.r.prompts], agora.camera, 'o recibo guarda o que a câmera recebeu')
  assert.deepEqual(JSON.parse(JSON.stringify([agora.r.shotAudit ?? null, agora.r.narracoes, agora.r.clipSeconds, agora.r.custoEstUsd])), JSON.parse(JSON.stringify([hoje.r.shotAudit ?? null, hoje.r.narracoes, hoje.r.clipSeconds, hoje.r.custoEstUsd])))
  // o juiz mudou o primeiro plano do primeiro bloco: ali vale a mudança dele; os outros crescem
  const mexe = (p, b) => b ? p : p.replace('Mouth closed, no speaking.', 'Lantern light only. Mouth closed, no speaking.')
  const com = await envia(true, mexe), linhas = com.camera[0].split('\n').filter(l => /hard cut\)/.test(l))
  assert.ok(linhas[0].includes('Lantern light only.') && !linhas[0].includes('lifts a small blue tin box'), linhas[0])
  assert.ok(com.camera.join('\n').includes('platform 3, ' + enche))
  // a referência recusada volta ao pedido sem fotos, que ninguém troca por uma linha com fotos
  const rec = await envia(true, null, true)
  assert.ok(rec.camera.length >= 2 && !/reference image|IMAGE_REF/.test(rec.camera.join(' ')) && rec.camera.join('\n').includes('platform 2, ' + enche), rec.camera[0])
}
if (process.argv[2] === 'dedo') { console.log(dedo(mundo())); process.exit(0) }
prova(mundo()); await provaEnvio(mundo())
// o corte de antes existe: com o texto do Kling 4 o bloco perde as ações
const g0 = mundo()
const antes = blocos(g0, (a, i) => g0.K.promptDaCenaKling4(pleno(a, g0.st), g0.st, i)).join('\n')
assert.ok(PARTES.filter(([a]) => tem(antes, a)).length <= 3, 'a contraprova do defeito')
// a rota: o texto de sempre continua sendo o que monta; o maior vai ao lado, nos dois envios, nas partes e no ensaio; desligado, nenhum vai
const rota = lf(fs.readFileSync(ROTA, 'utf8'))
assert.equal(rota.split("prompt: kling4Prompts[i] ?? classicScenePrompts[i], ...(typeof cameraDaCena2612 === 'function' ? cameraDaCena2612(i) : {}),").length - 1, 2)
assert.ok(rota.includes('const maior2612 = textoDaCamera2612(p.prompt, eixo2612, false)') && rota.includes('const comElenco = canonico0112 || semGente0112 ? planoComElencoCanonico(curto,') && rota.includes('return { ...p, ...camera2612, prompt: ') && rota.includes('return { ...foto2812(i), prompt: classicScenePrompts[i], ...(inteiro ? { inteiro } : {}),'))
assert.ok(rota.includes('!planoDoGeminiLigado2612() || semGente0112 || soBichos0112 || !visual) return null') && rota.includes('kling4Prompts[i] === klingDeHoje2612[i] ? textoDaCamera2612('))
assert.ok(rota.includes('const kling4Prompts = classicScenePrompts.map((p, i) => promptDaCenaKling4(p, styleAnchor, i)) //'))
assert.equal(mundo([NUM, "PLANO_DO_GEMINI_2612: ModoPlanoDoGemini2612 = 'public'", "PLANO_DO_GEMINI_2612: ModoPlanoDoGemini2612 = 'off'"]).N.planoDoGeminiLigado2612(), false)

const MUTANTES = [
  [NUM, 'NUCLEO_DO_GEMINI_2612 = 1_300', 'NUCLEO_DO_GEMINI_2612 = 410'], [NUM, 'FICHA_DO_GEMINI_2612 = 600', 'FICHA_DO_GEMINI_2612 = 220'],
  [QUAL, 'const nucleoMax2612 = gemini2612 ? NUCLEO_DO_GEMINI_2612 : 410', 'const nucleoMax2612 = NUCLEO_DO_GEMINI_2612'], [QUAL, 'const nucleoMax2612 = gemini2612 ? NUCLEO_DO_GEMINI_2612 : 410', 'const nucleoMax2612 = 410'],
  [QUAL, 'let core = gemini2612 ? ', 'let core = false ? '], [QUAL, 'if (gemini2612) action = acaoLimpaDoGemini2612(action, origemCurta)', ''],
  /* a condição do plano dito aqui só vale com ENQUADRAMENTO_CABE_2612 desligado: ligado, o texto de hoje já sai sem ele */ [CENA, 'hoje.includes(`${eixo}. `) && ', ''],
  [CENA, "!hoje.includes('Place: ') && !/Setting as the customer asked:/.test(prompt) ? plano", "false ? plano"], [CENA, " && !/Setting as the customer asked:/.test(prompt) ? plano", " ? plano"],
  [BLOCO, 'fichaNoFim: true', 'fichaNoFim: false'], [DESP, 'comBlocos2512(naHora2712(naCamera2612(bloco.input as unknown as Record<string, unknown>, bloco), bloco))', 'comBlocos2512(bloco.input as unknown as Record<string, unknown>)'], [DESP, 'input: naCamera2612(bloco.input, bloco) }', 'input: bloco.input }'], [NUM, 'm[2] === (volta ? t.para : t.de)', 'true'], [NUM, 'TETO_DO_PLANO_2612 = 1_600', 'TETO_DO_PLANO_2612 = 512'],
]
let caiu = 0
for (const m of MUTANTES) { let passou = true; try { prova(mundo(m)); await provaEnvio(mundo(m)) } catch (e) { if (/alvo único/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova passou: ' + m[1].slice(0, 80)); caiu++ }
console.log(`ok: plano do Gemini (8 partes inteiras, ${caiu}/${MUTANTES.length} contraprovas reprovadas)`)
