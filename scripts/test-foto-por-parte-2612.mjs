// KINEO-FOTO-POR-PARTE-2612 — guardião offline: a cena que juntou duas partes tem uma foto de cada; reprovada ou atrasada, a parte vai pelo texto; sem a chave, nada muda.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/fotosPorParte2612.ts', BLOCO = 'lib/cinematic/omniMultiBloco0612.ts', FOTOS = 'lib/cinematic/fotosDasCenas2512.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const mundo = (troca = null) => {
  const L = createOfflineLoader({ globals: { setTimeout, clearTimeout }, source: (rel, t) => {
    const s = t.replace(/\r\n/g, '\n')
    if (!troca || rel !== troca[0]) return s
    assert.equal(s.split(troca[1]).length, 2, 'alvo único: ' + troca[1])
    return s.replace(troca[1], () => troca[2])
  } })
  return { F: L(MOD), B: L(BLOCO), C: L(FOTOS) }
}
const u = n => `https://example.invalid/${n}.jpg`
const P = ['Snow falls on a black pier.', 'Ida folds a map under a brass lamp.', 'A red boat leaves the dock.', 'Ida opens a green door.']
const FALA = ['The snow came early that year to the pier.', 'She folded the map and waited for him.', 'A boat left before the morning bell rang.', 'She opened the door and nobody was there.']
const partes = () => [[0, 1], [2, 3]].map(g => g.map(k => ({ prompt: P[k], pleno: 'PLENO ' + P[k], voiceover: FALA[k] })))
const montar = (g, comPartes) => g.B.montarBlocosOmni0612({ modo: 'public', casaExata: false, segundosAlvo: 30, aspecto: '9:16', manualShots: true, estiloVisual: 'photorealistic', narracaoCompleta: FALA.join(' '),
  cenas: [0, 1].map(i => ({ prompt: P[2 * i], voiceover: FALA[2 * i] + ' ' + FALA[2 * i + 1], seconds: 15, stillUrl: u('cena' + i), partes: comPartes[i] })), referencias: [{ url: u('folha'), tipo: 'humano', descricao: 'Ida' }] })
const noMotor = (g, plano) => plano.blocos.map(b => g.C.comFotosDasCenas2512(b.input, b.planosCurtos, [0, 1].map(i => ({ stillUrl: u('cena' + i) }))))

async function prova(g) {
  const pedidos = []
  const r = await g.F.fotosPorParte2612({ partes: partes(), gerar: async (pleno, c, p) => { pedidos.push(pleno); return c === 1 && p === 1 ? null : u(`p${c}${p}`) }, julgar: async (url) => url !== u('p10') })
  assert.deepEqual([...pedidos].sort(), P.map(x => 'PLENO ' + x).sort(), 'uma foto por parte, do texto inteiro')
  assert.deepEqual(r.partes.map(ps => ps.map(p => p.stillUrl)), [[u('p00'), u('p01')], [null, null]], 'reprovada e falha = sem foto')
  assert.deepEqual({ ...r.relato, ms: 0 }, { versao: 'foto_por_parte_2612_v1', pedidas: 4, feitas: 3, aprovadas: 2, falhas: 1, ms: 0 })
  const antes = noMotor(g, montar(g, partes())), agora = noMotor(g, montar(g, r.partes))
  assert.deepEqual([...antes[0].image_urls], [u('folha'), u('cena0')]); assert.ok(/<IMAGE_REF_1> is how shots 1 and 2 look/.test(antes[0].prompt), 'antes: uma foto para as duas')
  assert.deepEqual([...agora[0].image_urls], [u('folha'), u('p00'), u('p01')]); assert.ok(/<IMAGE_REF_1> is how shot 1 looks; <IMAGE_REF_2> is how shot 2 looks/.test(agora[0].prompt), agora[0].prompt)
  assert.deepEqual([...agora[1].image_urls], [u('folha')], 'sem foto da parte, a misturada não volta'); assert.ok(!/SCENE PHOTOS/.test(agora[1].prompt))
  // cena de uma parte só: a foto da cena, como antes; e nada é pedido
  let n = 0; const so = await g.F.fotosPorParte2612({ partes: [null, [partes()[0][0]]], gerar: async () => { n++; return u('x') }, julgar: async () => true })
  assert.deepEqual([so.partes[0], so.partes[1], so.relato, n], [null, null, null, 0])
  // prazo: o que não chegou fica sem foto e a rota não espera
  const t0 = Date.now(); const lento = await g.F.fotosPorParte2612({ partes: partes(), prazoMs: 60, gerar: async (_, c) => { if (c) await new Promise(ok => setTimeout(ok, 400)); return u('r' + c) }, julgar: async () => true })
  assert.ok(Date.now() - t0 < 350, 'não espera'); assert.deepEqual(lento.partes.map(ps => ps.map(p => p.stillUrl)), [[u('r0'), u('r0')], [null, null]])
  await new Promise(ok => setTimeout(ok, 450)); assert.equal(lento.partes[1][0].stillUrl, null, 'resposta atrasada não entra depois do envio')
  // teto e erro
  let m = 0; const teto = await g.F.fotosPorParte2612({ partes: partes(), maximo: 3, gerar: async () => { m++; throw new Error('fora') }, julgar: async () => true }); assert.deepEqual([m, teto.relato.falhas, teto.partes.flat().every(p => p.stillUrl === null)], [3, 3, true])
  const http = await g.F.fotosPorParte2612({ partes: partes(), gerar: async () => 'http://x', julgar: async () => true }); assert.ok(http.partes.flat().every(p => p.stillUrl === null))
}
await prova(mundo())
const g = mundo()
const off = await g.F.fotosPorParte2612({ partes: partes(), modo: 'off', gerar: async () => assert.fail('gerou'), julgar: async () => true }); assert.equal(off.relato, null)
assert.deepEqual(noMotor(g, montar(g, off.partes)).map(x => x.prompt), noMotor(g, montar(g, partes())).map(x => x.prompt), 'desligado = como antes')
// a rota: só com a chave das fotos, e o que vai ao bloco são as partes com foto
const rota = fs.readFileSync(ROTA, 'utf8').replace(/\r\n/g, '\n'), i = rota.indexOf('let partesComFoto2612'), trecho = rota.slice(i, rota.indexOf('const papelMultiBloco0612', i))
assert.ok(trecho.includes('fotosDasCenasLigadas2512(!!contaDaCasaNoEnsaio2412 || contaDaCasaExata2511(user.email), (body as { fotos_2512?: unknown }).fotos_2512)') && trecho.includes("=== 'PASS'") && trecho.includes('maxRegeracoesCena: 0') && trecho.indexOf('fotosDasCenasLigadas2512(') < trecho.indexOf('gerarStillComFolha('))
assert.equal(rota.split("(typeof partesComFoto2612 !== 'undefined' ? partesComFoto2612?.[i] : null) ?? partesDaCena2412(i)!").length, 2)
const MUTANTES = [
  [MOD, 'for (const x of fila) x.p.stillUrl = null\n', ''], [MOD, 'if (aberto) { x.p.stillUrl', 'if (true) { x.p.stillUrl'], [MOD, '!== true) continue', '=== undefined) continue'], [MOD, 'p && p.length >= 2', 'p && p.length >= 1'],
  [MOD, "e.gerar(x.p.pleno!,", 'e.gerar(x.p.prompt,'], [MOD, String.raw`!url || !/^https:\/\/\S+$/.test(url)`, '!url'], [MOD, 'fila.slice(0, e.maximo ?? MAX_FOTOS_POR_FILME_2612)', 'fila.slice()'],
  [BLOCO, "...(parte.stillUrl !== undefined ? { foto: parte.stillUrl } : {})", ''], [BLOCO, "...('foto' in g && g.foto !== undefined ? { foto: g.foto as string | null } : {})", ''], [FOTOS, 'p.foto !== undefined ? p.foto : ', 'p.foto ? p.foto : '],
]
let caiu = 0
for (const m of MUTANTES) { let passou = true; try { await prova(mundo(m)) } catch (e) { if (/alvo único/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova passou: ' + m[1].slice(0, 70)); caiu++ }
console.log(`ok: foto por parte (${caiu}/${MUTANTES.length} contraprovas reprovadas)`)
