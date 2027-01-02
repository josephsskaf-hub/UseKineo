#!/usr/bin/env node
// SO-A-FOTO-QUE-VAI-2712 — no filme de 15 s com a folha aceita, só é feita a foto que o motor recebe; as da reserva são feitas na hora em que o Gemini recusa; e o retrato aparece na tela de espera. Histórias inventadas, sem rede, sem custo.
//   A · o pedido da reserva com as fotos que saíram.   B · fazer e conferir na hora.   C · o que o registro guarda, e a conta do filme.   D · a folha vai ao motor?   E · quem faz e quem confere de verdade.
//   H · o filme inteiro pela rota, contra o mesmo filme com a chave fechada.   M · contraprovas.
// Rodar: node scripts/test-so-a-foto-que-vai-2712.mjs · em duas vezes, num PC ocupado: SEM_ROTA=1 e SO_ROTA=1 [SO_CENA=a,b] [SO_MUT=0-4]
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { ABERTA, B, CURTA, FIGURAS, G, NADIA, ORIN, chave, comChaves, filmar, img, lf, puro } from './test-support/filme-com-ficha-2712.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const PECA = 'lib/cinematic/soAFotoQueVai2712.ts', SERVIDOR = 'lib/cinematic/soAFotoQueVaiServer2712.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const carrega = (f = {}, extra = {}) => createOfflineLoader({ source: (rel, t) => String(f[rel] ?? t).replace(/\r\n/g, '\n'), globals: { AbortController, setTimeout, clearTimeout, URL }, ...extra })
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms))

// ═══ A ═══ o pedido montado na hora é o mesmo que o montador do Kling 4 faria com as fotos desde o começo
function A(f) {
  const L = carrega(f), { reservaComFotos2712: junta, marcaDaFoto2712: marca } = L(PECA), { buildKling4TrialInput: monta } = L('lib/kling4Trial.ts')
  const prompts = (n) => Array.from({ length: n }, (_, i) => `Shot ${i + 1}: a small brown bear walks along a river at dawn, holding a red kite by its string. ${'The water moves slowly between the stones. '.repeat(i * 3)}`)
  for (const [n, comFoto, casa] of [[3, [1, 2], false], [3, [1, 2], true], [3, [2], false], [5, [2, 4], false], [5, [1, 2, 3, 4], true]]) {
    const timing = { voiceovers: prompts(n).map((_, i) => `Line ${i + 1} of the story.`), wordsPerSecond: 2.5, ...(casa ? { casaExata0812: true } : {}) }, abre = img('abertura'), pronta = (i) => img('pronta-' + i)
    const pedido = (de) => monta(prompts(n), Array.from({ length: n }, (_, i) => (i === 0 ? abre : comFoto.includes(i) ? de(i) : null)), timing).input, sem = pedido(() => null), com = pedido((i) => marca(i + 1)), guardado = JSON.stringify([sem, com])
    for (let quais = 0; quais < 1 << comFoto.length; quais++) {
      const saiu = (i) => comFoto.includes(i) && quais & (1 << comFoto.indexOf(i)), feitas = new Map(comFoto.filter(saiu).map((i) => [marca(i + 1), pronta(i)]))
      assert.deepEqual(puro(junta(sem, com, feitas)), puro(pedido((i) => (saiu(i) ? pronta(i) : null))), `${n} planos, saíram ${[...feitas.keys()]}`)
    }
    assert.equal(JSON.stringify([sem, com]), guardado, 'o guardado não muda')
  }
  // pedido guardado que não combina: vai o de sempre
  const sem = { multi_prompt: [{ prompt: 'a' }, { prompt: 'b' }], start_image_url: img('a') }, com = { multi_prompt: [{ prompt: 'Scene 1: use the start image. a' }, { prompt: 'Scene 2: use middle keyframe 1. b' }], start_image_url: img('a'), middle_image_urls: [marca(2)] }, feitas = new Map([[marca(2), img('b')]])
  for (const ruim of [{}, { ...com, start_image_url: undefined }, { ...com, multi_prompt: com.multi_prompt.slice(0, 1) }, { ...com, multi_prompt: [...com.multi_prompt, { prompt: 'Scene 3: use middle keyframe 2. c' }], middle_image_urls: [marca(2), marca(3)] }, { ...com, middle_image_urls: 'x' }, { ...com, middle_image_urls: [marca(3)] }]) assert.equal(junta(sem, ruim, feitas), sem)
  assert.ok(!JSON.stringify(junta(sem, com, feitas)).includes('foto-na-queda'))
}
// ═══ B ═══
async function B1(f) {
  const { fazFotosNaQueda2712: faz } = carrega(f)(PECA), P = ['a', 'b', 'c'].map((m, i) => ({ marca: m, cena: i + 2 })), roda = async (deps, ms) => Object.fromEntries(await faz(P, { fazer: async (p) => img(p.marca), conferir: async () => true, ...deps }, ms))
  assert.deepEqual(await roda({}), { a: img('a'), b: img('b'), c: img('c') })
  let juntas = 0, pico = 0; await roda({ fazer: async (p) => { juntas++; pico = Math.max(pico, juntas); await espera(15); juntas--; return img(p.marca) } }); assert.equal(pico, 3, 'todas ao mesmo tempo')
  assert.deepEqual(await roda({ conferir: async (p, u) => { assert.equal(u, img(p.marca)); return p.marca !== 'b' } }), { a: img('a'), c: img('c') }, 'a reprovada não entra')
  assert.deepEqual(await roda({ fazer: async (p) => { if (p.marca === 'a') throw Error('fal'); return p.marca === 'b' ? null : img('c') } }), { c: img('c') }); assert.deepEqual(await roda({ conferir: async () => { throw Error('juiz') } }), {})
  const t0 = Date.now(), lenta = await faz(P, { fazer: async (p) => { await espera(p.marca === 'c' ? 400 : 5); return img(p.marca) }, conferir: async () => true }, 80); assert.ok(Date.now() - t0 < 300); assert.deepEqual([...lenta.keys()], ['a', 'b'], 'o prazo corta a que falta'); await espera(380); assert.equal(lenta.size, 2, 'a atrasada não entra depois')
}
// ═══ C ═══
function C(f) {
  const { lerReservaGuardada2712: le, contaDasFotos2712: conta, PRAZO_DAS_FOTOS_NA_QUEDA_MS: prazo } = carrega(f)(PECA), foto = { marca: 'm', cena: 2, prompt: 'p', mostra: '', fala: '', folhas: [img('f')], pessoas: [{ nome: 'Orin', tipo: 'animal', url: img('f'), canonica: 'Orin, a bear' }], quem: true }, com = { multi_prompt: [] }
  assert.deepEqual(puro(le({ com, fotos: [foto], casa: true })), { com, fotos: [foto], casa: true }); assert.equal(le({ com, fotos: [foto] }).casa, false)
  for (const ruim of [undefined, null, 'x', 7, [], {}, { com }, { fotos: [foto] }, { com: 'x', fotos: [foto] }, { com, fotos: [] }, ...[{ ...foto, folhas: [] }, { ...foto, folhas: ['http://a/b'] }, { ...foto, prompt: '' }, { ...foto, marca: null }, { ...foto, pessoas: [] }, null].map((x) => ({ com, fotos: [x] }))]) assert.equal(le(ruim), null)
  assert.equal(le({ com, fotos: Array(9).fill(foto) }).fotos.length, 4); assert.ok(prazo + 10_000 < 90_000, 'quem ganhou a vez da queda tem 90 s')
  assert.deepEqual(puro(conta([img('a'), img('b'), img('b'), ''], [{ image_url: img('b'), prompt: img('ab') }])), { feitas: 2, no_motor: 1, usd: 0.3 }); assert.deepEqual(puro(conta([], null)), { feitas: 0, no_motor: 0, usd: 0 }); assert.equal(conta([img('a')], [{ image_urls: [img('a')], start_image_url: img('c') }]).no_motor, 1)
}
// ═══ D ═══ a mesma resposta da admissão que decide o envio
function D(f) {
  const L = carrega(f), { folhaVaiAoMotor2712: vai } = L(PECA), { INTERNAL_EXACT_EMAILS: [dona] } = L('lib/internalAccounts.ts'), P = (nome, tipo = 'humano', x = {}) => ({ nome, nucleo: nome, tipo, canonica: `${nome}, a bus driver in her forties`, origem: 'autor', protagonista: true, genero: null, ...x })
  const snapshot = { version: 'film_quality_2910', sourceGenerationId: 'g', characters: [], style: null, characterReferences: [], approvedStills: [], portraitUrl: null }, pede = (x = {}) => vai({ snapshot, elenco: [P('Nadia')], folhas: [{ nome: 'Nadia', url: img('f') }], email: 'a@example.org', estilizado: false, textoDoFilme: 'Nadia is a bus driver.', desenho: false, ...x })
  assert.equal(pede(), true); assert.equal(pede({ email: dona }), true)
  for (const [x, porque] of [[{ snapshot: null }, 'sem retrato do filme'], [{ folhas: [] }, 'sem folha'], [{ folhas: [{ nome: 'Outra', url: img('f') }] }, 'a folha é de outro'], [{ elenco: [P('Orin', 'animal')], folhas: [{ nome: 'Orin', url: img('f') }] }, 'bicho de cliente vai por foto'], [{ estilizado: true }, 'desenho de cliente vai por foto'], [{ folhas: [null] }, 'erro']]) assert.equal(pede(x), false, porque)
  assert.equal(pede({ email: dona, elenco: [P('Orin', 'animal')], folhas: [{ nome: 'Orin', url: img('f') }] }), true, 'na casa, o bicho vai pela folha')
}
// ═══ E ═══
async function E(f) {
  let feita = { url: img('nova'), motivo: 'ok' }
  const pedidos = [], julgados = [], perguntas = [], mocks = { '@/lib/cinematic/personagemAjusteServer': { gerarStillComFolha: async (a) => { pedidos.push(puro(a)); return feita } } }
  let resposta = { veredito: 'PASS' }; mocks['@/lib/cinematic/criticoStill'] = { chamarCritico: async (e, url, o) => { julgados.push([e, url, o]); return resposta } }; mocks['@/lib/cinematic/olhoDoConferente2712'] = { comOlho2712: (casa, e) => (casa ? { olho: 'novo', folhas: e.folhas } : {}) }; mocks['@/lib/cinematic/figurasDaFoto2612'] = { quemNaFoto2612: (q, cena, lidas, sexo) => { perguntas.push([q.map((x) => x.nome), cena.mostra, cena.fala, [...lidas], sexo('Nadia')]); return { quem: 'pergunta' } } }
  const { fotosNaQuedaDeVerdade2712: deVerdade } = carrega(f, { mocks })(SERVIDOR), urso = { ser: 'bear', sexo: null, idade: null }, pessoas = [{ nome: 'Orin', nucleo: 'bear', tipo: 'animal', url: img('orin'), canonica: 'a brown bear', genero: null, visto: urso }, { nome: 'the kite', nucleo: 'kite', tipo: 'criatura', url: img('kite'), canonica: 'a red kite', genero: null, visto: null }], p = { marca: 'm', cena: 3, prompt: 'Orin runs', mostra: 'Orin runs up a hill', fala: 'Orin runs.', folhas: [img('orin'), img('kite'), img('lamp')], pessoas, quem: true }
  assert.equal(await deVerdade({ userId: 'u' }).fazer(p), img('nova')); const [a] = pedidos; assert.deepEqual([a.prompt, a.imageUrls, a.aspect, a.userId, a.fichas.map((x) => x.tipo)], ['Orin runs', p.folhas, '9:16', 'u', ['animal', 'criatura']]); assert.ok(a.pollWindowMs <= 40_000)
  assert.equal(await deVerdade({ userId: 'u', casa: true }).conferir(p, img('nova')), true); const [[e, url]] = julgados; assert.deepEqual(puro([url, e.url, e.indice, e.mostra, e.fala, e.referencia, e.olho, e.folhas]), [img('nova'), img('nova'), 2, p.mostra, p.fala, { url: img('orin'), descricao: 'a brown bear; a red kite' }, 'novo', pessoas.map((x) => ({ nome: x.nome, url: x.url, descricao: x.canonica }))]); assert.equal(e.quem, 'pergunta'); assert.deepEqual(puro(perguntas), [[['Orin', 'the kite'], p.mostra, p.fala, [['Orin', urso], ['the kite', null]], 'woman']])
  for (const veredito of ['FAIL', 'ERRO', 'PULADO']) { resposta = { veredito }; assert.equal(await deVerdade({ userId: 'u' }).conferir(p, img('nova')), false) } assert.equal('olho' in julgados.at(-1)[0], false, 'cliente: a chave dos leitores novos manda'); await deVerdade({ userId: 'u' }).conferir({ ...p, quem: false }, img('nova')); assert.equal('quem' in julgados.at(-1)[0], false)
  // a foto que a fal aceitou e não entregou no prazo é paga: o número dela fica guardado
  for (const [motivo, requestId, tarde] of [['provider_timeout', 'fal-7', ['fal-7']], ['provider_failed', 'fal-8', []], ['provider_timeout', null, []]]) { feita = { url: null, motivo, requestId }; const q = deVerdade({ userId: 'u' }); assert.equal(await q.fazer(p), null); assert.deepEqual(puro(q.atrasadas), tarde) }
}

// ═══ H ═══ o filme inteiro
const ORIN15 = { ...ORIN, falas: [...ORIN.falas.slice(0, 2), 'When the sky clears, the kite lands softly beside Orin.'], visuais: [ORIN.visuais[0], ORIN.visuais[2], ORIN.visuais.at(-1)] }
const NADIA15 = { ...CURTA, falas: ['Nadia, the driver, leaves the terminal every night with one empty seat.', 'Nadia checks it twice, and it is always warm.', 'Then the bell rings once, and Nadia looks back at the door.'] }
const URSO = { le: (a) => ({ medium: '3d_animation', who: B(/kite/.test(a) ? 'thing' : 'bear') }), olha: () => ({ medium: '3d_animation', people_visible: 0, figures: [B('bear'), B('thing')] }) }, MOCA = { le: () => ({ who: G('female', 'middle_aged') }) }
const LEITOR_ANTIGO = (rel, t) => (rel === 'lib/cinematic/juizDaFolha2411.ts' ? t.replace("JUIZ_DA_FOLHA_2411: ModoJuizDaFolha2411 = 'off'", "JUIZ_DA_FOLHA_2411: ModoJuizDaFolha2411 = 'internal'") : t)
const filme = async (h, { aRota, chaves = {}, leitorAntigo = false, ...x } = {}) => { const c = chave(chaves), r = await filmar(h, { corpo: { duration: 15 }, source: (rel, t) => (rel === ROTA && aRota ? aRota : leitorAntigo ? LEITOR_ANTIGO(rel, c(rel, t)) : c(rel, t)), ...x }), [conta] = r.r.evento('cinematic_dispatch_result').slice(-1), nome = (u) => /media\/(.+)\.png/.exec(u ?? '')?.[1] ?? null
  return { ...r, k: r.r.json.kling4_trial, conta: puro((({ folhas_cedo: _f /* test-ficha-cedo-2712 */, na_queda: _q, ...resto }) => resto)(conta.fotos_com_ficha)), naQueda: puro(conta.fotos_com_ficha.na_queda ?? null), trava: r.r.json.elenco_trava.cenas.map((c2) => c2.referencia), plano: r.r.json.kling4_trial.scene_plan.map((s) => nome(s.still_url)), telas: r.r.evento('cinematic_still_critic').map((e) => [e.cena, e.estado_final, nome(e.url_final), e.motivo ?? null]), motor: r.r.mundo.registro.filter((q) => q.tipo === 'rede' && q.metodo === 'POST' && /google\/gemini-omni|\/kling\/v4/.test(q.url)).map((q) => ({ url: q.url, corpo: typeof q.corpo === 'string' ? JSON.parse(q.corpo) : q.corpo })) } }
/** Os nomes das fotos mudam de um filme para o outro só no número da tentativa. */
const semVez = (x) => JSON.parse(JSON.stringify(x).replace(/(cena-\d+)-\d+/g, '$1'))
const H = {
  // o motor recebe a folha: nenhuma foto é feita com ela, o pedido é o mesmo de antes, e o conserto de uma cena parte da folha
  async folha(aRota) {
    const x = await filme(NADIA15, { aRota, ...MOCA }), y = await filme(NADIA15, { chaves: { curto: 'off' }, ...MOCA }), [f] = x.de('folha')
    // a foto simples de cada cena continua sendo feita e julgada, mesmo que o motor não a receba: é o ensaio do filme [CEO 27/12]
    for (const q of [x, y]) assert.deepEqual([q.de('base'), q.leituras.filter(([t, a]) => t === 'foto' && /^base/.test(a)).map(([, a]) => a).sort()], Array(2).fill(['base-1-1', 'base-2-1', 'base-3-1']))
    assert.equal(y.de('cena').length, 3, 'antes, elas eram pagas'); assert.deepEqual(x.de('cena'), []); assert.deepEqual(puro(x.motor), puro(y.motor), 'o motor recebe o mesmo pedido'); assert.deepEqual(x.motor[0].corpo.image_urls, [img(f)])
    assert.deepEqual([x.conta, y.conta.no_motor, y.conta.feitas], [{ feitas: 0, no_motor: 0, usd: 0 }, 0, y.de('cena').length]); assert.deepEqual([x.trava, x.plano], [Array(3).fill('so_folha'), [null, null, null]])
    assert.deepEqual(x.telas.filter(([c]) => c === 0), [[0, 'PASS', f, null]]); assert.deepEqual(y.telas.filter(([c]) => c === 0), []); assert.ok(!('reserva_com_fotos_2712' in x.k)); assert.deepEqual(puro(x.k.kling4_reserva), puro(y.k.kling4_reserva)); assert.ok(x.r.json.elenco_trava.cenas.every((c) => c.folhas[0] === img(f) && c.prompt_still.length > 20))
  },
  // o motor recebe uma foto: só a da abertura é feita. O pedido é o mesmo, e a reserva guardada, com as fotos feitas depois, é a que seria
  async abertura(aRota) {
    const x = await filme(ORIN15, { aRota, ...URSO }), y = await filme(ORIN15, { chaves: { curto: 'off' }, ...URSO }), { reservaComFotos2712: junta } = carrega()(PECA)
    assert.deepEqual([x.de('cena'), y.de('cena')], [['cena-1-1'], ['cena-1-1', 'cena-2-1', 'cena-3-1']]); assert.deepEqual(puro(x.motor), puro(y.motor)); assert.equal(x.motor[0].corpo.image_url, img('cena-1-1')); assert.deepEqual([x.conta, y.conta], [{ feitas: 1, no_motor: 1, usd: 0.15 }, { feitas: 3, no_motor: 1, usd: 0.45 }])
    assert.deepEqual([x.plano, x.trava], [['cena-1-1', null, null], ['ok', 'so_abertura', 'so_abertura']]); assert.deepEqual(x.telas.filter(([c, e]) => c === 0 || e === 'DESCARTADA').map(([c, e, , m]) => [c, e, m]).sort(), [[0, 'PASS', null], [2, 'DESCARTADA', 'so_abertura'], [3, 'DESCARTADA', 'so_abertura']])
    const g = x.k.reserva_com_fotos_2712, feitas = new Map(g.fotos.map((p) => [p.marca, img(`cena-${p.cena}-1`)])); assert.deepEqual(g.fotos.map((p) => [p.cena, p.folhas, p.pessoas.map((q) => q.nome)]), [[2, x.r.json.elenco_trava.cenas[1].folhas, x.r.json.elenco_trava.cenas[1].nomes], [3, x.r.json.elenco_trava.cenas[2].folhas, x.r.json.elenco_trava.cenas[2].nomes]])
    assert.ok(!('middle_image_urls' in x.k.kling4_reserva.input), 'a foto simples, de outro rosto, não vai na reserva'); assert.deepEqual(puro(junta(x.k.kling4_reserva.input, g.com, feitas)), puro(y.k.kling4_reserva.input)); assert.deepEqual(g.fotos.map((p) => p.prompt), y.pedidos.filter((p) => /^cena-[23]/.test(p.nome)).map((p) => p.prompt), 'o mesmo pedido de foto de sempre')
  },
  // o Gemini recusa na hora do envio: as duas fotos são feitas ali, e o Kling 4 recebe o que receberia
  async recusa(aRota) {
    const x = await filme(ORIN15, { aRota, recusaDoMotor: true, ...URSO }), y = await filme(ORIN15, { chaves: { curto: 'off' }, recusaDoMotor: true, ...URSO }), doKling = (q) => q.motor.filter((p) => /kling/.test(p.url)), quando = (q, n) => q.r.mundo.registro.findIndex((r) => r.tipo === 'rede' && r.metodo === 'POST' && n.test(r.url))
    assert.equal(doKling(x).length, 1); assert.deepEqual(puro(doKling(x)), puro(doKling(y))); assert.ok(x.naQueda.ms >= 0); assert.deepEqual([{ ...x.naQueda, ms: 0 }, y.naQueda], [{ pedidas: 2, feitas: 2, ms: 0 }, null]); assert.deepEqual(doKling(x)[0].corpo.middle_image_urls, [img('cena-2-1'), img('cena-3-1')]); assert.deepEqual([x.conta, x.plano], [{ feitas: 3, no_motor: 3, usd: 0.45 }, ['cena-1-1', 'cena-2-1', 'cena-3-1']])
    const fotos = x.r.mundo.registro.map((r, i) => (r.tipo === 'rede' && r.metodo === 'POST' && /nano-banana/.test(r.url) ? i : -1)).filter((i) => i >= 0); assert.ok(fotos[0] < quando(x, /gemini-omni/) && fotos.slice(1).every((i) => i > quando(x, /gemini-omni/) && i < quando(x, /kling\/v4/)), 'só depois da recusa')
    // a foto feita na hora não passou: a cena vai pelo texto dela
    const ruim = await filme(ORIN15, { aRota, recusaDoMotor: true, ...URSO, olha: (_a, todas) => ({ ...URSO.olha(), ...(todas.some((n) => /^cena-2/.test(n)) ? { anatomy_defect: true, anatomy_detail: 'two heads' } : {}) }) }); assert.deepEqual([doKling(ruim)[0].corpo.start_image_url, doKling(ruim)[0].corpo.middle_image_urls, ruim.naQueda.feitas], [img('cena-1-1'), [img('cena-3-1')], 1]); assert.match(doKling(ruim)[0].corpo.multi_prompt[1].prompt, /^Scene 2: text-directed shot/)
  },
  // a foto da abertura não passou: vale a simples que passou, o retrato sai da tela, e a reserva não mistura dois rostos
  async semRosto(aRota) {
    const olha = (a) => ({ ...URSO.olha(), ...(/^cena-1/.test(a) || a === 'base-1-2' ? { anatomy_defect: true } : {}) }), x = await filme(ORIN15, { aRota, le: URSO.le, olha })
    assert.equal(x.motor[0].corpo.image_url, img('base-1-1')); assert.deepEqual([x.conta.no_motor, x.trava], [0, ['texto_ficha', 'texto_ficha', 'texto_ficha']]); assert.ok(!('reserva_com_fotos_2712' in x.k)); assert.deepEqual(x.plano, ['base-1-1', null, null])
    assert.deepEqual(x.telas.filter(([c]) => c === 0).map(([, e, , m]) => [e, m]), [['PASS', null], ['DESCARTADA', 'fora_do_filme']]); assert.ok(x.telas.some(([c, e, u, m]) => c === 1 && e === 'PASS' && u === 'base-1-1' && m === 'abertura_simples'), 'a tela mostra a que o filme usa')
    assert.ok(x.de('base-1').length <= 2, 'nenhuma foto nova é pedida: ' + x.de('base-1'))
  },
  // a folha não serviu: as fotos continuam provando o personagem, e não há retrato
  async semFolha(aRota) {
    const x = await filme(CURTA, { aRota, le: () => null }), y = await filme(CURTA, { chaves: { curto: 'off' }, le: () => null }); assert.deepEqual([x.de('cena').length, semVez(x.motor)], [y.de('cena').length, semVez(y.motor)]); assert.ok(x.de('cena').length >= 1); assert.deepEqual(x.telas.filter(([c]) => c === 0), [])
  },
  // a leitura antiga da folha, onde ela ainda roda, pode pedir outra depois que o retrato já apareceu: o da tela sai, porque não é mais o do filme
  async trocada(aRota) {
    const [dona] = carrega()('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS, foto = { medium: 'photo_or_realistic_render', characters: 1, traits: [] }, desenho = { ...foto, medium: 'cartoon_3d' }, le = (...quais) => ({ toJSON: () => (quais.length > 1 ? quais.shift() : quais[0]) }), retrato = (q) => q.telas.filter(([c]) => c === 0).map(([, e, u, m]) => [e, u, m])
    // A troca da folha é verificada no Gemini, que recebe image_urls.
    const gemini = { email: dona, corpo: { duration: 15, motor_0201: 'gemini' }, ...MOCA }
    const x = await filme(NADIA15, { aRota, leitorAntigo: true, ...gemini, folha: le(desenho, foto) }), [f1, f2] = x.de('folha'); assert.deepEqual(retrato(x), [['PASS', f1, null], ['DESCARTADA', f1, 'folha_trocada']]); assert.deepEqual(x.motor[0].corpo.image_urls, [img(f2)])
    assert.match(x.motor[0].url, /google\/gemini-omni/)
    if (!aRota) {
      const padrao = await filme(NADIA15, { leitorAntigo: true, email: dona, ...MOCA, folha: le(desenho, foto) })
      assert.deepEqual(retrato(padrao), retrato(x))
      assert.ok(padrao.r.pedidos.some(p => p.url.includes('/meta/muse-video-2')))
    }
    // a antiga recusou as duas, e a nova tinha aceitado a primeira: a folha não vai ao motor, e a foto da abertura é feita com ela
    const y = await filme(NADIA15, { aRota, leitorAntigo: true, ...gemini, folha: le(desenho) }); assert.deepEqual([y.motor[0].corpo.image_url, y.conta, retrato(y).map(([e]) => e)], [img('cena-1-1'), { feitas: 1, no_motor: 1, usd: 0.15 }, ['PASS']])
    // no código ele está desligado: a folha da casa é lida uma vez, como a do cliente
    const z = await filme(NADIA15, { aRota, ...gemini, folha: le(desenho) }); assert.deepEqual([z.de('folha').length, retrato(z).map(([e]) => e), z.motor[0].corpo.image_urls], [1, ['PASS'], [img(z.de('folha')[0])]]); assert.ok(!('kling4_juiz_da_folha' in z.k) && !('kling4_juiz_da_folha' in z.r.json))
  },
  // o cliente com as chaves na casa: o filme de antes. Só a conta das fotos entra no evento, em todas as contas
  async cliente() {
    const casa = Object.fromEntries(['retrato', 'folha', 'blocos', 'curto', 'cedo', 'conferente', 'texto'].map((k) => [k, 'casa'])), off = Object.fromEntries(Object.keys(casa).map((k) => [k, 'off']))
    for (const [h, m] of [[CURTA, MOCA], [ORIN15, URSO]]) { const [x, y] = [await filme(h, { chaves: casa, ...m }), await filme(h, { chaves: off, ...m })]; assert.deepEqual([puro(x.motor), x.pedidos.map((p) => p.nome).sort(), x.telas.map(String).sort(), x.plano, x.trava, x.conta], [puro(y.motor), y.pedidos.map((p) => p.nome).sort(), y.telas.map(String).sort(), y.plano, y.trava, y.conta]); assert.ok(x.conta.feitas >= 1) }
  },
  // o filme em que o personagem fala não sai sem a folha dele: nenhuma foto é feita, diga o que disser a pergunta de antes
  async falado(aRota) {
    const ideia = 'An otter refuses to share a shell in a 3D cartoon', falas = [['at the wooden dock', 'I found this shell first, my dear friend.'], ['holds the shell tight', 'Nobody ever gave me something this very nice.'], ['looks at the water', 'Fine. Maybe we can share it today.'], ['smiles at the sunset', 'It looks better with two of us.']]
    const { script } = await carrega()('lib/cinematic/escritorDeDialogo2511.ts').escreverDialogo2511({ ideia, segundos: 15, regua: 'cliente', umPersonagem: true, chamar: async () => JSON.stringify({ speakers: [{ role: 'otter', name: '', age: 45, gender: 'man', look: 'sleek brown fur and a red scarf' }], shots: falas.map(([c, l]) => ({ cue: 'Otter ' + c, lines: [{ speaker: 'Otter', line: l }] })) }) })
    const r = await pedirFilme({ email: 'a@example.org', idea: ideia, script, source: (rel, t) => (rel === ROTA && aRota ? aRota : rel === PECA ? lf(PECA).replace("return !!r && 'referencia' in r", 'return false') : rel === FIGURAS ? comChaves(t) : String(t).replace(/\r\n/g, '\n')), iaAntes: (t) => (/You look at ONE picture of a character/.test(t) ? JSON.stringify({ medium: '3d_animation', characters: 1, who: B('other') }) : null) })
    const posts = r.mundo.registro.filter((x) => x.tipo === 'rede' && x.metodo === 'POST'), doMotor = posts.filter((x) => /gemini-omni/.test(x.url)).map((x) => (typeof x.corpo === 'string' ? JSON.parse(x.corpo) : x.corpo)); assert.deepEqual([r.status, r.fala, posts.filter((x) => /nano-banana/.test(x.url)).length, doMotor.length], [200, 'falado', 0, 1]); assert.equal(doMotor[0].image_urls.length, 1); assert.deepEqual(puro(r.evento('cinematic_dispatch_result').at(-1).fotos_com_ficha), { feitas: 0, no_motor: 0, usd: 0, folhas_cedo: { pedidas: 1, usadas: 1, nulas: 0 } })
  },
  // o filme em blocos não entra nesta regra
  async blocos(aRota) { const x = await filmar(NADIA, { source: aRota ? (r, t) => (r === ROTA ? aRota : ABERTA(r, t)) : ABERTA }); assert.deepEqual(x.de('cena'), []); assert.deepEqual(puro(x.r.evento('cinematic_dispatch_result').at(-1).fotos_com_ficha), { feitas: 0, no_motor: 0, usd: 0, folhas_cedo: { pedidas: 1, usadas: 1, nulas: 0 } }); assert.equal(x.r.evento('cinematic_still_critic').filter((e) => e.cena === 0 && e.estado_final === 'PASS').length, 1) },
}

const DA_ROTA = [
  ['folha', '(vaiAFolha2712 || c.indice > 0)', '(c.indice > 0)'], ['folha', 'cenasSemFoto2712.has(i) && kling4Timing.referenciaUnica ? null', 'false ? null'], ['folha', 'kling4ApprovedStills[i] = marcaDaFoto2712(i + 1) //', 'void i //'], ['abertura', 'kling4ApprovedStills[i] = semMarca2712(u) })', 'void u })'], ['abertura', 'if (k && falta) gemini2511.kling4 =', 'if (false) gemini2511.kling4 ='], ['folha', "if (c?.serve) contaRetrato2712('PASS', c.url)", 'void c'], ['abertura', '(vaiAFolha2712 || c.indice > 0)', 'vaiAFolha2712'], ['abertura', 'if (c.indice > 0) sceneStills[c.indice] = null', ''], ['abertura', 'if (curto2712 && !vaiAFolha2712) for (const c of filaP)', 'if (false) for (const c of filaP)'],
  ['abertura', "curto2712 && !vaiAFolha2712 ? 'so_abertura' : 'so_folha'", "'so_folha'"], ['recusa', "if (typeof fazFotosDaReserva2712 === 'function') await fazFotosDaReserva2712() /*", '/*'], ['recusa', 'kling4ApprovedStills[i] = url; if (url) comFicha2712.push(url)', 'kling4ApprovedStills[i] = url'], ['semRosto', "contaRetrato2712('DESCARTADA', retrato2712.url, 'fora_do_filme')", ''], ['semRosto', 'fotosNaQueda2712.length = 0; ', ''], ['semRosto', "semFotoPorque2712 = 'texto_ficha'", ''],
  ['trocada', "contaRetrato2712('DESCARTADA', retrato2712.url, 'folha_trocada')", 'void 0'], ['trocada', '.filter(([nome]) => !folhasReprovadas2411.has(nome)).map(([nome, url]) => ({ nome, url })), email', '.map(([nome, url]) => ({ nome, url })), email'], ['semRosto', '!passou2712(stillsP[0]) && passou2712(fluxAntesP[0])', 'false'], ['semRosto', "stillsP[0] = null; textoPuro2612.add(0)", 'stillsP[0] = null'], ['semFolha', ' && lerFolhas2612 && fotoComFichaLigada2612(\'curto\', casa2612)', " && fotoComFichaLigada2612('curto', casa2612)", 'viva'], ['blocos', "lerFolhas2612 && fotoComFichaLigada2612('curto', casa2612) ? (elenco2612.find(", 'false ? (elenco2612.find('], ['falado', '(!!falaExigida2412 /* sem a folha de quem fala, este filme não sai */ || ', '('],
]
// Cada filme carrega a rota inteira em uma VM. Liberar as VMs entre lotes evita
// esgotar o heap do CI. As opções de execução parcial continuam disponíveis.
if (!process.env.SO_ROTA && !process.env.SEM_ROTA && !process.env.SO_CENA && !process.env.SO_MUT) {
  const executar = flags => {
    const child = spawnSync(process.execPath, [fileURLToPath(import.meta.url)], {
      env: { ...process.env, ...flags }, stdio: 'inherit', windowsHide: true,
    })
    if (child.error) throw child.error
    if (child.status !== 0) process.exit(child.status ?? 1)
  }
  executar({ SEM_ROTA: '1' })
  const cenas = Object.keys(H)
  for (let i = 0; i < cenas.length; i += 4) executar({ SO_ROTA: '1', SO_CENA: cenas.slice(i, i + 4).join(',') })
  for (let i = 0; i < DA_ROTA.length; i += 5) executar({ SO_ROTA: '1', SO_MUT: i + '-' + (i + 4) })
  console.log('ok: ' + cenas.length + ' cenas e ' + DA_ROTA.length + ' contraprovas da rota')
  process.exit(0)
}

const PARTES = { A, B: B1, C, D, E }
if (!process.env.SO_ROTA) for (const [n, p] of Object.entries(PARTES)) { try { await p() } catch (e) { e.message = `[${n}] ${e.message}`; throw e } }
if (!process.env.SO_ROTA) console.log('ok: as partes')
if (!process.env.SEM_ROTA && !process.env.SO_MUT) for (const [n, p] of Object.entries(H)) { if (process.env.SO_CENA && !process.env.SO_CENA.split(',').includes(n)) continue; await p(); console.log('ok: o filme inteiro · ' + n) }

// ═══ M ═══
const muda = (parte, arq, de, para) => { const t = lf(arq); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + arq + ' :: ' + de.slice(0, 90)); return [parte, arq, t.replace(de, () => para), de] }
const MUTANTES = [
  muda('A', PECA, 'if (!url) return a[i]', "if (!url) return plano"), muda('A', PECA, '`use middle keyframe ${meio.length}.`', "'use middle keyframe 1.'"), muda('A', PECA, 'return meio.length ? {', 'return true ? {'), muda('A', PECA, "semMarca2712(pedida) ?? feitas.get(pedida ?? '')", 'pedida'), muda('A', PECA, "typeof com.start_image_url !== 'string' || ", ''), muda('A', PECA, ' || a.length !== b.length', ''),
  muda('B', PECA, 'if (url && await deps.conferir(p, url)) prontas', 'if (url) prontas'), muda('B', PECA, 'return new Map(prontas)', 'return prontas'), muda('B', PECA, 'await Promise.race([todas, new Promise<void>((ok) => { relogio = setTimeout(ok, prazoMs) })])', 'await todas'), muda('B', PECA, '} catch { /* sem esta foto, a cena vai pelo texto */ }', '} finally { /* nada */ }'),
  muda('C', PECA, "texto(u) && u.startsWith('https://')", 'texto(u)'), muda('C', PECA, ' && Array.isArray(f.pessoas) && f.pessoas.length > 0', ''), muda('C', PECA, 'fotos.slice(0, 4)', 'fotos'), muda('C', PECA, 'casa: o?.casa === true', 'casa: true'), muda('C', PECA, 'foi.includes(JSON.stringify(u))', 'foi.includes(u.slice(0, -5))'), muda('C', PECA, '[...new Set(feitas.filter(Boolean))]', 'feitas.filter(Boolean)'), muda('C', PECA, 'PRAZO_DAS_FOTOS_NA_QUEDA_MS = 50_000', 'PRAZO_DAS_FOTOS_NA_QUEDA_MS = 85_000'),
  muda('D', PECA, 'characterReferences: a.folhas.map((f) => ({ nome: f.nome, url: f.url }))', 'characterReferences: []'), muda('D', PECA, "return !!r && 'referencia' in r", 'return !!r'), muda('D', PECA, 'if (!a.snapshot || !a.folhas.length) return false\n  try {', 'if (!a.snapshot || !a.folhas.length) return false\n  {'), muda('D', PECA, 'REFERENCIA_UNICA_2411, a.email, snapshot', 'REFERENCIA_UNICA_2411, null, snapshot'),
  muda('E', SERVIDOR, "=== 'PASS'", "!== 'FAIL'"), muda('E', SERVIDOR, 'imageUrls: p.folhas', 'imageUrls: p.folhas.slice(0, 1)'), muda('E', SERVIDOR, "r.motivo === 'provider_timeout' && ", ''), muda('E', SERVIDOR, ' && r.requestId) atrasadas', ') atrasadas'), muda('E', SERVIDOR, '{ folhas: p.pessoas.map((x) => ({ nome: x.nome, url: x.url, descricao: x.canonica })) }', '{}'), muda('E', SERVIDOR, "p.pessoas.map((x) => x.canonica).join('; ')", "''"), muda('E', SERVIDOR, '...(p.quem ? quemNaFoto2612(', '...(true ? quemNaFoto2612('), muda('E', SERVIDOR, 'new Map(p.pessoas.map((x) => [x.nome, x.visto]))', 'new Map()'), muda('E', SERVIDOR, ', generoPeloNome) : {})', ', () => null) : {})'), muda('E', SERVIDOR, "aspect: '9:16'", "aspect: '16:9'"), muda('E', SERVIDOR, 'a.casa === true', 'true'),
]
const vivos = []
if (!process.env.SO_ROTA) for (const [parte, arq, t, de] of MUTANTES) { let caiu = false; try { await PARTES[parte]({ [arq]: t }) } catch { caiu = true } if (!caiu) vivos.push(`${parte}: ${de.slice(0, 90)}`) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
const [de0, ate0] = (process.env.SO_MUT ?? '0-99').split('-').map(Number), daRota = process.env.SEM_ROTA || process.env.SO_CENA ? [] : DA_ROTA.slice(de0, ate0 + 1), deles = []
for (const [parte, de, para, viva] of daRota) { const t = lf(ROTA); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 90)); let caiu = false; try { await H[parte](t.replace(de, () => para)) } catch { caiu = true } if (caiu === !!viva) deles.push(`${parte}: ${de.slice(0, 90)}`) }
assert.deepEqual(deles, [], 'contraprova da rota sobreviveu')
console.log(`ok: só a foto que vai (${(process.env.SO_ROTA ? 0 : MUTANTES.length) + daRota.length} contraprovas)`)
