#!/usr/bin/env node
// CONFERENTE-DO-PEDIDO-2712 — o conferente dentro da rota do filme, inteira e fora do ar: histórias nossas, sem rede, sem custo.
//   G · como está hoje: a casa lê e grava os números, e o texto do motor não muda.   As outras partes ligam a chave ('internal'), para o dia em que ele agir.
//   Q · 15 s: só a casa lê; a frase da pessoa entra na cena certa, e o resto do pedido, a reserva e o crédito ficam letra por letra.   X · cena editada na tela e filme falado.
//   N · o ensaio sem gasto devolve as duas versões do mesmo roteiro, e a versão sem ele diz o mesmo que o envio.   B · filme em blocos, e a recusa do motor.   M · contraprovas.
import assert from 'node:assert/strict'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const { pedirFilme } = await import('./test-support/rota-do-filme-2412.mjs')
const ROTA = 'app/api/generate-video-cinematic/route.ts', BLOCOS = 'lib/cinematic/omniMultiBlocoDespacho0612.ts', LIB = 'lib/conferenteDoPedido2712.ts', lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const PARTES = [['baker kneading dough', 'Tomas bakes ten loaves every single day, and he sells them all by noon.', 'A baker kneads dough on a wooden table in a small bakery, flour on his hands.'], ['last loaf shelf', 'Today only one is left on the shelf.', 'A single loaf sits on a bare wooden shelf.'], ['boy at window', 'Outside, a cold boy watches it through the frosted glass.', 'A boy in a thin sweater presses his hands against the bakery window.'], ['baker smiling door', 'So Tomas opens the door and gives it to him.', 'The baker stands at the open door and smiles at the camera.']]
const IDEIA = 'A baker named Tomas gives his last loaf to a cold boy in the snow. Tomas wears a red apron.', FRASE = 'A baker named Tomas gives his last loaf to a cold boy in the snow.', ROT = ['HOOK', 'MICRO REWARD 1', 'MICRO REWARD 2', 'PAYOFF'], ROTEIRO = PARTES.map(([p, f], i) => `${ROT[i]}: [Pexels: ${p}] ${f}`).join('\n\n')
const CASA = 'josephsskaf@gmail.com', PAGO = { plan: 'pro', has_paid: true, trial_status: 'expired' }, falta = (shot, asked = 'gives his last loaf to a cold boy') => JSON.stringify({ items: [{ shot, what: 'action', asked, english: asked, text: 'smiles at the camera', status: 'missing' }] })
const TOMAS = { protagonist: { name: 'Tomas', role: 'the baker', kind: 'human', species: null, age_text: null }, supporting: [], places_and_orgs: [] }, minus = (s) => s.charAt(0).toLowerCase() + s.slice(1)
async function filme({ email = CASA, corpo = {}, leitor = () => falta(4), source, perfil, script = ROTEIRO, idea = IDEIA, ia, ...resto } = {}) {
  const lidas = [], doTexto = (item) => PARTES.filter(([, f]) => item.includes(f.slice(0, 24)))
  const r = await pedirFilme({ email, idea, script, source: source ?? ((_r, t) => t.replace(/\r\n/g, '\n')), ...(perfil ? { perfil } : {}), folha: { medium: 'photo_or_realistic_render', characters: 1, traits: [] }, ...resto,
    corpo: { duration: 15, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, script_mode: 'ai', ...corpo },
    iaAntes: (t, c) => { const u = String(c.messages?.at(-1)?.content?.map?.((x) => x.text ?? '').join(' ') ?? c.messages?.at(-1)?.content ?? '')
      if (/You compare what a customer asked for/.test(t)) { lidas.push(u); return leitor(u) }
      const dela = ia?.(t, u); if (dela !== undefined) return dela
      if (/return its CAST/.test(t)) return JSON.stringify(TOMAS)
      if (/You are the casting director/.test(t)) return JSON.stringify({ characters: [{ name: 'Tomas', description: 'a man in his 40s with a grey beard, wearing a white shirt' }] })
      if (/You describe a character reference image so that later shots/.test(t)) return JSON.stringify({ age_range: '40-50', hair: 'short grey hair', facial_hair: 'grey beard', skin_tone: 'light', clothing: 'white shirt', coat: '', size: '' })
      if (/You check short video-generation prompts/.test(t)) return JSON.stringify({ achados: [] })
      if (/You are a cinematographer/.test(t)) { const itens = u.split(/\n\n(?=Scene \d+:)|Scenes:\n/).filter((x) => /^Scene \d+:/.test(x)); return JSON.stringify({ descriptions: itens.map((x) => { const ps = doTexto(x); return ps.length ? ps.map(([, , a], i) => (i ? 'then ' + minus(a) : a.replace(/\.$/, ps.length > 1 ? ',' : '.'))).join(' ') : 'A quiet street in the snow.' }) }) }
      if (/continuity supervisor/.test(t)) return '{"scenes":[]}'
      if (/inspect ONE still/.test(t)) return JSON.stringify({ seen: 'x', medium: 'photo', people_visible: 1, subject_kind_ok: true })
      if (/You check ONE still/.test(t)) return JSON.stringify({ verdict: 'PASS', issues: [], reason: '', score: 95 })
      return null } })
  const gemini = r.envios.filter((x) => /google\/gemini-omni/.test(x)).map((x) => JSON.parse(x.slice(x.indexOf('{')))), claim = r.tabelas.events.filter((e) => e.name === 'cinematic_submission_claim').map((e) => (typeof e.metadata === 'string' ? JSON.parse(e.metadata) : e.metadata)).at(-1)?.response ?? {}
  return { status: r.status, json: r.json, pedidos: gemini.map((x) => x.prompt), envios: r.envios, reserva: JSON.stringify(claim.kling4_trial?.kling4_reserva ?? null), evento: r.evento('conferente_do_pedido'), lidas, saldo: r.saldo, motor: claim.kling4_trial?.motor_do_clipe ?? null, kling: r.envios.filter((x) => /kling/i.test(x.split(' ')[0])).length }
}
const linhas = (p) => String(p ?? '').split('\n').filter((l) => /\(shot \d+/.test(l)), miolo = (l) => l.replace(/^\s*[\d.]+-[\d.]+\s*s\s*\([^)]*\):\s*/, '')
/** O que a cena mostra, sem a moldura: a câmera, o lugar do vizinho e a frase da foto dependem das imagens, que o ensaio não gera. */
const doQueTrata = (l) => miolo(l).split(/\bno readable text/)[0].replace(/(?:Medium shot|Wide shot|Clear well-lit shot|Tracking shot|Close-up|Extreme close-up|Low-angle shot|High-angle shot)[^.]*\. |Setting: where this shot names no place[^.]*\. |The action keeps moving through[^.]*\. |Final shot, in continuous motion[^.]*\. /g, '').trim()

/** A mesma fonte com o conferente agindo. */
const AGE = (source) => (rel, t) => { const s = (source ? source(rel, t) : t).replace(/\r\n/g, '\n'); return rel === LIB ? s.replace("ModoConferente2712 = 'registra'", "ModoConferente2712 = 'internal'") : s }
async function G(source) {
  const sem = await filme({ source, corpo: { conferente_2712: false } }), com = await filme({ source }), [ev] = com.evento; assert.deepEqual([com.status, com.lidas.length, com.pedidos.length, sem.lidas.length, sem.evento.length], [200, 1, 1, 0, 0]); assert.equal(com.pedidos[0], sem.pedidos[0], 'letra por letra'); assert.equal(com.reserva, sem.reserva)
  assert.deepEqual([com.evento.length, ev.so_registra, ev.mudou, ev.acusacoes.length, ev.acusacoes[0].pronta], [1, true, [], 1, true])
  const blocos = await emBlocos({ source }), semLer = await emBlocos({ source, corpo: { conferente_2712: false } }); assert.deepEqual([blocos.status, blocos.lidas.length, blocos.evento[0].so_registra], [200, 1, true]); assert.deepEqual(blocos.pedidos, semLer.pedidos)
}
async function Q(fonte) {
  const source = AGE(fonte)
  const sem = await filme({ source, corpo: { conferente_2712: false } }), com = await filme({ source }); assert.deepEqual([sem.status, com.status, sem.lidas.length, com.lidas.length, sem.pedidos.length, com.pedidos.length], [200, 200, 0, 1, 1, 1])
  const a = linhas(sem.pedidos[0]), d = linhas(com.pedidos[0]); assert.equal(a.length, 4); assert.deepEqual(d.slice(0, 3), a.slice(0, 3), 'as outras cenas não mudam'); assert.equal(d[3], a[3].replace('The baker stands', `${FRASE} The baker stands`), 'a frase da pessoa entra na frente da ação, na cena dela'); assert.equal(com.pedidos[0].split('\n')[0], sem.pedidos[0].split('\n')[0])
  assert.equal(com.reserva, sem.reserva); assert.ok(com.reserva.length > 200, 'a reserva do outro motor é a mesma'); assert.equal(com.saldo, sem.saldo); assert.deepEqual(com.envios.filter((x) => !/google\/gemini-omni/.test(x)), sem.envios.filter((x) => !/google\/gemini-omni/.test(x)), 'nenhum outro envio muda')
  assert.ok(com.lidas[0].startsWith('REQUEST:\n' + IDEIA) && PARTES.every(([, f]) => com.lidas[0].includes('NARRATION: ' + f)) && !com.lidas[0].includes('Story beat ('), 'o leitor recebe a ideia, a fala de cada cena e o texto sem a fala do narrador')
  const [ev] = com.evento; assert.deepEqual([com.evento.length, ev.mudou, ev.so_registra, ev.dry_run, ev.planos, ev.acusacoes.length], [1, [4], false, false, 4, 1]); assert.ok(!/baker|loaf|Tomas|boy/i.test(JSON.stringify(ev)), 'o registro só tem números'); assert.equal(sem.evento.length, 0)
  // cliente: nenhuma leitura, nenhum registro, mesmo pedindo · leitor fora do ar ou resposta torta: o pedido de hoje
  const cliente = await filme({ source, email: 'a@example.org', corpo: { conferente_2712: true } }); assert.deepEqual([cliente.status, cliente.lidas.length, cliente.evento.length], [200, 0, 0]); assert.ok(!cliente.pedidos[0].includes(FRASE))
  for (const [leitor, erro] of [[() => null, 'http_500'], [() => 'not json', 'nao_e_json']]) { const x = await filme({ source, leitor }); assert.deepEqual([x.status, x.pedidos[0] === sem.pedidos[0], x.evento[0].erro, x.evento[0].mudou], [200, true, erro, []]) }
  // recusa do conteúdo com a frase nova: o mesmo pedido vai mais uma vez com o texto de hoje, no mesmo motor. Recusado de novo, ou sem frase nova, o Kling 4 entra como sempre
  const volta = await filme({ source, recusaDoMotor: 1 }); assert.deepEqual([volta.status, volta.pedidos.length], [200, 2]); assert.ok(volta.pedidos[0].includes(FRASE)); assert.equal(volta.pedidos[1], sem.pedidos[0]); assert.deepEqual(volta.evento.map((x) => x.recusa_no_envio ?? null), [null, 422]); assert.equal(volta.motor, sem.motor)
  const duas = await filme({ source, recusaDoMotor: true }), semFrase = await filme({ source, recusaDoMotor: true, corpo: { conferente_2712: false } }); assert.deepEqual([duas.pedidos.length, semFrase.pedidos.length], [2, 1]); assert.deepEqual([duas.status, duas.motor, duas.kling], [semFrase.status, semFrase.motor, semFrase.kling], 'depois da segunda recusa, tudo como hoje')
  // toda chamada diz se há personagem fixo e os nomes das referências
  { const r = (source?.(ROTA, lf(ROTA)) ?? lf(ROTA)), chamadas = [...r.matchAll(/pedidoNoMotor2712\((?!textos: )/g)].map((m) => r.slice(m.index, m.index + 420)); assert.equal(chamadas.length, 6); for (const c of chamadas) assert.ok(/fixo: (?:!!\w|geminiDoEnsaio2712\.fixo)/.test(c) && /nomes: /.test(c), c.slice(0, 160)) }
  // roteiro colado: o pedido é o roteiro da pessoa
  const colado = await filme({ source, corpo: { script_mode: 'verbatim' }, idea: undefined, leitor: () => falta(4, 'opens the door and gives it to him') }); assert.ok(colado.lidas[0].startsWith('REQUEST (the customer wrote the whole script):') && colado.lidas[0].includes(PARTES[3][1])); assert.ok(linhas(colado.pedidos[0])[3].includes('Tomas opens the door and gives it to him.'), linhas(colado.pedidos[0])[3])
}
async function X(fonte) {
  const source = AGE(fonte)
  const TELA = { globalStyle: { lighting: 'warm light' } }, naTela = await filme({ source, corpo: TELA }), semLer = await filme({ source, corpo: { ...TELA, conferente_2712: false } })
  assert.deepEqual([naTela.status, naTela.lidas.length, naTela.evento[0]?.so_registra, naTela.evento[0]?.mudou], [200, 1, true, []], 'a cena que a pessoa editou na tela só fica registrada'); assert.equal(naTela.pedidos[0], semLer.pedidos[0])
}
async function N(source) {
  const LIGA = { dry_run: true, como_cliente: true, conferente_2712: true }, e = await filme({ source, perfil: PAGO, corpo: LIGA }), c = e.json.conferente_2712; assert.deepEqual([e.status, e.json.dry_run, e.pedidos.length, e.lidas.length, e.saldo], [200, true, 0, 1, 40], 'nada vai ao motor, nada é cobrado')
  assert.deepEqual([c.motor, c.sem.length, c.com.length, c.relato.mudou], ['gemini_15s', 4, 4, [4]]); assert.deepEqual(c.com.slice(0, 3), c.sem.slice(0, 3)); assert.equal(c.com[3], c.sem[3].replace('The baker stands', `${FRASE} The baker stands`))
  const real = await filme({ source, perfil: PAGO, corpo: { como_cliente: true, conferente_2712: false } }); assert.deepEqual(c.sem.map(doQueTrata), linhas(real.pedidos[0]).map(doQueTrata), 'a versão sem ele diz, cena por cena, o que o envio diz')
  // com uma ação comprida, que não cabe no pedido curto do outro motor: o ensaio também devolve o fim dela
  const LONGA = (t, u) => (/You are a cinematographer/.test(t) ? JSON.stringify({ descriptions: u.split(/\n\n(?=Scene \d+:)|Scenes:\n/).filter((x) => /^Scene \d+:/.test(x)).map((x) => ['A baker pulls ten round loaves from a deep brick oven with a long wooden paddle, sparks drifting over his shoulders, flour covering the stone floor, and two tall sacks of grain leaning on the wall beside a sleeping orange cat.', 'A single round loaf rests on a long bare shelf, dust floating in a thin ray of light, a folded cloth and an empty basket beside it, while the shadow of a passing cart slides slowly across the wall and over the old wooden counter.', 'A boy in a thin sweater stands outside the frosted window with both palms on the glass, snow gathering on his hair and shoulders, his breath drawing a small cloud, while a last loaf glows on the shelf next to a brass scale.', 'The baker kneels in the deep snow in front of the bakery door, one hand on the cold stone step, breath turning to steam, while the boy reaches out with both hands, and behind them the lit window shows rows of empty shelves, a polished brass scale, a folded red blanket on a chair and a small round bell hanging above the door.'][PARTES.findIndex(([, f]) => x.includes(f.slice(0, 24)))] ?? 'A quiet street.') }) : undefined)
  const el = await filme({ source, perfil: PAGO, corpo: { ...LIGA }, ia: LONGA, leitor: () => '{"items":[]}' }), rl = await filme({ source, perfil: PAGO, corpo: { como_cliente: true, conferente_2712: false }, ia: LONGA }), cl = el.json.conferente_2712; assert.ok(cl.sem.some((l) => l.includes('a small round bell hanging above the door')), cl.sem.join('\n')); assert.deepEqual(cl.sem.map(doQueTrata), linhas(rl.pedidos[0]).map(doQueTrata)); assert.deepEqual(cl.com, cl.sem)
  const semPedir = await filme({ source, perfil: PAGO, corpo: { dry_run: true, como_cliente: true } }); assert.deepEqual([semPedir.status, 'conferente_2712' in semPedir.json, semPedir.lidas.length], [200, false, 0], 'o ensaio como cliente não leva a chave da casa sem pedir')
}
const RAPOSA = [['fox snow lantern', 'Pepper, a small orange fox with a green scarf, finds a broken lantern buried in the snow, just before the longest night of the whole year.', 'lifts a lantern from the snow'], ['fox hill wind', 'She carries it down the frozen hill, and the wind keeps trying to take it away again and again.', 'walks down a frozen hill'], ['fox mill glass', 'Inside an old wooden mill, Pepper cleans the glass slowly and looks for the missing piece everywhere.', 'cleans a glass lantern in a mill'], ['fox leaves river', 'The missing piece is hidden under a pile of leaves, exactly where the river used to run in summer.', 'stands beside a frozen river']]
const IDEIA_R = 'Pepper is a small orange fox with a green scarf. At the end Pepper digs under a pile of leaves and finds a golden key.', FRASE_R = 'At the end Pepper digs under a pile of leaves and finds a golden key.'
const emBlocos = (o) => filme({ idea: IDEIA_R, script: RAPOSA.map(([p, f], i) => `PART ${i + 1}: [Pexels: ${p}] ${f}`).join('\n\n'), perfil: { video_credits: 900, plan: 'creator', has_paid: true, trial_status: null }, segundosDaVoz: 29, folha: { medium: 'photo_or_realistic_render', characters: 1, traits: [{ trait: 'fox', category: 'species', appearance: 'yes', visible: 'yes' }] },
  ia: (t) => (/return its CAST/.test(t) ? JSON.stringify({ protagonist: { name: 'Pepper', kind: 'animal', species: 'fox', species_en: 'fox', appearance_from_text: 'small orange fox with a green scarf', appearance_en: 'small orange fox with a green scarf', age_text: null, on_screen: true }, supporting: [], places_and_orgs: [] }) : /You are the casting director/.test(t) ? JSON.stringify({ characters: [{ name: 'Pepper', description: 'a small orange fox with a white-tipped tail, amber eyes, black paws and a green knitted scarf' }] }) : /You are a cinematographer/.test(t) ? JSON.stringify({ descriptions: RAPOSA.map(([, , v]) => `Medium shot. A small orange fox ${v}.`) }) : /inspect ONE still/.test(t) ? JSON.stringify({ seen: 'a fox', medium: 'photo', people_visible: 0, subject_kind_ok: true }) : undefined),
  ...o, corpo: { duration: 30, look: 'photoreal', look_source: 'create_film', ...o.corpo } })
async function B(fonte) {
  const source = AGE(fonte)
  const sem = await emBlocos({ source, corpo: { conferente_2712: false } }); assert.ok(sem.status === 200 && sem.pedidos.length >= 2, `${sem.status} ${JSON.stringify(sem.json).slice(0, 200)}`); const total = sem.pedidos.reduce((n, p) => n + linhas(p).length, 0), LEITOR = () => falta(total, 'digs under a pile of leaves and finds a golden key')
  const com = await emBlocos({ source, leitor: LEITOR }); assert.equal(com.lidas.length, 1, 'uma leitura para o filme inteiro'); assert.equal((com.lidas[0].match(/^SHOT \d+$/gm) ?? []).length, total); assert.deepEqual(com.evento[0].mudou, [total]); assert.deepEqual(com.pedidos.slice(0, -1), sem.pedidos.slice(0, -1), 'os outros blocos não mudam')
  const a = sem.pedidos.at(-1).split('\n'), d = com.pedidos.at(-1).split('\n'), k = a.findLastIndex((l) => /\(shot \d+/.test(l)); assert.deepEqual(d.filter((_, i) => i !== k), a.filter((_, i) => i !== k)); assert.ok(d[k].includes(FRASE_R) && d[k].replace(`${FRASE_R} `, '') === a[k], d[k])
  // o motor recusou o bloco que mudou: o mesmo bloco vai de novo com o texto de hoje, e o filme sai
  const n = com.pedidos.length, recusado = await emBlocos({ source, leitor: LEITOR, recusaDoMotor: n }); assert.deepEqual([recusado.status, recusado.pedidos.length], [200, n + 1]); assert.equal(recusado.pedidos.at(-1), sem.pedidos.at(-1))
}
const SUITE = { G, Q, X, N, B }, so = process.env.SO?.split(',')
for (const [n, p] of Object.entries(SUITE)) if (!so || so.includes(n)) { try { await p() } catch (e) { e.message = `[${n}] ${e.message}`; throw e } }
if (process.env.SO_A_SUITE) { console.log('suíte ok'); process.exit(0) }
const muda = (parte, arq, de, para) => { const t = lf(arq); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return [parte, (r, x) => (r === arq ? t.replace(de, () => para) : x.replace(/\r\n/g, '\n')), de] }
const MUTANTES = [
  muda('G', LIB, "ModoConferente2712 = 'registra'", "ModoConferente2712 = 'internal'"), muda('G', ROTA, '(!conferenteAge2712() && body.dry_run !== true) || o.fixo', 'o.fixo'), muda('N', ROTA, '!conferenteAge2712() && body.dry_run !== true', '!conferenteAge2712()'),
  muda('Q', ROTA, 'if (!conferenteAgora2712 || !textos.length) return textos', 'if (!textos.length) return textos'), muda('Q', ROTA, 'verbatimDoCliente2011 ? null : pedidoTodo2512 ?? pedidoDoCliente', 'pedidoTodo2512 ?? pedidoDoCliente'), muda('Q', ROTA, 'mudou: novos.flatMap((t, i) => linhasMudadas2712(textos[i], t, primeiros[i]))', 'mudou: [], edicoes'), muda('Q', LIB, ".replace(DO_NARRADOR, '')", ''), muda('Q', ROTA, "if (vai() === hoje || !(err", "if (true || !(err"), muda('Q', ROTA, '          voltar(hoje)\n', ''), muda('Q', ROTA, '{ fixo: geminiDoEnsaio2712.fixo, nomes:', '{ fixo: false, nomes:'),
  muda('X', ROTA, 'o.fixo || estrelaAtiva || planScenes.length > 0 || body.globalStyle !== undefined || desenhoInfantil.ativo, contexto', 'false, contexto'),
  muda('N', ROTA, "...(ensaioConferente2712 ? { conferente_2712: ensaioConferente2712 } : {}), //", '//'), muda('N', LIB, 'o.comoCliente ? o.pedido === true : ', ''), muda('N', ROTA, 'p = acaoInteiraNoGemini2412(p, cenas,', 'void acaoInteiraNoGemini2412(p, cenas,'), muda('N', ROTA, 'soSemFicha(KLING4_DESCRITOR_FORTE_1911, !contaDaCasaNoEnsaio2412 && isDryRunAccount(user.email))', 'soSemFicha(KLING4_DESCRITOR_FORTE_1911, isDryRunAccount(user.email))'),
  muda('B', ROTA, '{ primeiro: primeiros[i], limpar }', '{ limpar }'), muda('B', BLOCOS, 'if (enviado === semConferente2712 || ![400, 422]', 'if (true || ![400, 422]'), muda('B', BLOCOS, 'enviado = comPedido2712(semConferente2712, index)', 'enviado = semConferente2712'),
]
const vivos = []
for (const [parte, source, de] of MUTANTES) { let caiu = false; try { await SUITE[parte](source) } catch { caiu = true } if (!caiu) vivos.push(`${parte}: ${de.slice(0, 90)}`) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: conferente na rota (${MUTANTES.length} contraprovas reprovadas)`)
