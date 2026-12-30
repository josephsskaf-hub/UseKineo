#!/usr/bin/env node
// KINEO-FOTOS-DAS-CENAS-2512 — a foto aprovada de cada cena vai ao gerador de vídeo junto da folha do personagem. Executa o envio real dos blocos, com o motor simulado; histórias inventadas, sem rede, sem custo.
//   P · o pedido: as fotos do bloco, na ordem, depois das referências que já iam; a frase diz de que plano é cada uma; os planos não mudam. Sem referência, sem foto, sem https ou sem espaço: letra por letra.
//   E · o envio: só com a chave; recusada a referência, o bloco volta ao pedido de antes; o preço e a duração não mudam.
//   R · a rota: só a conta da casa e só quando pede.   M · contraprovas. Rodar: node scripts/test-fotos-das-cenas-2512.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const MOD = 'lib/cinematic/fotosDasCenas2512.ts', ENVIO = 'lib/cinematic/omniMultiBlocoDespacho0612.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), puro = (x) => JSON.parse(JSON.stringify(x))
const FOLHA = 'https://v3b.fal.media/files/b/folha.jpg', foto = (n) => `https://v3b.fal.media/files/b/cena-${n}.jpg`
const CENAS = [
  ['An old clockmaker named Tomas opens a pocket watch under a lamp', 'Tomas opened the watch before the shop did.'], ['Tomas turns a tiny screw with a thin tool', 'One screw was missing.'],
  ['Tomas looks for it on the wooden floor', 'He searched the floor on his knees.'], ['Tomas finds the screw inside his own pocket', 'It had been in his pocket all day.'],
  ['Tomas closes the watch and listens', 'The watch began to tick.'], ['Tomas hands the watch to a woman at the door', 'She paid him with a story.'],
]
async function suite(f = {}) {
  const load = createOfflineLoader({ source: (rel, t) => f[rel] ?? t.replace(/\r\n/g, '\n') }), F = load(MOD), D = load(ENVIO)
  // P
  const PEDIDO = '10-second film, 3 shots. REFERENCES: Tomas.\n0-4 s (shot 1, hard cut): A.\n4-7 s (shot 2, hard cut): B.\n7-10 s (shot 3, hard cut): C.', base = { prompt: PEDIDO, image_urls: [FOLHA], duration: 10, resolution: '720p', aspect_ratio: '9:16' }
  const planos = [{ cenaIndice: 0 }, { cenaIndice: 1 }, { cenaIndice: 2 }], cenas = [1, 2, 3].map((n) => ({ stillUrl: foto(n) })), r = puro(F.comFotosDasCenas2512(base, planos, cenas))
  assert.deepEqual(r.image_urls, [FOLHA, foto(1), foto(2), foto(3)]); assert.deepEqual([r.duration, r.resolution, r.aspect_ratio], [10, '720p', '9:16']); assert.deepEqual(r.prompt.split('\n').slice(1), PEDIDO.split('\n').slice(1))
  assert.ok(r.prompt.startsWith('10-second film, 3 shots. REFERENCES: Tomas. SCENE PHOTOS: <IMAGE_REF_1> is how shot 1 looks; <IMAGE_REF_2> is how shot 2 looks; <IMAGE_REF_3> is how shot 3 looks. In each of those shots')); assert.match(r.prompt.split('\n')[0], /never a picture shown on screen\.$/)
  assert.equal(F.semFotosDasCenas2512(r.prompt), PEDIDO); assert.equal(F.semFotosDasCenas2512(PEDIDO), PEDIDO); assert.equal(F.comFotosDasCenas2512(r, planos, cenas), r, 'uma vez só')
  { const dela = PEDIDO.replace('C.', 'C. SCENE PHOTOS: <IMAGE_REF_9> Each photo is a moment to bring to life, never a picture shown on screen.'); assert.equal(F.semFotosDasCenas2512(dela), dela, 'fora do cabeçalho não é nossa') }
  { const x = puro(F.comFotosDasCenas2512(base, [{ cenaIndice: 0 }, { cenaIndice: 1 }, { cenaIndice: 0 }], cenas)); assert.deepEqual(x.image_urls, [FOLHA, foto(1), foto(2)]); assert.match(x.prompt, /<IMAGE_REF_1> is how shots 1 and 3 look; <IMAGE_REF_2> is how shot 2 looks\. In/) }
  { const x = puro(F.comFotosDasCenas2512(base, planos, [{ stillUrl: null }, { stillUrl: 'http://v3b.fal.media/a.jpg' }, { stillUrl: ` ${foto(3)} ` }])); assert.deepEqual(x.image_urls, [FOLHA, foto(3)]); assert.match(x.prompt, /<IMAGE_REF_1> is how shot 3 looks\. In/) }
  for (const [i, p, c] of [[base, planos, [null, undefined, {}]], [base, planos, []], [base, planos, [{ stillUrl: FOLHA }]], [{ ...base, image_urls: [] }, planos, cenas], [{ prompt: PEDIDO, image_url: foto(1) }, planos, cenas], [{ ...base, prompt: 'one line' }, planos, cenas], [{ ...base, prompt: 'x'.repeat(19_800) + '\ny' }, planos, cenas], [{ ...base, prompt: 7 }, planos, cenas]]) assert.equal(F.comFotosDasCenas2512(i, p, c), i, 'nada muda')
  { const muitas = Array.from({ length: 12 }, (_, n) => ({ stillUrl: foto(n) })), x = puro(F.comFotosDasCenas2512({ ...base, image_urls: [FOLHA, FOLHA + '?2'] }, muitas.map((_, n) => ({ cenaIndice: n })), muitas)); assert.equal(x.image_urls.length, 10); assert.match(x.prompt, /<IMAGE_REF_2> is how shot 1 looks/); assert.ok(!/<IMAGE_REF_10>/.test(x.prompt)) }
  assert.deepEqual([F.fotosDasCenasLigadas2512(true, true, 'casa'), F.fotosDasCenasLigadas2512(true, undefined, 'casa'), F.fotosDasCenasLigadas2512(true, 'true', 'casa'), F.fotosDasCenasLigadas2512(false, true, 'casa'), F.fotosDasCenasLigadas2512(false, undefined, 'public'), F.fotosDasCenasLigadas2512(true, true, 'off')], [true, false, false, false, true, false])
  // E
  const envia = async (extra = {}, recusa = false) => {
    const env = [], cenasF = CENAS.map((x, n) => ({ prompt: `Realistic film still. ${x[0]}. 9:16 vertical framing`, voiceover: x[1], stillUrl: foto(n) }))
    const res = await D.despacharOmniMultiBloco0612({ modo: 'public', casaExata: false, ehStandard: true, estrelaAtiva: false, segundosAlvo: 35, aspecto: '9:16', cenas: cenasF, narracaoCompleta: cenasF.map((x) => x.voiceover).join(' '), referencias: [{ url: FOLHA, descricao: 'Tomas, an old man with a grey beard', tipo: 'person' }], estiloVisual: 'realistic film', ...extra,
      submit: async (entrada, model) => { env.push([puro(entrada), model]); if (recusa && Array.isArray(entrada.image_urls)) throw Object.assign(new Error('gemini_recusado_422'), { http: 422, status: 422 }); return { requestId: 'r' + env.length, model, submittedAt: '2026-12-25T00:00:00Z' } } })
    assert.ok(res?.ok, JSON.stringify(res)?.slice(0, 200)); return { env, res }
  }
  const antes = await envia(), com = await envia({ fotosDasCenas: true }); assert.ok(antes.env.length >= 2); assert.equal(com.env.length, antes.env.length); assert.equal(com.res.custoEstUsd, antes.res.custoEstUsd)
  const vistas = new Set()
  com.env.forEach(([e, m], n) => { const [a, ma] = antes.env[n], texto = e.prompt.split('\n')[0]; assert.equal(m, ma); assert.equal(a.image_urls.length, 1); assert.ok(!a.prompt.includes('SCENE PHOTOS')); assert.equal(e.image_urls[0], FOLHA); assert.ok(e.image_urls.length >= 2); assert.equal(F.semFotosDasCenas2512(e.prompt), a.prompt); assert.deepEqual([e.duration, e.resolution], [a.duration, a.resolution])
    e.image_urls.slice(1).forEach((u, k) => { vistas.add(u); const cena = Number(/cena-(\d+)/.exec(u)[1]), plano = Number(new RegExp(`<IMAGE_REF_${k + 1}> is how shots? (\\d+)`).exec(texto)[1]), linha = e.prompt.split('\n').find((l) => l.includes(`(shot ${plano},`)); assert.ok(linha.includes(CENAS[cena][0].slice(0, 25)), `a foto ${cena} é do plano ${plano}: ` + linha.slice(0, 120)) }) })
  assert.equal(vistas.size, CENAS.length, 'as seis fotos chegaram ao motor')
  const recusado = await envia({ fotosDasCenas: true }, true), semRef = recusado.env.filter(([e]) => !e.image_urls); assert.ok(semRef.length >= 2); for (const [e] of semRef) assert.ok(!e.prompt.includes('SCENE PHOTOS') && !e.prompt.includes('IMAGE_REF'))
  { // recusadas as fotos das cenas, o bloco volta com o rosto; recusado também o rosto, volta sem ele; saldo, chave e limite não ganham tentativa
    const passo = async (recusar) => { const env = []; const cenasF = CENAS.map((x, n) => ({ prompt: `Realistic film still. ${x[0]}. 9:16 vertical framing`, voiceover: x[1], stillUrl: foto(n) })); let posts = 0
      const res = await D.despacharOmniMultiBloco0612({ modo: 'public', casaExata: false, ehStandard: true, estrelaAtiva: false, segundosAlvo: 35, aspecto: '9:16', cenas: cenasF, narracaoCompleta: cenasF.map((x) => x.voiceover).join(' '), referencias: [{ url: FOLHA, descricao: 'Tomas, an old man with a grey beard', tipo: 'person' }], estiloVisual: 'realistic film', fotosDasCenas: true, onPost: () => { posts++ },
        submit: async (e, m) => { env.push([puro(e), m]); const http = recusar(e.image_urls?.length ?? 0); if (http) throw Object.assign(new Error('recusado'), { http }); return { requestId: 'r' + env.length, model: m, submittedAt: '2026-12-26T00:00:00Z' } } }); return { env, res, posts } }
    const N = antes.env.length, so = await passo((n) => (n > 1 ? 422 : 0)); assert.ok(so.res.ok); assert.equal(so.env.length, 2 * N); assert.equal(so.posts, 2 * N); assert.equal(so.res.fallbacksSemRef, 0)
    assert.deepEqual(so.env.filter(([e]) => e.image_urls.length === 1).sort(), antes.env.slice().sort(), 'o pedido de hoje, letra por letra, com o rosto'); assert.equal(so.res.custoEstUsd, antes.res.custoEstUsd)
    const nada = await passo((n) => (n ? 422 : 0)); assert.ok(nada.res.ok); assert.equal(nada.env.length, 3 * N); assert.equal(nada.res.fallbacksSemRef, N)
    for (const http of [401, 403, 429]) { const x = await passo((n) => (n > 1 ? http : 0)); assert.ok(x.env.every(([e]) => (e.image_urls?.length ?? 0) !== 1), http + ' segue como antes') }
    const caiu = await passo((n) => (n > 1 ? 503 : 0)); assert.equal(caiu.res.ok, false); assert.equal(caiu.env.length, N, 'queda do fornecedor nunca é repetida')
  }
  const livre = await envia({ fotosDasCenas: true, referencias: [] }), livreAntes = await envia({ referencias: [] }); assert.deepEqual(livre.env, livreAntes.env, 'bloco que parte da foto de abertura não muda')
  // R
  const r2 = f[ROTA] ?? lf(ROTA), e2 = f[ENVIO] ?? lf(ENVIO)
  assert.equal(r2.split("!desenhoInfantil.ativo && fotosDasCenasLigadas2512(!!contaDaCasaNoEnsaio2412 || contaDaCasaExata2511(user.email), (body as { fotos_2512?: unknown }).fotos_2512)\n").length, 2); assert.equal(r2.split('despacharOmniMultiBloco0612({').length, r2.split('...(typeof fotosDasCenas2612 !== \'undefined\' && fotosDasCenas2612 && { fotosDasCenas: true }),').length, 'todo envio em blocos leva as fotos'); assert.equal(e2.split('semBlocosEmTodaCena2512(semFotosDasCenas2512(r.inputUsado.prompt))').length, 2)
}
await suite()
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  muda(MOD, 'if (!ja.length || typeof', 'if (typeof'), muda(MOD, 'if (i < 0) return input', ''), muda(MOD, '/^https:', '/^https?:'), muda(MOD, ' && !ja.includes(url)', ''), muda(MOD, 'IMAGENS_MAX - ja.length', 'IMAGENS_MAX'), muda(MOD, 'if (!fotos.length) return input', ''), muda(MOD, '<IMAGE_REF_${ja.length + k}>', '<IMAGE_REF_${k}>'),
  muda(MOD, 'prompt.length + frase.length > PEDIDO_MAX ? input : ', ''), muda(MOD, 'image_urls: [...ja, ...fotos', 'image_urls: [...fotos'), muda(MOD, ', k + 1])', ', k])'), muda(MOD, '|| (linha >= 0 && z > linha) ', ''), muda(MOD, 'casa && pedido === true', 'casa'), muda(MOD, 'cenas[p.cenaIndice]', 'cenas[k]'),
  muda(ENVIO, '(args.fotosDasCenas === true || aberturas.has(bloco)) && (http4xx === 400 || http4xx === 422)', 'false'), muda(ENVIO, '(http4xx === 400 || http4xx === 422)', 'http4xx !== null'), muda(ENVIO, '              http4xx = erroHttp4xx(err1)\n', '              http4xx = null\n'), muda(ROTA, '&& !desenhoInfantil.ativo && fotosDasCenasLigadas2512', '&& fotosDasCenasLigadas2512'),
  muda(ENVIO, 'args.fotosDasCenas === true ? ', 'args.casaExata !== undefined ? '), muda(ENVIO, 'comFotosDasCenas2512(input, bloco.planosCurtos, cenasDoPlano1112) : input', 'input : input'),
]
const vivos = []
for (let i = 0; i < MUTANTES.length; i++) { let caiu = false; try { await suite(MUTANTES[i]) } catch { caiu = true } if (!caiu) vivos.push(i) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: fotos das cenas (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
