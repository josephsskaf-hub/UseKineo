#!/usr/bin/env node
// FICHA-CEDO-2712 — a folha do personagem é pedida assim que o elenco fica pronto, ao lado do planejamento das cenas, e a voz do filme de 15 s é medida ao lado das fotos. O filme é o mesmo; só sai antes. Histórias inventadas, sem rede, sem custo.
//   A · quando pedir, e quando não.   B · quem pede a mesma folha recebe a que já foi pedida; a que falhou é pedida de novo.   H · o filme inteiro pela rota, contra o mesmo filme com a chave fechada.   M · contraprovas.
// Rodar: node scripts/test-ficha-cedo-2712.mjs · em partes, num PC ocupado: SEM_ROTA=1 e SO_ROTA=1 [SO_CENA=a,b] [SO_MUT=0-4]
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { B, CURTA, G, ORIN, chave, filmar, img, lf, lida, puro } from './test-support/filme-com-ficha-2712.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const ts = createRequire(import.meta.url)('typescript'), ROTA = 'app/api/generate-video-cinematic/route.ts', { chaveDaFolha, novoCadernoDeFolhas } = createOfflineLoader()('lib/velocidade3011.ts')
const trecho = (r, de, ate) => { const i = r.indexOf(de), f = r.indexOf(ate, i); assert.ok(i > 0 && f > i, 'trecho da rota: ' + de.slice(0, 60)); return ts.transpileModule(r.slice(i, f), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText }

// ═══ A ═══ o trecho da rota que pede a folha, com cada condição
function A(rota = lf(ROTA)) {
  const js = trecho(rota, '    const esperarElenco2912 =', '    const abertura0201 =') +
    trecho(rota, '    if (!(typeof mapaProva0201', '    const cenasDoRoteiro = await montarCenasDoRoteiro({'), F = (nome, protagonista = false) => ({ nome, protagonista })
  const roda = (muda = {}, elenco = [F('Orin', true), F('the kite')]) => {
    const pedidos = [], guardadas = [], cedo2712 = { pedidas: 0, usadas: 0, nulas: 0 }, m = { casa: true, chaves: ['cedo', 'folha'], ...muda }
    const escopo = { modo2812: 'observa', falantes2412: null, kling4TrialCandidate: false, verbatimDoCliente2011: false, casaExata0212: true, porta0212: null, duration: 15, viaMultiBloco0612: { ativa: true }, ehStandardMultiBloco0612: true, vaiEmBlocos0912: a => a.viaAtiva, fotoComFichaLigada2612: (qual, casa) => m.chaves.includes(qual) && casa === true, faladoPedido2511: false, contaDaCasaNoEnsaio2412: false, contaDaCasaExata2511: () => m.casa, user: { email: 'a@example.org' }, body: { dry_run: m.dry_run, original_idea: 'ideia' }, bancoProvaStills: false, hollywoodPath: false, wantsSora: false, CINEMATIC_ANCHOR_ENABLED: true, personagem: { ativo: true }, qualidadeFilme: { gerarFolha: true }, estrelaAtiva: false, qualidadeHerdada: null, privatePair: null, romanceAdulto: { ativo: false },
      fichaSemNomeLigada: () => 'sem-nome', FICHA_SEM_NOME_2511: 'on', deterministicSeed: (ref) => { assert.equal(ref, 'cobranca-1'); return 1000 }, billingReference: 'cobranca-1', portaCartoon0612: null, herancaPersonagem0612: null, personagemElenco: { elenco }, promptDaFolha: (f, look, semNome) => `${f.nome} | ${look} | ${semNome}${f.estilo ?? ''}`, travarEstiloDoElenco: (e, look, texto) => ({ elenco: e.map((f) => ({ ...f, estilo: ` | ${look} · ${texto}` })) }), textoDoPedido: (...x) => x.join('+'), prompt: 'roteiro', styleAnchor: 'look', aspectRequested: '9:16', cedo2712, chaveDaFolha,
      folhasCedo2712: { guardar: (k, p) => guardadas.push([k, p]) }, generateCinematicSceneStill: (p) => { pedidos.push(p); return Promise.resolve(img(p.scenePrompt.split(' |')[0])) }, ...(muda.escopo ?? {}) }
    const enviado = new Function(...Object.keys(escopo), 'let providerSubmissionMayExist = false;\n' + js + '\nreturn providerSubmissionMayExist')(...Object.values(escopo))
    assert.equal(enviado, false, 'folha antecipada não confirma envio do filme nem impede estorno')
    assert.equal(cedo2712.pedidas, pedidos.length); assert.deepEqual(guardadas.map(([k]) => k), pedidos.map((p) => chaveDaFolha(p))); return pedidos
  }
  // o mesmo pedido do bloco da folha, campo a campo e na mesma ordem: é por ele que a folha é achada depois
  assert.equal(JSON.stringify(roda()), JSON.stringify([101, 102].map((k, i) => ({ scenePrompt: `${['Orin', 'the kite'][i]} | look | sem-nome | look · roteiro+ideia`, styleSuffix: '', seed: 1000 + 7919 * k, pollWindowMs: 15000, aspect: '9:16' }))))
  const comPessoa = [{ ...F('Orin', true), tipo: 'humano' }, F('the kite')]
  for (const duration of [15, 30]) {
    assert.equal(roda({ escopo: { modo2812: 'vale', duration } }, comPessoa).length, 0, 'espera o elenco antes de pedir folhas')
    assert.equal(roda({ escopo: { modo2812: 'observa', duration } }, comPessoa).length, 2)
  }
  assert.equal(roda({ escopo: { modo2812: 'vale', duration: 30, viaMultiBloco0612: { ativa: false } } }, comPessoa).length, 2)
  assert.equal(roda({ escopo: { modo2812: 'vale', falantes2412: comPessoa } }, comPessoa).length, 2)
  assert.equal(roda({ casa: false, escopo: { contaDaCasaNoEnsaio2412: true } }).length, 0)
  assert.equal(roda({ casa: false, escopo: { contaDaCasaNoEnsaio2412: true, faladoPedido2511: true } }).length, 2)
  for (const porta0212 of [null, 'gratis_repetido', 'pago']) {
    assert.equal(roda({ escopo: { kling4TrialCandidate: true, verbatimDoCliente2011: true, casaExata0212: false, porta0212 } }).length, porta0212 === 'pago' ? 2 : 0)
  }
  // o que não gera folha, ou já tem uma: nada é pedido
  for (const [nome, m] of Object.entries({ 'outra conta': { casa: false }, 'só a chave da folha': { chaves: ['folha'] }, 'só esta chave': { chaves: ['cedo'] }, ensaio: { dry_run: true }, ...Object.fromEntries(Object.entries({ bancoProvaStills: true, hollywoodPath: true, wantsSora: true, CINEMATIC_ANCHOR_ENABLED: false, personagem: { ativo: false }, qualidadeFilme: { gerarFolha: false }, estrelaAtiva: true, qualidadeHerdada: {}, privatePair: {}, romanceAdulto: { ativo: true } }).map(([k, v]) => [k, { escopo: { [k]: v } }])) })) assert.equal(roda(m).length, 0, nome)
  assert.deepEqual(roda({ escopo: { portaCartoon0612: { usarFolhaPronta: true, urlFolhaPronta: img('pronta') } } }).map((p) => p.scenePrompt.split(' |')[0]), ['the kite'], 'o personagem do desenho já tem a folha dele'); assert.equal(roda({ escopo: { portaCartoon0612: { usarFolhaPronta: true, urlFolhaPronta: null } } }).length, 2)
  // o rosto do episódio anterior já existe; e a semente das outras continua a do lugar delas no elenco
  assert.deepEqual(roda({ escopo: { herancaPersonagem0612: { referencias: [{ nome: 'ORIN', url: img('ep1') }] } } }).map((p) => [p.scenePrompt.split(' |')[0], p.seed]), [['the kite', 1000 + 7919 * 102]]); assert.equal(roda({}, []).length, 0)
}
// ═══ B ═══ o gerador de imagem deste filme
async function B1(rota = lf(ROTA)) {
  const js = trecho(rota, '    const folhasCedo2712 = ', '    // O que muda no TEXTO da ficha')
  const monta = (gerar) => { const pedidos = [], r = new Function('novoCadernoDeFolhas', 'chaveDaFolha', 'gerarStillOuRetrato2612', 'casaExata0212', `${js}; return { pede: generateCinematicSceneStill, caderno: folhasCedo2712, cedo2712 }`)(novoCadernoDeFolhas, chaveDaFolha, async (p) => { pedidos.push(p); return gerar(pedidos.length) }, true); return { ...r, pedidos } }
  const P = (x = {}) => ({ scenePrompt: 'Orin', styleSuffix: '', seed: 7, pollWindowMs: 15000, aspect: '9:16', ...x })
  const m = monta((n) => img('n' + n)); m.caderno.guardar(chaveDaFolha(P()), m.pede(P())); assert.deepEqual(m.pedidos, [{ ...P(), casa2612: true }]); assert.equal(m.cedo2712.usadas, 0)
  assert.equal(await m.pede(P()), img('n1')); assert.deepEqual([m.pedidos.length, m.cedo2712.usadas], [1, 1], 'a mesma folha não é paga duas vezes'); assert.equal(await m.pede(P()), img('n2'), 'uma vez só')
  const outra = monta((n) => img('n' + n)); outra.caderno.guardar(chaveDaFolha(P()), outra.pede(P())); for (const x of [{ scenePrompt: 'Orin.' }, { seed: 8 }, { aspect: '16:9' }]) assert.notEqual(await outra.pede(P(x)), img('n1')); assert.equal(outra.cedo2712.usadas, 0, 'mudou uma letra: é outra folha')
  for (const falha of [() => null, () => { throw new Error('fora do ar') }]) { const x = monta((n) => (n === 1 ? falha() : img('n' + n))); x.caderno.guardar(chaveDaFolha(P()), x.pede(P())); assert.equal(await x.pede(P()), img('n2'), 'a que falhou é pedida de novo'); assert.deepEqual([x.pedidos.length, x.cedo2712.usadas, x.cedo2712.nulas], [2, 0, 1]) }
}

// ═══ H ═══ o filme inteiro
const NADIA15 = { ...CURTA, falas: ['Nadia, the driver, leaves the terminal every night with one empty seat.', 'Nadia checks it twice, and it is always warm.', 'Then the bell rings once, and Nadia looks back at the door.'] }
const ORIN15 = { ...ORIN, falas: [...ORIN.falas.slice(0, 2), 'When the sky clears, the kite lands softly beside Orin.'], visuais: [ORIN.visuais[0], ORIN.visuais[2], ORIN.visuais.at(-1)] }
const URSO = { le: (a) => ({ medium: '3d_animation', who: B(/kite/.test(a) ? 'thing' : 'bear') }), olha: () => ({ medium: '3d_animation', people_visible: 0, figures: [B('bear'), B('thing')] }) }, MOCA = { le: () => ({ who: G('female', 'middle_aged') }) }
const RETRATO = /Character reference sheet|tudio photograph of (?:one )?real/, nome = (u) => /media\/(.+)\.png/.exec(u ?? '')?.[1] ?? null, corpo = (q) => (typeof q.corpo === 'string' ? JSON.parse(q.corpo) : q.corpo)
const filme = async (h, { aRota, chaves = {}, corpo: c = {}, ...x } = {}) => { const k = chave(chaves), r = await filmar(h, { corpo: { duration: 15, ...c }, source: (rel, t) => (rel === ROTA && aRota ? aRota : k(rel, t)), ...x }), L = r.r.mundo.registro, posta = (re) => L.map((q, i) => (q.tipo === 'rede' && q.metodo === 'POST' && re.test(q.url) ? i : -1)).filter((i) => i >= 0)
  const imagens = posta(/queue\.fal\.run\/fal-ai\/(?:flux|nano)/), folha = imagens.filter((i) => RETRATO.test(corpo(L[i]).prompt)), conta = puro(r.r.evento('cinematic_dispatch_result').at(-1)?.fotos_com_ficha ?? null)
  return { ...r, L, folha, fotos: imagens.filter((i) => !folha.includes(i)), vozes: L.map((q, i) => (q.tipo === 'voz' ? i : -1)).filter((i) => i >= 0), pedeVoz: posta(/-tts/)[0], julga: L.findIndex((q) => q.tipo === 'ia' && /inspect ONE still|You check ONE still/.test(JSON.stringify(q.corpo?.messages ?? ''))), cedo: conta?.folhas_cedo ?? null, conta: conta && (({ folhas_cedo: _f, ...resto }) => resto)(conta), telas: r.r.evento('cinematic_still_critic').map((e) => [e.cena, e.estado_final, nome(e.url_final), e.motivo ?? null]), motor: posta(/google\/gemini-omni|\/kling\/v4|seedance/).map((i) => ({ url: L[i].url, corpo: corpo(L[i]) })) } }
/** Tudo o que o filme é, menos a hora em que cada coisa foi pedida. */
const doFilme = (x) => puro([x.motor, x.conta, x.telas.map(String).sort(), x.refs, x.r.json.elenco_trava, x.r.json.voiceover_script, x.r.json.speed ?? null, x.r.credito])
const H = {
  // A voz de ambos fecha antes do alinhamento. Com a chave cedo, já está em andamento na tradução.
  async igual(aRota) {
    const marca = (aRota ?? lf(ROTA)).replace("tempos2912.fim('traducao')", "console.log('voz antecipada', !!falaAoLado2712); tempos2912.fim('traducao')")
    const x = await filme(NADIA15, { aRota: marca, ...MOCA }), y = await filme(NADIA15, { aRota: marca, chaves: { cedo: 'off' }, ...MOCA }), plano = (q) => q.L.findIndex((r) => r.tipo === 'ia' && !/return its CAST/.test(JSON.stringify(r.corpo?.messages ?? '')))
    assert.deepEqual([x,y].map(v => v.L.find(q => q.texto?.startsWith('voz antecipada'))?.texto), ['voz antecipada true','voz antecipada false'])
    assert.deepEqual(doFilme(x), doFilme(y)); assert.deepEqual(x.pedidos.map((p) => [p.nome, p.prompt]).sort(), y.pedidos.map((p) => [p.nome, p.prompt]).sort(), 'as mesmas imagens'); assert.deepEqual([x.cedo, y.cedo], [{ pedidas: 1, usadas: 1, nulas: 0 }, null])
    assert.ok(x.folha[0] < plano(x) || x.folha[0] < x.fotos[0] - 5, 'a folha é pedida antes do planejamento: ' + [x.folha, plano(x), x.fotos]); assert.ok(x.folha[0] < y.folha[0]); assert.deepEqual([x.vozes.length, y.vozes.length], [1, 1], 'uma gravação da voz'); assert.ok(x.pedeVoz < x.fotos.at(-1) + 3 && x.pedeVoz < x.julga && y.pedeVoz < y.julga, 'a voz não espera as fotos: ' + [x.pedeVoz, x.julga, y.pedeVoz, y.julga])
  },
  // o plano mudou a ficha da pipa: a folha adiantada dela não entra no filme nem na tela, e a do urso é aproveitada
  async mudou(aRota) {
    const x = await filme(ORIN15, { aRota, ...URSO }), y = await filme(ORIN15, { chaves: { cedo: 'off' }, ...URSO }), semVez = (q) => JSON.parse(JSON.stringify(doFilme(q)).replace(/(folha-kite)-\d/g, '$1')), [antes, depois] = x.pedidos.filter((p) => /^folha-kite/.test(p.nome)), [deHoje] = y.pedidos.filter((p) => /^folha-kite/.test(p.nome))
    assert.deepEqual(x.cedo, { pedidas: 2, usadas: 1, nulas: 0 }); assert.notEqual(antes.prompt, depois.prompt); assert.equal(depois.prompt, deHoje.prompt, 'a que entra é a que seria pedida'); assert.deepEqual(semVez(x), semVez(y)); assert.ok(!JSON.stringify([x.motor, x.telas, x.refs, x.r.json]).includes('folha-kite-1'), 'a trocada não aparece em lugar nenhum')
  },
  // a folha adiantada falhou no fornecedor: é pedida de novo, e o filme sai com ela
  async falhou(aRota) {
    let n = 0; const x = await filme(NADIA15, { aRota, ...MOCA, quebra: (p) => RETRATO.test(p) && ++n === 1 }); assert.deepEqual(x.de('folha'), ['folha-nadia-1', 'folha-nadia-2']); assert.deepEqual(x.cedo, { pedidas: 1, usadas: 0, nulas: 1 }, 'a que voltou vazia não conta como usada'); assert.deepEqual([x.refs, x.motor[0].corpo.image_urls], [[['Nadia', 'folha-nadia-2']], [img('folha-nadia-2')]])
  },
  // a fala não coube e o filme para antes das fotos: o crédito volta inteiro, como antes. A folha adiantada não conta como envio do filme
  async parou(aRota) {
    const script = NADIA15.falas.map((x, i) => `${['HOOK (0-4s)', 'MICRO REWARD 1', 'PAYOFF'][i]}: [Pexels: ${NADIA15.visuais[i]}] ${x}`).join('\n\n')
    const pede = (cedo) => { const k = chave({ cedo }); return pedirFilme({ source: (rel, t) => (rel === ROTA && aRota ? aRota : k(rel, t)), email: 'a@example.org', script, idea: NADIA15.ideia, segundosDaVoz: 24, corpo: { voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, script_mode: 'verbatim' }, iaAntes: (t) => (/return its CAST/.test(t) ? JSON.stringify({ ...NADIA15.elenco, places_and_orgs: [] }) : /You look at ONE picture of a character/.test(t) ? lida({}) : null) }) }
    const [x, y] = [await pede('public'), await pede('off')], fora = (r) => r.mundo.registro.filter((q) => q.tipo === 'rede' && q.metodo === 'POST' && /queue\.fal\.run/.test(q.url)).map((q) => RETRATO.test(corpo(q).prompt))
    assert.deepEqual([x.status, x.json.reason, x.credito, x.saldo, x.claim.map((c) => c.metadata.status)], [y.status, y.json.reason, y.credito, y.saldo, y.claim.map((c) => c.metadata.status)]); assert.deepEqual([x.status, x.json.reason, x.json.refunded, x.credito.reduce((a, b) => a + b, 0)], [422, 'narration_over_short_clip', true, 0]); assert.deepEqual([fora(x), fora(y)], [[], []])
  },
  // a voz com a velocidade ajustada para caber: a mesma medida, uma gravação só, e o mesmo resultado. Sem voz, o filme segue o caminho de antes
  async voz(aRota) {
    const LONGA = { ...NADIA15, falas: ['Nadia, the driver, leaves the old terminal every single night with one empty seat behind her.', 'Nadia checks it twice before the bridge, and somehow it is always warm.', 'Then the bell rings once, and Nadia slowly looks back at the open door.'] }
    for (const segundosDaVoz of [15.9, 17.5, 9]) { const [x, y] = [await filme(LONGA, { aRota, segundosDaVoz, ...MOCA }), await filme(LONGA, { chaves: { cedo: 'off' }, segundosDaVoz, ...MOCA })]; assert.deepEqual(doFilme(x), doFilme(y), segundosDaVoz + ' s'); assert.deepEqual(x.vozes.map((i) => puro(x.L[i].corpo)), y.vozes.map((i) => puro(y.L[i].corpo)), segundosDaVoz + ' s: as mesmas gravações') }
  },
  // o cliente, com a chave na casa: o filme de antes, na mesma ordem
  async cliente(aRota) {
    const fechada = Object.fromEntries(['retrato', 'folha', 'blocos', 'curto', 'cedo', 'conferente', 'texto'].map((k) => [k, 'off'])), casa = Object.fromEntries(Object.keys(fechada).map((k) => [k, 'casa'])), tudo = (x) => x.L.map((q) => [q.tipo, q.url ?? '', q.tipo === 'rede' && q.metodo === 'POST' ? corpo(q) : '']).map((q) => JSON.stringify(q).replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, 'ID').replace(/\d{13}/g, 'T').replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, 'D'))
    for (const [h, m] of [[NADIA15, MOCA], [ORIN15, URSO]]) { const [x, y] = [await filme(h, { aRota, chaves: casa, ...m }), await filme(h, { chaves: fechada, ...m })]; assert.deepEqual(doFilme(x), doFilme(y)); assert.equal(x.cedo, null); assert.deepEqual(tudo(x), tudo(y), 'nem a ordem muda') }
  },
}

const PARTES = { A, B: B1 }
if (!process.env.SO_ROTA) { for (const [n, p] of Object.entries(PARTES)) { try { await p() } catch (e) { e.message = `[${n}] ${e.message}`; throw e } } console.log('ok: as partes') }
if (!process.env.SEM_ROTA && !process.env.SO_MUT) for (const [n, p] of Object.entries(H)) { if (process.env.SO_CENA && !process.env.SO_CENA.split(',').includes(n)) continue; await p(); console.log('ok: o filme inteiro · ' + n) }

// ═══ M ═══
const muda = (parte, de, para) => { const t = lf(ROTA); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 90)); return [parte, t.replace(de, () => para), de] }, CONDICAO = "fotoComFichaLigada2612('folha', casa2612) && body.dry_run !== true && !bancoProvaStills && !hollywoodPath && !wantsSora && CINEMATIC_ANCHOR_ENABLED &&\n      personagem.ativo && qualidadeFilme.gerarFolha && !estrelaAtiva && !qualidadeHerdada && !privatePair && !romanceAdulto.ativo"
const PRONTA = 'pronta = (f: FichaDePersonagem) => (portaCartoon0612?.usarFolhaPronta && portaCartoon0612.urlFolhaPronta && f.protagonista) || herancaPersonagem0612?.referencias.some((r) => r.nome.toLowerCase() === f.nome.toLowerCase())'
const MUTANTES = process.env.SO_ROTA ? [] : [
  muda('A', 'cedo2712.pedidas++; folhasCedo2712?.guardar(', 'providerSubmissionMayExist = true; cedo2712.pedidas++; folhasCedo2712?.guardar('),
  muda('A', "mapaProva0201) && fotoComFichaLigada2612('cedo', casa2612) && ", 'mapaProva0201) && '), ...CONDICAO.split(/ &&\s+/).map((c) => muda('A', CONDICAO, CONDICAO.replace(c, () => 'true'))), muda('A', '!!contaDaCasaNoEnsaio2412 && (faladoPedido2511 ||', 'false && (faladoPedido2511 ||'), muda('A', '!!contaDaCasaNoEnsaio2412 && (faladoPedido2511 ||', '!!contaDaCasaNoEnsaio2412 && (true ||'),
  muda('A', ' && !esperarElenco2912)', ')'), muda('A', 'if (pronta(f)) return\n', '\n'), ...[[' && f.protagonista) ||', ') ||'], ['portaCartoon0612.urlFolhaPronta && f.pro', 'f.pro'], ['r.nome.toLowerCase() === f.nome.toLowerCase()', 'r.nome === f.nome']].map(([de, para]) => muda('A', PRONTA, PRONTA.replace(de, para))), muda('A', 'seed: (semente + 7_919 * (101 + i))', 'seed: (semente + 7_919 * (102 + i))'),
  muda('A', 'travarEstiloDoElenco(personagemElenco.elenco, styleAnchor, textoDoPedido(prompt, body.original_idea)).elenco.forEach((f, i) => {', 'personagemElenco.elenco.forEach((f, i) => {'),
  muda('B', 'if (!cedo) return agora()\n', 'return agora()\n'), muda('B', 'if (url) { cedo2712.usadas++; return url } cedo2712.nulas++; return agora() })', 'cedo2712.usadas++; return url })'), muda('B', 'if (url) { cedo2712.usadas++; return url } cedo2712.nulas++;', 'cedo2712.usadas++; if (url) return url;'), muda('B', 'cedo.catch(() => null).then(', 'cedo.then('), muda('B', 'folhasCedo2712?.tomar(chaveDaFolha(pedido))', "folhasCedo2712?.tomar(chaveDaFolha({ ...pedido, seed: 7 }))"),
], vivos = []
for (const [parte, t, de] of MUTANTES) { let caiu = false; try { await PARTES[parte](t) } catch { caiu = true } if (!caiu) vivos.push(`${parte}: ${de.slice(0, 90)}`) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
const DA_ROTA = [
  ['igual', "&& vozComFicha2912 && !falaAntes2612 && kling4TrialCandidate && scenes.length === 3", '&& false && kling4TrialCandidate && scenes.length === 3'], ['igual', 'if (typeof falaAoLado2712 !== \'undefined\' && falaAoLado2712) falaAntes2612 = await falaAoLado2712', 'if (false) falaAntes2612 = await falaAoLado2712'], ['voz', ' ? 1 : (seedanceShortFilm && verbatim && verbatimDoCliente2011 ? approvedShortPace({', ' ? 1 : (false ? approvedShortPace({'],
  ['parou', " && !(kling4TrialCandidate && verbatimDoCliente2011 && !casaExata0212 && (!porta0212 || porta0212 === 'gratis_repetido'))", ''], ['cliente', "fotoComFichaLigada2612('cedo', casa2612) && lerFolhas2612", 'true'], ['cliente', "fotoComFichaLigada2612('cedo', casa2612) && fotoComFichaLigada2612('folha', casa2612) && ", ''],
]
const [de0, ate0] = (process.env.SO_MUT ?? '0-99').split('-').map(Number), daRota = process.env.SEM_ROTA || process.env.SO_CENA ? [] : DA_ROTA.slice(de0, ate0 + 1), deles = []
for (const [parte, de, para] of daRota) { const t = lf(ROTA); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 90)); let caiu = false; try { await H[parte](t.replace(de, () => para)) } catch { caiu = true } if (!caiu) deles.push(`${parte}: ${de.slice(0, 90)}`) }
assert.deepEqual(deles, [], 'contraprova da rota sobreviveu')
console.log(`ok: a folha cedo (${MUTANTES.length + daRota.length} contraprovas)`)
