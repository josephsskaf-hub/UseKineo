// KINEO-BLOCOS-EM-TODA-CENA-2512 — no filme de personagem de blocos, cada plano do Gemini diz que o mundo, os objetos e as mãos são de blocos. Offline, história inventada.
// Executa o corte do plano, o texto de 15 s e o envio dos blocos longos reais, com o motor simulado; cada contraprova troca uma linha e tem de reprovar.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/estiloBlocos2412.ts', ENVIO = 'lib/cinematic/omniMultiBlocoDespacho0612.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const aplica = (troca, r, texto) => {
  if (!troca || r !== troca[0]) return texto
  const t = texto.replace(/\r\n/g, '\n')
  assert.ok(t.split(troca[1]).length >= 2, 'contraprova sem alvo: ' + troca[1].slice(0, 70))
  return t.split(troca[1]).join(troca[2])
}
const CENAS = [
  ['A blocky avatar named Tobi runs across a harbor toward a red crane', 'Tobi reached the harbor before the horn sounded.'],
  ['Close-up of a radio on a wooden table, its needle trembling', 'The old radio began to hum on its own.'],
  ['A hand turns a brass key inside a small chest', 'One key was still warm.'],
]
async function prova(troca) {
  const load = createOfflineLoader({ source: (r, t) => aplica(troca, r, t) })
  const M = load(MOD), estilo = load('lib/cinematic/sceneStyle.ts'), K = load('lib/cinematic/cenaKling4.ts'), G = load('lib/cinematic/geminiNaEsteira2511.ts'), D = load(ENVIO)
  const blocos = estilo.deriveStyleAnchor('A blocky avatar named Tobi finds a key in the harbor'), comum = estilo.deriveStyleAnchor('A 3D animated film about a fox and a lamp')
  assert.match(blocos.lookPhrase, /block-built world and props/)
  assert.equal(comum.look, 'animated3d')
  const plano = (c, s) => K.promptDaCenaKling4(`Film visual medium: ${s.lookPhrase}. ${c[0]}. 9:16 vertical framing, no readable text anywhere in the frame`, s, 0, true)
  const curto = (s) => {
    const prompts = CENAS.map((c) => plano(c, s))
    for (const p of prompts) assert.ok(p.startsWith('3D animated film. '), p.slice(0, 40)) // o começo que as outras travas leem não muda
    return G.geminiDoGratis0212('on', 'kling/v4/text-to-video', { duration: 15, resolution: '720p', aspect_ratio: '9:16', multi_prompt: prompts.map((prompt) => ({ prompt, duration: 5 })) })
  }
  const g = curto(blocos)
  assert.ok(g, 'o texto do Gemini saiu')
  const linhas = M.blocosEmTodaCena2512(g.entrada.prompt, blocos.lookPhrase).split('\n')
  assert.equal(linhas.length, 4)
  assert.equal(linhas[0], g.entrada.prompt.split('\n')[0]) // cabeçalho igual
  for (const [i, l] of linhas.slice(1).entries()) {
    assert.match(l, /hard cut\): 3D animated film\. Blocky 3D game look in this shot too: block-built set and props/)
    assert.match(l, /any person or hand is a block figure/)
    assert.ok(l.includes(CENAS[i][0].slice(0, 30)), 'a ação ficou inteira')
  }
  assert.equal(M.semBlocosEmTodaCena2512(linhas.join('\n')), g.entrada.prompt) // tirar a marca devolve o texto de antes
  assert.equal(M.blocosEmTodaCena2512(linhas.join('\n'), blocos.lookPhrase), linhas.join('\n')) // não repete
  const c = curto(comum); assert.equal(M.blocosEmTodaCena2512(c.entrada.prompt, comum.lookPhrase), c.entrada.prompt) // outro desenho: byte a byte
  assert.match(M.blocosEmTodaCena2512('0-4 s (shot 1, hard cut): A lamp glows.', M.LOOK_BLOCOS_ESCURO_2412), /hard cut\): Blocky 3D game look.* A lamp glows\.$/) // plano sem o meio escrito
  assert.equal(M.blocosEmTodaCena2512('A lamp glows.', blocos.lookPhrase), 'A lamp glows.')
  // filme longo: o envio real, com e sem recusa da referência
  const longo = async (s, recusa) => {
    const env = []
    const cenas = [...CENAS, ...CENAS].map((x) => ({ prompt: plano(x, s), voiceover: x[1] }))
    const r = await D.despacharOmniMultiBloco0612({ modo: 'public', casaExata: false, ehStandard: true, estrelaAtiva: false, segundosAlvo: 35, aspecto: '9:16', cenas, narracaoCompleta: cenas.map((x) => x.voiceover).join(' '),
      referencias: recusa ? [{ url: 'https://v3b.fal.media/files/b/tobi.jpg', descricao: 'Tobi', tipo: 'person' }] : [], estiloVisual: s.lookPhrase + s.suffix,
      submit: async (entrada, model) => { env.push(JSON.parse(JSON.stringify(entrada))); if (recusa && Array.isArray(entrada.image_urls)) throw Object.assign(new Error('gemini_recusado_422'), { http: 422, status: 422 }); return { requestId: 'r' + env.length, model, submittedAt: '2026-12-25T00:00:00Z' } } })
    assert.ok(r?.ok, JSON.stringify(r)?.slice(0, 200))
    return env.filter((e) => !(recusa && e.image_urls))
  }
  for (const recusa of [false, true]) {
    const env = await longo(blocos, recusa)
    assert.ok(env.length >= 2)
    for (const e of env) for (const l of e.prompt.split('\n').filter((x) => /\(shot \d+/.test(x) && /^\d+-/.test(x))) assert.ok(l.includes(M.MARCA_DO_PLANO_2512), 'plano sem a marca: ' + l.slice(0, 90))
    for (const e of await longo(comum, recusa)) assert.ok(!e.prompt.includes(M.MARCA_DO_PLANO_2512))
  }
  // a rota: os três envios do filme curto levam a marca depois da conferência do plano e antes do envio
  const rota = aplica(troca, ROTA, fs.readFileSync(new URL('../' + ROTA, import.meta.url), 'utf8').replace(/\r\n/g, '\n'))
  for (const alvo of ['g16x9.entrada', 'simples0212.entrada', 'entrada2511']) {
    const i = rota.indexOf(`auditRequest(${alvo}.prompt)`), m = rota.indexOf(`blocosEmTodaCena2512(${alvo}.prompt, styleAnchor.lookPhrase)`), s = rota.indexOf(`submitGeminiTrialVideo(${alvo}`)
    assert.ok(i > 0 && m > i && s > m, 'ordem na rota: ' + alvo)
  }
}
await prova()
const contra = [
  [MOD, "ModoBlocosEmTodaCena2512 = 'public'", "ModoBlocosEmTodaCena2512 = 'off'"],
  [MOD, 'block-built world and props', 'block-built world'],
  [MOD, "|| !/blocky 3D game animation look/i.test(String(estilo ?? ''))", ''],
  [MOD, ' || texto.includes(MARCA_DO_PLANO_2512)', ''],
  [MOD, 'any person or hand is', 'any person is'],
  [ENVIO, 'entradaEm1080_2412(comBlocos2512(naHora2712(naCamera2612(bloco.input as unknown as Record<string, unknown>, bloco), bloco))', 'entradaEm1080_2412((naHora2712(naCamera2612(bloco.input as unknown as Record<string, unknown>, bloco), bloco))'],
  [ENVIO, 'alt.input = comBlocos2512(naHora2712(original1112 ?', 'alt.input = ((x: Record<string, unknown>) => x)(naHora2712(original1112 ?'],
  [ROTA, 'simples0212.entrada.prompt = blocosEmTodaCena2512(simples0212.entrada.prompt, styleAnchor.lookPhrase)', 'void 0'],
  [ROTA, 'blocosEmTodaCena2512(entrada2511.prompt, styleAnchor.lookPhrase)', 'entrada2511.prompt'],
]
for (const c of contra) { let passou = true; try { await prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[2].slice(0, 80)) }
console.log(`ok: blocos em toda cena (${contra.length}/${contra.length} contraprovas reprovadas)`)
