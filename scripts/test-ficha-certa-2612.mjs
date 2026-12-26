#!/usr/bin/env node
// KINEO-FICHA-CERTA-2612 — a ficha que o juiz do plano provou errada é corrigida antes das imagens. Histórias inventadas, sem rede, sem custo.
//   Q · de quem é a ficha apontada.  C · a ficha nova: a prova, a idade, o que fica e o que sai.  A · o passo inteiro: corrige, desfaz, ou deixa o filme de hoje.
//   J · com o juiz de verdade (respostas gravadas) e a troca de verdade da rota.  R · a rota.  M · contraprovas. Rodar: node scripts/test-ficha-certa-2612.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const MOD = 'lib/cinematic/fichaCerta2612.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), puro = (x) => JSON.parse(JSON.stringify(x))
const ficha = (nome, canonica, tipo = 'humano') => ({ nome, nucleo: nome, tipo, canonica, origem: 'deterministica', protagonista: true, genero: null })
const NINA = ficha('Nina', 'Nina, a woman in her early thirties with messy brown hair and freckles, wearing a green hoodie'), PAI = ficha('the father', 'the father, a man in his early thirties with curly black hair and dark eyes')
const PEDIDO = 'Nina, a teenage girl, gets a message at midnight. Her father waits in the kitchen.', FALAS = ['Nina cannot sleep.', 'The message says: look behind you.', 'Her father was waiting in the kitchen.']
const plano = (acao, f) => `Film visual medium: photorealistic. ${acao}. The same main character appears in this scene, consistent design: ${f.canonica}. no readable text.`
const PLANOS = [plano('Nina sits on her bed with a phone', NINA), plano('Nina reads a message in the dark', NINA), `${plano('Nina and her father stand in the kitchen', NINA)} Visible: ${PAI.canonica}.`]
const veredito = (o = {}) => ({ status: 'JUDGED', reprovado: true, falhas: ['a_ficha'], cenas: 3, ms: 10, defeitos: [1, 2].map((n) => `plano ${n} · ficha contradiz "a teenage girl": "Identity: ${NINA.canonica}"`), planos: [1, 2, 3].map((p) => ({ plano: p, a: p < 3 ? 'contradiz' : 'bate', b: 'nao', c: 'nao' })), ...o })
const bom = veredito({ reprovado: false, falhas: [], defeitos: [], planos: [1, 2, 3].map((p) => ({ plano: p, a: 'bate', b: 'nao', c: 'nao' })) })

async function suite(f = {}) {
  const load = createOfflineLoader({ globals: { AbortController, setTimeout, clearTimeout }, source: (rel, t) => (f[rel] ? f[rel](t.replace(/\r\n/g, '\n')) : t) }), F = load(MOD), trocar = load('lib/cinematic/juizFicha.ts').trocarFichaNoPrompt
  // Q
  const quem = (v, ps = PLANOS, el = [NINA, PAI]) => [...F.fichasReprovadas2612(v, ps, el)].map((x) => x.nome)
  assert.deepEqual(quem(veredito()), ['Nina']); assert.deepEqual(quem(bom), []); assert.deepEqual(quem(null), []); assert.deepEqual(quem(veredito({ status: 'UNVERIFIED' })), []); assert.deepEqual(quem(veredito({ falhas: ['d_sujeito'] })), []); assert.deepEqual(quem(veredito({ cenas: 4 })), [], 'o juiz leu outro número de planos')
  assert.deepEqual(quem(veredito({ defeitos: [`plano 3 · ficha contradiz "her father": "Visible: ${PAI.canonica}"`] })), ['the father'], 'dois no mesmo plano: só o citado'); assert.deepEqual(quem(veredito({ defeitos: ['plano 1 · ficha contradiz "x": "Cast: a man and a woman, both adults."'] })), [], 'ficha que não é do elenco'); assert.deepEqual(quem(veredito(), PLANOS, [{ ...NINA, origem: 'autor' }, PAI]), [], 'a ficha que a pessoa escreveu é dela')
  { const D = ficha('Nina', 'Nina, a woman in her early thirties, exactly as the author wrote'); assert.deepEqual(quem(veredito({ defeitos: [`plano 1 · ficha contradiz "x": "Identity: ${D.canonica}"`] }), [plano('Nina sits', D), PLANOS[1], PLANOS[2]], [D]), []) }
  // C
  const nova = (fi, who, proof, hist = `${PEDIDO} ${FALAS.join(' ')}`) => { const r = F.fichaCorrigida2612(fi, { who, proof }, hist); return r.canonica ?? r.recusa }
  assert.equal(nova(NINA, 'a teenage girl', 'a teenage girl'), 'Nina, a teenage girl with messy brown hair and freckles, wearing a green hoodie')
  assert.equal(nova(PAI, 'a man in his late forties', 'Her father waits'), 'the father, a man in his late forties with curly black hair and dark eyes')
  assert.equal(nova(ficha('Bo', 'Bo, a man in his thirties with a full beard and grey hair; origin: a Peruvian man'), 'a little boy of about seven', 'Bo is seven', 'Bo is seven and lives in Peru.'), 'Bo, a little boy of about seven; origin: a Peruvian man', 'a barba não vai para a criança')
  assert.equal(nova(ficha('Pip', 'Pip, a woman in her thirties with long red hair, wearing a coat'), 'a small blocky video game character', 'the last player in the game', 'Pip is the last player in the game.'), 'Pip, a small blocky video game character', 'o cabelo de gente não vai para o boneco')
  assert.equal(nova(ficha('Ana', 'Ana, a woman in her early thirties with dark eyes; appearance anchors: 25-30, long hair; origin: a Chilean woman'), 'an elderly woman', 'su abuela Ana', 'Vive con su abuela Ana en Chile.'), 'Ana, an elderly woman with dark eyes; origin: a Chilean woman', 'a âncora lida da imagem errada sai')
  assert.equal(nova(ficha('the man', 'a man in his thirties with a hat'), 'a middle-aged man', 'homem de meia-idade', 'Um homem de meia-idade espera.'), 'a middle-aged man with a hat', 'ficha sem o nome na frente')
  for (const [who, proof, x] of [[null, 'a teenage girl', 'sem_resposta'], ['a teenage girl', '', 'sem_resposta'], ['a teenage girl', 'she is fifteen years old', 'sem_prova'], ['Nina the girl', 'a teenage girl', 'formato'], ['a Nina', 'a teenage girl', 'formato'], ['the girl', 'a teenage girl', 'formato'], ['a sexy girl', 'a teenage girl', 'formato'], ['a girl called nina', 'a teenage girl', 'formato'], ['a girl who is ' + 'very '.repeat(15) + 'small', 'a teenage girl', 'formato'], ['a woman in her early thirties', 'a teenage girl', 'igual']]) assert.equal(nova(NINA, who, proof), x, String(who))
  assert.equal(nova(ficha('Tim', 'Tim, a young boy with blond hair'), 'a man in his forties', 'Tim'.padEnd(3), 'Tim waits.'), 'envelhece', 'criança nunca vira adulto')
  assert.notEqual(nova(ficha('Tim', 'Tim, a young boy with blond hair'), 'a small brown bear', 'Tim the bear', 'Tim the bear waits.'), 'envelhece')
  // A
  const responde = (characters, o = {}) => async () => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify({ characters }) } }] }), text: async () => '', ...o }), certo = [{ number: 1, who: 'a teenage girl', proof: 'a teenage girl' }]
  const age = async (o = {}) => { const lidos = []; const r = await F.agirNaFicha2612({ veredito: veredito(), prompts: PLANOS, elenco: [NINA, PAI], pedido: PEDIDO, falas: FALAS, trocar, modo: 'public', julgar: async (ps) => { lidos.push(ps); return bom }, opts: { apiKey: 'k', fetchImpl: responde(certo) }, ...o }); return { r: r && puro(r), lidos } }
  { const { r, lidos } = await age(); assert.equal(r.relato.acao, 'corrigiu'); assert.equal(lidos.length, 1, 'uma releitura só'); assert.deepEqual(puro(lidos[0]), r.prompts)
    for (const p of r.prompts) { assert.ok(p.includes('Nina, a teenage girl with messy brown hair'), 'todos os planos, não só os apontados'); assert.ok(!/early thirties with messy/.test(p)) }
    assert.ok(r.prompts[2].includes(PAI.canonica), 'o outro personagem não muda'); assert.equal(r.elenco[0].canonica, 'Nina, a teenage girl with messy brown hair and freckles, wearing a green hoodie'); assert.equal(r.elenco[1].canonica, PAI.canonica); assert.equal(r.elenco[0].tipo, 'humano'); assert.equal(r.veredito.reprovado, false)
    assert.ok(!/Nina|teenage|kitchen/.test(JSON.stringify(r.relato)), 'o evento não leva texto') }
  { const { r } = await age({ julgar: async () => veredito({ defeitos: [1, 2, 3].map((n) => `plano ${n} · ficha contradiz "x": "y"`) }) }); assert.equal(r.relato.acao, 'desfez'); assert.deepEqual(r.prompts, PLANOS); assert.equal(r.elenco[0].canonica, NINA.canonica) }
  for (const j of [async () => null, async () => { throw new Error('rede') }, async () => ({ status: 'UNVERIFIED', falhas: [], defeitos: [] })]) { const { r } = await age({ julgar: j }); assert.equal(r.relato.acao, 'corrigiu', 'sem releitura, a prova está no texto da pessoa'); assert.equal(r.veredito, null, 'o veredito era de outro texto') }
  for (const fetchImpl of [responde([]), responde([{ number: 1, who: null, proof: null }]), responde([{ number: 1, who: 'a teenage girl', proof: 'invented words here' }]), responde(certo, { ok: false, status: 500 }), async () => { throw new Error('rede') }]) { const { r, lidos } = await age({ opts: { apiKey: 'k', fetchImpl } }); assert.equal(r.relato.acao, 'nada'); assert.deepEqual(r.prompts, PLANOS); assert.equal(lidos.length, 0, 'sem correção, sem releitura') }
  { const { r } = await age({ opts: { apiKey: 'k', fetchImpl: responde([{ number: 1, who: 'a small wooden puppet', proof: 'Nina' }]) } }); assert.equal(r.elenco[0].tipo, 'criatura', 'boneco não ganha folha de gente') }
  assert.equal((await age({ veredito: bom })).r, null); assert.equal((await age({ veredito: null })).r, null); assert.equal((await age({ modo: 'off' })).r, null)
  { let corpo = null, vezes = 0; await age({ opts: { apiKey: 'k', fetchImpl: async (u, i) => { corpo = JSON.parse(i.body); vezes++; return responde(certo)() } } }); assert.equal(vezes, 1, 'uma pergunta só'); assert.match(corpo.model, /luna/); const t = JSON.stringify(corpo.messages); assert.ok(t.includes(PEDIDO) && t.includes('Nina: our guess: a woman in her early thirties') && !t.includes('the father: our guess')) }
  { const b = { tipo: 'ficha', pedido: PEDIDO, falas: FALAS, fichas: [{ nome: NINA.nome, canonica: NINA.canonica }] }; assert.deepEqual(puro(F.lerPedidoDaFicha2612(b)), { pedido: PEDIDO, falas: FALAS, fichas: b.fichas }); for (const x of [null, { ...b, tipo: 'objeto' }, { ...b, pedido: '' }, { ...b, fichas: [] }, { ...b, fichas: [{ nome: 'x' }] }, { ...b, falas: 'x' }, { ...b, fichas: Array(5).fill(b.fichas[0]) }]) assert.equal(F.lerPedidoDaFicha2612(x), null) }
  // J — o juiz de verdade lê os planos e reprova; corrigido, a mesma pergunta aprova
  { const J = load('lib/juizDoPlano.ts'), linha = (n, sim) => ({ plano: n, ficha_no_texto: sim ? `Identity: ${NINA.canonica}` : '', historia_diz: sim ? 'a teenage girl' : '', a_ficha_contradiz: sim ? 'sim' : 'sem_ficha', b_nome_falso: 'nao', b_nome: '', c_criatura_no_lugar: 'nao', c_citacao: '' })
    const resto = { protagonista: 'Nina', d_sujeito: 'Nina', d_sujeito_e_pessoa: 'sim', d_sujeito_aparece: 'sim', e_promessa: '', e_final_entrega: 'nao_se_aplica', e_motivo: '' }, comId = PLANOS.map((p) => p.replace('The same main character appears in this scene, consistent design:', 'Identity:'))
    const v = J.vereditoDasRespostas({ caminho: 'kling4_gratis', engine: 'kling4', pedido: PEDIDO, verbatim: true, seconds: 15, cenas: comId.map((prompt, i) => ({ prompt, fala: FALAS[i] })) }, 'observe', { ...resto, planos: [linha(1, true), linha(2, true), linha(3, false)] })
    assert.deepEqual(puro(v.falhas), ['a_ficha']); const { r } = await age({ veredito: v, prompts: comId }); assert.equal(r.relato.acao, 'corrigiu'); assert.equal(r.relato.planos_antes, 2); assert.ok(r.prompts.every((p) => p.includes('Identity: Nina, a teenage girl'))) }
}
await suite()
// R
const r = lf(ROTA), pos = (s) => { assert.equal(r.split(s).length, 2, 'a rota perdeu: ' + s.slice(0, 80)); return r.indexOf(s) }
const passo = pos('const certa2612 = await agirNaFicha2612({ veredito: vFicha,'), blocos = pos('const certa2612 = await agirNaFicha2612({ veredito: vBlocos2612,'); pos("if (!kling4TrialCandidate && typeof agirNaFicha2612 === 'function' && FICHA_CERTA_NOS_BLOCOS_2612 === 'public' && viaMultiBloco0612.ativa && !qualidadeHerdada && personagem.ativo && !customLead && !estrelaFicha && !desenhoInfantil.ativo && !romanceAdulto.ativo && elencoDoAjuste.length > 0)"); assert.ok(pos('let vFicha = await esperarJuizDoPlano(') < passo && passo < pos('const fichaAntes = refazerPlanoDaFicha({'), 'depois do juiz de antes e antes do passo antigo')
assert.ok(passo < pos('const sceneStills: (string | null)[] =') && passo < r.indexOf('folhasAdiantadas3011.guardar('), 'antes da folha e das imagens'); assert.ok(blocos > passo && blocos < r.indexOf('const sceneStills: (string | null)[] ='), 'nos blocos, também antes das imagens'); assert.equal(r.split('elencoDoAjuste.splice(0, elencoDoAjuste.length, ...certa2612.elenco); if (qualitySnapshot) qualitySnapshot.characters = snapshotCast([...elencoDoAjuste], customLead)').length, 3); pos("personagem.ativo && !customLead && !estrelaFicha && !desenhoInfantil.ativo && !romanceAdulto.ativo) {\n          const certa2612"); pos('vFicha = certa2612.veredito; envioAntes1311 = envioDoJuiz2612(classicScenePrompts)')
assert.ok(lf('app/api/events/route.ts').includes("'ficha_certa_2612',"), 'só o servidor escreve o evento')
{ const s = lf('app/api/admin/sonda-elenco/route.ts'); assert.ok(s.indexOf('contaDaCasaExata(user.email)') > 0 && s.indexOf('contaDaCasaExata(user.email)') < s.indexOf('lerPedidoDaFicha2612(corpo)'), 'a sonda é só da casa'); assert.ok(s.includes('if (!medida && !objeto && !ficha && !pedido) return') && s.indexOf('lerPedidoDaFicha2612(corpo)') < s.indexOf("erro: 'pedido_invalido'"), 'e o pedido da ficha chega nela') }
// M
const muda = (a, b) => { assert.equal(lf(MOD).split(a).length, 2, 'alvo único: ' + a.slice(0, 80)); return { [MOD]: (t) => t.replace(a, () => b) } }
const MUTANTES = [
  muda(" || f.origem === 'autor'", ''), muda(' || /exactly as the author wrote/i.test(f.canonica)', ''), muda("(a.modo ?? FICHA_CERTA_2612) !== 'public'", "FICHA_CERTA_2612 === 'nunca'"), muda("|| !v.falhas.includes('a_ficha') || v.cenas !== prompts.length", "|| !v.falhas.includes('a_ficha')"), muda("!v.falhas.includes('a_ficha') || v.cenas", 'v.cenas'), muda("      return citada.some(", '      return true || citada.some('),
  muda("if (!citacaoNoTexto(prova, historia)) return nao('sem_prova')", ''), muda("return nao('envelhece')", 'void 0'), muda("return nao('igual')", 'void 0'), muda(' || PROIBIDO.test(quem)', ''), muda(" || quem.split(' ').length > 16", ''), muda(".replace(/;\\s*appearance anchors:[^;]*/gi, '')", ''), muda('CRIANCA.test(quem) && SO_DE_ADULTO.test(semAncora) ?', 'false ?'), muda('const fica = !mesmaEspecie ?', 'const fica = false ?'),
  muda('contradizem(depois) <= contradizem(antes)', 'true'), muda('if (prompts.every((p, i) => p === a.prompts[i])) return igual', ''), muda("f.tipo === 'humano' ? 'criatura' as const : f.tipo", 'f.tipo'), muda("veredito: depois?.status === 'JUDGED' ? depois : null", 'veredito: a.veredito'), muda('catch { depois = null }', 'finally {}'),
]
const vivos = []
for (const [i, m] of MUTANTES.entries()) { let caiu = false; try { await suite(m) } catch { caiu = true } if (!caiu) vivos.push(i) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: ficha certa (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
