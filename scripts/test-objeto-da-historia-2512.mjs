#!/usr/bin/env node
// KINEO-OBJETO-DA-HISTORIA-2512 — guardião da ficha do objeto que carrega a história.
//   C · o que o código aceita e recusa da leitura (nome, ser vivo, lugar, não aparece, visual torto, estado que muda, escrita, cor da história, uso só em veículo e máquina).
//   P · onde a ficha entra: no cabeçalho do pedido, só se alguma cena citar o objeto no singular; na foto, só na cena que cita; uma vez só; o resto letra por letra.
//   L · a leitura nunca lança: sem chave, prazo, formato torto = null. O pedido ao modelo leva a narração e as cenas, com 5 s.
//   R · a rota: ligada só para a casa com objeto_2512; os quatro pontos em que entra; o envio em blocos recebe a ficha depois do juiz e a tira antes da conferência.
//   M · contraprovas. Offline, sem rede, sem custo. Rodar: node scripts/test-objeto-da-historia-2512.mjs · em partes: PARTE=0 PARTES=2
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const MOD = 'lib/cinematic/objetoDaHistoria2512.ts', ENVIO = 'lib/cinematic/omniMultiBlocoDespacho0612.ts', ROTA = 'app/api/generate-video-cinematic/route.ts', SONDA = 'app/api/admin/sonda-elenco/route.ts'
const lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const RELOGIO = { historia: 'The clockmaker takes a broken watch. He opens the case and listens. Then ticking returns, and he hands it back.', planos: ['A close-up of a clockmaker holding a broken watch under a lamp.', 'His hands repair tiny gears.', 'The repaired watch rests on the counter while clocks tick on the wall.'] }
const LIDO = { object: 'watch', look: 'an antique gold pocket watch with a white dial and a ring at the top', one: false, use: null }
const AVIAO = { historia: 'In the winter of 1936 the pilot landed her silver biplane on a frozen lake.', planos: ['A silver biplane stands on the ice.', 'Two people lift the engine cover of the plane.', 'The pilot pulls the throttle and the plane climbs.'] }
const LIDO_AVIAO = { object: 'plane', look: 'a small silver biplane with a wooden propeller and two open cockpits', one: false, use: 'the pilot sits in the open cockpit between the wings, and the round engine is at the nose behind the propeller' }
const PEDIDO = '15-second film, 3 shots with hard cuts.\n0-5 s (shot 1, hard cut): He holds a broken watch.\n5-10 s (shot 2, hard cut): Gears turn.\n10-15 s (shot 3, hard cut): The watch rests on the counter.'

async function suite(f = {}) {
  const load = createOfflineLoader({ source: (rel, t) => f[rel] ?? t.replace(/\r\n/g, '\n'), globals: { AbortController, setTimeout, clearTimeout } }), O = load(MOD)
  const c = (b, q = RELOGIO) => O.conferirObjeto2512(b, q), nao = (b, motivo, q) => { const r = c(b, q); assert.equal(r.objeto, null, JSON.stringify(b)); assert.equal(r.recusa, motivo, JSON.stringify(b) + ' ' + r.recusa) }
  // C
  assert.deepEqual({ ...c(LIDO).objeto }, { nome: 'watch', visual: LIDO.look, uso: null, um: false })
  assert.deepEqual({ ...c({ ...LIDO, object: 'The Watch', look: LIDO.look + '.', one: true }).objeto }, { nome: 'watch', visual: LIDO.look, uso: null, um: true })
  assert.equal(c(LIDO_AVIAO, AVIAO).objeto.uso, LIDO_AVIAO.use)
  assert.equal(c({ ...LIDO, use: 'he holds it close to his ear with both hands' }).objeto.uso, null, 'relógio não tem onde sentar')
  assert.equal(c({ ...LIDO_AVIAO, use: 'the pilot sits in seat 2 of the plane' }, AVIAO).objeto.uso, null); assert.equal(c({ ...LIDO_AVIAO, use: 'the sign on the door says the pilot sits there' }, AVIAO).objeto.uso, null)
  for (const b of [null, 7, {}, { object: null }, { object: '  ' }]) nao(b, 'sem_objeto')
  nao({ ...LIDO, object: 'relógio' }, 'nome'); nao({ ...LIDO, object: 'old gold pocket watch' }, 'nome'); nao({ ...LIDO, object: 'watch 2' }, 'nome')
  nao({ ...LIDO, object: 'dog', look: 'a small brown dog with a red collar' }, 'ser_vivo'); nao({ ...LIDO, object: 'old lighthouse tower', look: 'a tall white tower with a red door' }, 'ser_vivo'); nao({ ...LIDO, object: 'hands', look: 'a pair of old hands with gold rings' }, 'ser_vivo')
  { const q = { historia: 'The child will not let go of a stuffed rabbit.', planos: ['A child holds a stuffed rabbit.', 'The rabbit falls from a backpack.'] }; assert.ok(c({ ...LIDO, object: 'stuffed rabbit', look: 'a small grey stuffed rabbit with one button eye and long ears' }, q).objeto); nao({ ...LIDO, object: 'rabbit', look: 'a small grey stuffed rabbit with one button eye' }, 'ser_vivo', q); nao({ ...LIDO, object: 'stuffed rabbit', look: 'a small grey rabbit with one white ear' }, 'ser_vivo', q) }
  nao({ ...LIDO, object: 'key', look: 'a small brass key with a round bow' }, 'nao_aparece'); nao({ object: 'clock', look: 'a round wooden wall clock with black hands', one: false, use: null }, 'nao_aparece')
  for (const look of ['antique gold pocket watch with a dial', 'a gold watch', 'a "gold" pocket watch with a white dial', 'a gold pocket watch, 40 mm wide, with a dial', 'a round golden thing with a white dial', 'a very old and very small gold pocket watch with a white dial, a ring, a chain, a lid, a crown and a glass', '', null]) nao({ ...LIDO, look }, 'visual')
  nao({ ...LIDO, look: 'an antique gold pocket watch with a cracked white dial' }, 'estado'); nao({ ...LIDO, look: 'an antique gold pocket watch with engraved initials on the back' }, 'escrita')
  nao({ ...LIDO_AVIAO, look: 'a small red biplane with a wooden propeller and two cockpits' }, 'cor_da_historia', AVIAO); assert.ok(c({ ...LIDO, look: 'a golden pocket watch with a white dial and a thin chain' }, { ...RELOGIO, historia: 'He repairs a gold watch.' }).objeto, 'gold e golden são a mesma cor')
  assert.ok(c(LIDO, { ...RELOGIO, historia: 'A red scarf hangs near the watch.' }).objeto, 'a cor é do cachecol')
  { const chave = { historia: 'He finds a key. The monkey sleeps.', planos: ['He holds a brass key.', 'The key turns in the lock.', 'The monkey sleeps.'] }, k = c({ object: 'key', look: 'a small brass key with a round bow', one: false, use: null }, chave).objeto; assert.ok(k); assert.equal(O.comObjetoNaFoto2512('The monkey sleeps.', k), 'The monkey sleeps.'); assert.equal(O.comObjeto2512('H.\nThe monkey sleeps.', k), 'H.\nThe monkey sleeps.')
    const m = c({ object: 'key', look: 'a small brass key beside a sleeping monkey', one: false, use: null }, chave).objeto; assert.equal(O.comObjetoNaFoto2512('The monkey sleeps.', m), 'The monkey sleeps.', 'bicho na ficha não vira apelido da chave')
    for (const [look, serve] of [['a small blue key with a round bow', false], ['a small red key with a round bow', true], ['a small brass key with a round bow', true]]) assert.equal(!!c({ object: 'key', look, one: false, use: null }, { historia: 'Ela encontra a chave vermelha no jardim.', planos: ['She finds the key in the garden.'] }).objeto, serve, look)
    assert.ok(c({ object: 'key', look: 'a small blue key with a round bow', one: false, use: null }, { historia: 'Ela usa um lenço vermelho e acha a chave.', planos: ['She finds a blue key.'] }).objeto, 'a cor está na cena') }
  // P
  const w = c(LIDO).objeto, p = O.comObjeto2512(PEDIDO, w), [cab, ...cenas] = p.split('\n')
  assert.ok(cab.startsWith('15-second film, 3 shots with hard cuts. KEY OBJECT: wherever the watch is seen it is the same one, an antique gold pocket watch')); assert.deepEqual(cenas, PEDIDO.split('\n').slice(1)); assert.ok(!/Only one/.test(cab))
  assert.equal(O.comObjeto2512(p, w), p, 'uma vez só'); assert.equal(O.semObjeto2512(p), PEDIDO); assert.equal(O.semObjeto2512(PEDIDO), PEDIDO)
  for (const sem of [PEDIDO.replace(/watch/g, 'gear'), PEDIDO.replace(/watch/g, 'watches'), PEDIDO.replace(/a broken watch|The watch/g, 'The watchmaker'), 'The watch is here, one line only.']) assert.equal(O.comObjeto2512(sem, w), sem, sem.slice(0, 60))
  for (const verbo of ['They watch the sun rise.', 'People watch her leave.', 'He stops to watch.', 'We watch it burn.', 'Close-up of a crowd, watch them run.']) { assert.equal(O.comObjetoNaFoto2512(verbo, w), verbo); assert.equal(O.comObjeto2512('H.\n' + verbo, w), 'H.\n' + verbo) }
  for (const nome of ['The watch over the table ticks.', 'His watch stops.', 'A close-up: watch second hand ticking.', 'She gives him the old watch.']) assert.notEqual(O.comObjetoNaFoto2512(nome, w), nome, nome)
  { const a = c(LIDO_AVIAO, AVIAO).objeto; for (const p2 of ['plane', 'biplane']) assert.match(O.comObjeto2512(PEDIDO.replace(/watch/g, p2), a), /KEY OBJECT: wherever the plane/); assert.equal(O.comObjetoNaFoto2512('A seaplane lands.', a), 'A seaplane lands.') }
  assert.equal(O.comObjeto2512(PEDIDO, null), PEDIDO); assert.equal(O.comObjeto2512(PEDIDO, w, PEDIDO.length + 20), PEDIDO, 'não estoura o teto')
  assert.match(O.comObjeto2512(PEDIDO, { ...w, um: true }), /Only one watch in frame\./); assert.match(O.comObjeto2512(PEDIDO.replace(/watch/g, 'biplane'), c(LIDO_AVIAO, AVIAO).objeto), /two open cockpits\. Same kind, shape and colours in every shot\. The pilot sits in the open cockpit/)
  const foto = O.comObjetoNaFoto2512('He holds a broken watch', w); assert.equal(foto, 'He holds a broken watch. The watch is ' + LIDO.look + '.'); assert.equal(O.comObjetoNaFoto2512(foto, w), foto); assert.equal(O.comObjetoNaFoto2512('Gears turn.', w), 'Gears turn.'); assert.equal(O.comObjetoNaFoto2512('He holds a watch.', null), 'He holds a watch.')
  assert.match(O.comObjetoNaFoto2512('She leaves a loaf outside.', { nome: 'loaf', visual: 'one round crusty loaf of brown bread', uso: null, um: true }), /Show exactly one loaf\.$/)
  // L
  { const pedidos = [], responde = (x, st = 200) => async (u, i) => { pedidos.push([JSON.parse(i.body), u]); return { ok: st < 400, status: st, json: async () => x, text: async () => JSON.stringify(x), clone() { return this } } }, diz = (o) => ({ choices: [{ message: { content: JSON.stringify(o) } }] })
    const le = (fetchImpl, o = {}) => O.lerObjeto2512(RELOGIO, { apiKey: 'k', fetchImpl, ...o })
    const bom = await le(responde(diz(LIDO))); assert.equal(bom.objeto.nome, 'watch'); assert.equal(bom.erro, null); const txt = JSON.stringify(pedidos[0][0]); assert.ok(txt.includes('NARRATION') && txt.includes(RELOGIO.planos[2]) && txt.includes('props master')); assert.equal(pedidos.length, 1)
    const viva = await le(responde(diz({ ...LIDO, object: 'dog' }))); assert.deepEqual([viva.objeto, viva.recusa, viva.erro], [null, 'ser_vivo', null])
    for (const ruim of [responde({}, 500), responde(diz({ nada: 1 })), async () => { throw new Error('rede') }]) { const n0 = pedidos.length, r = await le(ruim); assert.equal(r.objeto, null); assert.ok(r.erro); assert.ok(pedidos.length - n0 <= 1, 'uma tentativa só') }
    assert.deepEqual({ ...(await O.lerObjeto2512({ historia: ' ', planos: ['x'] })) }, { objeto: null, recusa: null, ms: 0, erro: 'vazio' }) }
  { const op = O.opcoesDoObjeto2512(); assert.deepEqual([op.timeoutMs, op.prazoTotalMs, op.tentativasExtras, /luna/.test(op.model)], [5_000, 5_000, 0, true]) }
  // R
  assert.deepEqual([O.objetoLigado2512(true, true), O.objetoLigado2512(true, undefined), O.objetoLigado2512(true, 'true'), O.objetoLigado2512(false, true)], [true, false, false, false], 'antes de medir, só a casa e só quando pede')
  assert.deepEqual([O.objetoLigado2512(false, undefined, 'public'), O.objetoLigado2512(true, true, 'off')], [true, false])
  const r = f[ROTA] ?? lf(ROTA), e = f[ENVIO] ?? lf(ENVIO), uma = (t, s) => t.split(s).length === 2
  for (const s of ['objetoLigado2512(!!contaDaCasaNoEnsaio2412 || contaDaCasaExata2511(user.email), (body as { objeto_2512?: unknown }).objeto_2512) && !qualidadeHerdada && !desenhoInfantil.ativo && !filmCompleteId', 'comObjetoNaFoto2512(limpo, objeto2512)', 'simples0212.entrada.prompt = comObjeto2512(simples0212.entrada.prompt, objeto2512)', 'prompt: comObjeto2512(entrada2511.prompt, objeto2512) }', '...(typeof objeto2512 !== \'undefined\' && objeto2512 && { objetoDaHistoria: objeto2512 }),']) assert.ok(uma(r, s), 'a rota perdeu: ' + s.slice(0, 80))
  const ordem = (a, b) => assert.ok(r.indexOf(a) > 0 && r.indexOf(a) < r.indexOf(b), a.slice(0, 50) + ' antes de ' + b.slice(0, 50))
  ordem('const leituraDoObjeto2512 =', 'const lido2512 ='); ordem('simples0212.entrada.prompt = comObjeto2512(', 'submitGeminiTrialVideo(simples0212.entrada'); ordem('prompt: comObjeto2512(entrada2511.prompt', 'submitGeminiTrialVideo(entrada2511')
  assert.ok(uma(e, 'comObjeto2512(blocosEmTodaCena2512(input.prompt, args.estiloVisual), args.objetoDaHistoria)')); assert.ok(uma(e, '(args.objetoDaHistoria ? semObjeto2512(semBlocosEmTodaCena2512(r.inputUsado.prompt)) : semBlocosEmTodaCena2512(r.inputUsado.prompt))'))
  assert.ok(!/leitorDoElenco2512/.test(r), 'a rota não importa o leitor do elenco')
  assert.ok((f[SONDA] ?? lf(SONDA)).indexOf('contaDaCasaExata(user.email)') < (f[SONDA] ?? lf(SONDA)).indexOf('lerPedidoDoObjeto2512(corpo)'), 'a sonda é só da casa')
  for (const [b, ok] of [[{ tipo: 'objeto', ...RELOGIO }, true], [{ tipo: 'objeto', historia: '', planos: ['x'] }, false], [{ tipo: 'objeto', historia: 'x', planos: [] }, false], [{ tipo: 'objeto', historia: 'x'.repeat(4001), planos: ['x'] }, false], [{ tipo: 'trecho', ...RELOGIO }, false], [null, false]]) assert.equal(!!O.lerPedidoDoObjeto2512(b), ok)
}
await suite()
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  muda(MOD, "if ((VIVO.test(nucleo(nome)) && !(DE_BRINQUEDO.test(nome) && DE_BRINQUEDO.test(visual))) || LUGAR.test(nucleo(nome))) return nao('ser_vivo')", ''), muda(MOD, ' || LUGAR.test(nucleo(nome))', ''), muda(MOD, ' && DE_BRINQUEDO.test(visual)', ''), muda(MOD, ' && !(DE_BRINQUEDO.test(nome) && DE_BRINQUEDO.test(visual))', ''), muda(MOD, "if (!cenas.some((p) => cita(nome, visual).test(p))) return nao('nao_aparece')", ''),
  muda(MOD, 'n < 5 || n > 20 || ', ''), muda(MOD, "if (ESTADO.test(visual)) return nao('estado')", ''), muda(MOD, "if (ESCRITA.test(visual)) return nao('escrita')", ''), muda(MOD, 'if (dita && !', 'if (false && !'), muda(MOD, ".replace(/^gold(?:en)?$/, 'gold(?:en)?')", ''), muda(MOD, '\\\\s+(?:[\\\\p{L}-]+\\\\s+)?[', '\\\\s+(?:[\\\\p{L}-]+\\\\s+){0,4}?['),
  muda(MOD, '(VEICULO.test(nome) || VEICULO.test(visual)) && ', ''), muda(MOD, ' && !ESCRITA.test(uso)', ''), muda(MOD, 'um: o?.one === true', 'um: false'), muda(MOD, "nome.split(' ').length > 3", 'false'),
  muda(MOD, '  if (!cita(o.nome, o.visual).test(cenas)) return pedido\n', ''), muda(MOD, ' || pedido.includes(MARCA)) return pedido', ') return pedido'), muda(MOD, 'return pedido.length + ficha.length > teto ? pedido : ', 'return '), muda(MOD, '|| !cita(o.nome, o.visual).test(texto) ', ''), muda(MOD, " || texto.includes(o.visual)) return texto", ') return texto'), muda(MOD, '+ ficha + cenas', '+ cenas + ficha'),
  muda(MOD, 'tentativasExtras: 0, ...opts', 'tentativasExtras: 1, ...opts'), muda(MOD, 'timeoutMs: 5_000, prazoTotalMs: 5_000, tentativasExtras: 0 })\n', '})\n'), muda(MOD, "OBJETO_DA_HISTORIA_2512: ModoObjeto2512 = 'casa'", "OBJETO_DA_HISTORIA_2512: ModoObjeto2512 = 'public'"), muda(MOD, 'casa && pedido === true', 'casa'), muda(MOD, "o.tipo !== 'objeto' || ", ''),
  muda(ROTA, '&& !qualidadeHerdada && !desenhoInfantil.ativo && !filmCompleteId\n      ? lerObjeto2512', '\n      ? lerObjeto2512'), muda(ROTA, '...(typeof objeto2512 !== \'undefined\' && objeto2512 && { objetoDaHistoria: objeto2512 }),', ''), muda(ENVIO, '(args.objetoDaHistoria ? semObjeto2512(semBlocosEmTodaCena2512(r.inputUsado.prompt)) : semBlocosEmTodaCena2512(r.inputUsado.prompt))', 'semBlocosEmTodaCena2512(r.inputUsado.prompt)'),
  muda(MOD, ' && !VIVO.test(w))', ')'), muda(MOD, 'if (daFicha.length && traduzidas.length &&', 'if (false &&'), muda(MOD, 'dasCenas.includes(x) || traduzidas', 'traduzidas'), muda(MOD, 'VERBO_ANTES = "to|they|we|', 'VERBO_ANTES = "qq|'), muda(MOD, "VERBO_DEPOIS = 'the|an?|his|her|their|its|it|him|them|this|that|us|me|you'", "VERBO_DEPOIS = 'qq'"), muda(MOD, 'w.length > n.length && w.endsWith(n)', 'false'),
]
const PARTE = Number(process.env.PARTE ?? 0), PARTES = Number(process.env.PARTES ?? 1), vivos = []
let n = 0
for (let i = 0; i < MUTANTES.length; i++) { if (i % PARTES !== PARTE) continue; n++; let caiu = false; try { await suite(MUTANTES[i]) } catch { caiu = true } if (!caiu) vivos.push(i) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: objeto da história (${n}/${MUTANTES.length} contraprovas reprovadas)`)
