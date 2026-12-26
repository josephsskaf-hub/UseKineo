// LEITURAS-DE-JANEIRO-2612 — quem escreve as cenas, quem julga a imagem e quem lê o elenco passam ao modelo que fica depois de 14/01/2027, cada um atrás da sua chave.
// Desligada = o pedido de hoje, letra por letra. Ligada = as mesmas mensagens, a mesma imagem e o mesmo formato de resposta. A medida só vale para a casa. Sem rede e sem banco.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const CHAVE = 'lib/leiturasDeJaneiro2612.ts', CRITICO = 'lib/cinematic/criticoStill.ts', ELENCO = 'lib/cinematic/elencoSemantico.ts', MEDIR = 'lib/cinematic/medirLeituras2612.ts', REDE = 'lib/redeNoFetch2512.ts', MEDIDOR = 'lib/medidor2612.ts', ROTA = 'app/api/generate-video-cinematic/route.ts', SONDA = 'app/api/admin/sonda-elenco/route.ts', CUSTO = 'lib/kling4PlanoDaFala1911.ts'
const OPENAI = 'https://api.openai.com/v1/chat/completions', FAL = 'https://fal.run/openrouter/router/openai/v1/chat/completions'
const json = (status, corpo) => new Response(JSON.stringify(corpo), { status }), diz = (o, model = 'gpt-4o-mini-2024-07-18') => json(200, { model, choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(o) } }], usage: { prompt_tokens: 1_000_000, completion_tokens: 1_000_000 } })
const zerada = () => json(429, { error: { message: 'You have no credits remaining.', code: 'insufficient_quota' } })
const GENTE = { protagonist: { name: null, role_text: 'baker', role_en: 'baker', kind: 'human', species: 'baker', species_en: 'baker', appearance_from_text: '', appearance_en: '', gender_if_stated: null, age_text: null, on_screen: true }, supporting: [], places_and_orgs: [] }
const VISTO = { seen: 'a baker', medium: 'photo', people_visible: 1, anatomy_defect: false, garbled_text: false, artifact: false, subject_kind_ok: true, era_violation: false, origin_mismatch: false, reason: '' }
const CENA = { indice: 0, url: 'https://x.test/a.jpg', prompt: 'A baker at the door.', mostra: 'A baker at the door.', fala: 'A shy baker opens the door.', seed: 1 }, TEXTO = 'A shy baker finds a key in the basket.'
const FALAS = ['Every night, a shy baker leaves a loaf of bread outside his door.', 'One morning, he finds an old iron key inside the empty basket.', 'The key opens a hidden pantry full of rare spices behind his oven.']
const ROTEIRO = `HOOK: [Pexels: bread basket] ${FALAS[0]}\n\nMICRO REWARD 1: [Pexels: old key] ${FALAS[1]}\n\nPAYOFF: [Pexels: pantry shelves] ${FALAS[2]}`
const FORTES = ['Wide shot. A shy baker sets a loaf into a basket under moonlight.', 'Medium shot. The baker lifts an old iron key out of the basket at sunrise.', 'Wide shot. The baker turns the key and a hidden pantry opens behind his oven.']
const igual = (a, b, o) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b, o)

async function suite(f = {}, comRota = true) {
  const fonte = (x = {}) => (r, t) => { const y = f[r] ?? t.replace(/\r\n/g, '\n'); return x[r] ? x[r](y) : y }
  const mundo = (x) => createOfflineLoader({ source: fonte(x), env: { OPENAI_API_KEY: 'k', FAL_KEY: 'a:b', NEXT_PUBLIC_SUPABASE_URL: 'https://casa.supabase.co' }, globals: { Response, Headers, setTimeout, clearTimeout, AbortController, AbortSignal, URL }, mocks: { '@/lib/serverEvents': { writeServerEvent: async () => true } } })
  const liga = (qual, quem = 'luna') => ({ [CHAVE]: (t) => { const a = `  ${qual}: 'off',`; assert.equal(t.split(a).length, 2, 'chave ' + qual); return t.replace(a, `  ${qual}: '${quem}',`) } })
  const ouvir = async (L, qual, medir) => { const v = [], fetchImpl = async (u, i) => { v.push(JSON.parse(i.body)); return diz(qual === 'elenco' ? GENTE : VISTO) }
    const r = qual === 'elenco' ? await L(ELENCO).pedirElencoSemantico(TEXTO, { fetchImpl, medir }) : await L(CRITICO).chamarCritico(CENA, CENA.url, { timeoutMs: 5000, fetchImpl, medir }); return { v, r } }
  // 1. desligadas de fábrica
  igual(mundo()(CHAVE).LEITURAS_DE_JANEIRO_2612, { cena: 'off', critico: 'off', elenco: 'off' })
  { const P = mundo()(CHAVE), c = { model: 'gpt-4o', temperature: 0.6 }; for (const q of ['cena', 'critico', 'elenco']) for (const m of [undefined, null, '', 'gpt-4o', 'constructor', 'hoje', {}, 1]) assert.equal(P.pedidoDaLeitura2612(q, c, m), c, 'sem troca é o próprio objeto') }
  for (const [qual, teto] of [['critico', 320], ['elenco', 700]]) {
    const hoje = await ouvir(mundo(), qual), [a] = hoje.v
    igual([hoje.v.length, a.model, a.temperature, a.max_tokens, a.response_format, 'reasoning_effort' in a], [1, 'gpt-4o-mini', 0, teto, { type: 'json_object' }, false], qual)
    // 2. ligada, ou só medida: outro modelo, o MESMO texto, a mesma imagem e o mesmo formato; a resposta é lida igual
    for (const [L, medir] of [[mundo(liga(qual)), undefined], [mundo(), 'luna']]) {
      const { v: [b], r } = await ouvir(L, qual, medir); igual(b, { model: 'gpt-6-luna', response_format: a.response_format, messages: a.messages, reasoning_effort: 'none', max_completion_tokens: teto }, qual)
      const { custoUsd: x, ms: m1, ...limpo } = r, { custoUsd: y, ms: m2, ...deHoje } = hoje.r; igual(limpo, JSON.parse(JSON.stringify(deHoje)), qual)
      if (qual === 'critico') igual([Math.round(x * 100) / 100, Math.round(y * 100) / 100], [0.6, 0.75], 'o custo é o do modelo que respondeu') }
    { const { v: [b] } = await ouvir(mundo(), qual, 'luna-low'); igual([b.model, b.reasoning_effort, b.max_completion_tokens], ['gpt-6-luna', 'low', 4000], 'pensando, o teto ganha folga') }
    // 3. a chave de uma não mexe na outra
    { const outra = qual === 'critico' ? 'elenco' : 'critico', { v: [b] } = await ouvir(mundo(liga(outra)), qual); igual(b, JSON.parse(JSON.stringify(a)), 'só a chave dela') }
  }
  // o relatório do crítico diz quem julgou
  for (const [x, modelo] of [[undefined, 'gpt-4o-mini'], [liga('critico'), 'gpt-6-luna']]) assert.equal(mundo(x)(CHAVE).modeloDaLeitura2612('critico', 'gpt-4o-mini'), modelo)
  igual(mundo()(CUSTO).custoDoUso([{ model: 'gpt-6-luna', usage: { prompt_tokens: 1_000_000, completion_tokens: 1_000_000 } }]), { usd: 0.6, tokens_entrada: 1_000_000, tokens_saida: 1_000_000, sem_usage: 0 })
  // 4. a conta sem crédito: a leitura no modelo novo também vai à fal, antes e depois do desligamento; outro erro volta como veio
  { const PEDIDO = { model: 'gpt-6-luna', max_completion_tokens: 9, messages: [{ role: 'user', content: 'x' }] }, abre = (r) => { const v = []; return { v, rede: mundo()(REDE).comRede2512(async (u, i) => { v.push([u, i?.body ? JSON.parse(i.body).model : null]); return u === FAL ? diz({ ok: true }) : r(v.length) }) } }
    { const c = abre(zerada); assert.equal((await c.rede(OPENAI, { method: 'POST', body: JSON.stringify(PEDIDO) })).status, 200); igual(c.v, [[OPENAI, 'gpt-6-luna'], [FAL, 'openai/gpt-6-luna']]) }
    { const c = abre(() => json(400, { error: { message: 'bad image' } })); assert.equal((await c.rede(OPENAI, { method: 'POST', body: JSON.stringify(PEDIDO) })).status, 400); assert.equal(c.v.length, 1) }
    { const c = abre((n) => (n === 1 ? json(404, { error: { code: 'model_not_found', message: 'The model has been deprecated' } }) : zerada())); assert.equal((await c.rede(OPENAI, { method: 'POST', body: JSON.stringify({ ...PEDIDO, model: 'gpt-4o-mini' }) })).status, 200); igual(c.v, [[OPENAI, 'gpt-4o-mini'], [OPENAI, 'gpt-6-luna'], [FAL, 'openai/gpt-6-luna']]) }
    // o substituto recusa o campo do raciocínio e o pedido simples encontra a conta zerada: a fal recebe o simples
    { const v = [], rede = mundo()(REDE).comRede2512(async (u, i) => { v.push([u, JSON.parse(i.body)]); return u === FAL ? diz({ ok: true }) : v.length === 1 ? json(404, { error: { code: 'model_not_found', message: 'The model has been deprecated' } }) : v.length === 2 ? json(400, { error: { message: 'Unsupported value: reasoning_effort' } }) : zerada() })
      assert.equal((await rede(OPENAI, { method: 'POST', body: JSON.stringify({ model: 'gpt-4o-mini', max_tokens: 9, messages: [] }) })).status, 200); igual(v.map(([u, c]) => [u, c.model, c.reasoning_effort ?? null, c.max_completion_tokens ?? null]), [[OPENAI, 'gpt-4o-mini', null, null], [OPENAI, 'gpt-6-luna', 'none', 9], [OPENAI, 'gpt-6-luna', null, 4000], [FAL, 'openai/gpt-6-luna', null, 4000]]) }
    { const c = abre(() => json(500, {})); await c.rede(OPENAI, { method: 'POST', body: JSON.stringify({ ...PEDIDO, model: 'gpt-6.1-sol' }) }); assert.equal(c.v.length, 1, 'quem não é substituto passa direto') } }
  // 5. a sonda: só imagem do nosso balde, só os modelos da lista
  { const { lerPedidoDaMedida2612: ler, medirLeitura2612: medir } = mundo()(MEDIR), NOSSA = 'https://casa.supabase.co/storage/v1/object/public/a/b.jpg', C = { tipo: 'medir', leitura: 'critico', medir: 'luna', imagem: NOSSA, mostra: 'A baker.', fala: 'A baker.' }, E = { tipo: 'medir', leitura: 'elenco', medir: 'hoje', texto: TEXTO }
    igual(ler(C), { medir: 'luna', leitura: 'critico', imagem: NOSSA, mostra: 'A baker.', fala: 'A baker.' }); igual(ler(E), { medir: 'hoje', leitura: 'elenco', texto: TEXTO }); igual(ler({ ...C, referencia: { url: NOSSA, descricao: 'a baker' } }).referencia, { url: NOSSA, descricao: 'a baker' })
    for (const x of [null, {}, { ...C, tipo: 'onde' }, { ...C, medir: undefined }, { ...C, medir: 'gpt-4o' }, { ...C, imagem: 'https://outro.supabase.co/storage/v1/object/public/a.jpg' }, { ...C, imagem: 'https://casa.supabase.co/auth/v1/x' }, { ...C, imagem: 'http://casa.supabase.co/storage/v1/object/public/a.jpg' }, { ...C, fala: '' }, { ...C, referencia: { url: 'https://x.test/a.jpg', descricao: 'a' } }, { ...E, texto: 'x'.repeat(4001) }, { ...E, leitura: 'cena' }]) assert.equal(ler(x), null, JSON.stringify(x)?.slice(0, 90))
    const e = await medir(ler(E), async () => diz(GENTE)), c = await medir(ler(C), async () => diz(VISTO, 'gpt-6-luna')); igual([e.quem, e.status, e.comparacao_vale, e.usos.length, e.usos[0].pedido, e.usos[0].respondeu, e.usos[0].tokens.prompt_tokens], ['hoje', 'ok', true, 1, 'gpt-4o-mini', 'gpt-4o-mini-2024-07-18', 1_000_000]); igual([c.quem, c.veredito, c.comparacao_vale, c.usos[0].pedido], ['luna', 'PASS', true, 'gpt-6-luna'])
    // respondeu outro modelo, ou a OpenAI recusou: a comparação não vale
    igual([(await medir(ler(E), async () => diz(GENTE, 'gpt-6-luna'))).comparacao_vale, (await medir(ler(C), async () => zerada())).comparacao_vale, (await medir(ler(C), async () => { throw new Error('sem rede') })).comparacao_vale], [false, false, false])
    // com a chave já ligada, 'hoje' continua sendo o de hoje
    { const L = mundo(liga('elenco')), r = await L(MEDIR).medirLeitura2612(ler(E), async () => diz(GENTE)); assert.equal(r.usos[0].pedido, 'gpt-4o-mini') }
    // 5b. o caminho da medida é o fetch de ANTES da rede: modelo desligado e conta zerada voltam como vieram, sem substituto e sem fal
    for (const falha of [() => json(404, { error: { code: 'model_not_found', message: 'The model has been deprecated' } }), zerada]) { const v = [], alvo = { fetch: async (u, i) => { v.push([u, JSON.parse(i.body).model]); return falha() } }, L = mundo(), R = L(REDE), M = L(MEDIDOR); assert.equal(R.fetchSemRede2612(alvo), alvo.fetch); R.ligarRedeNoFetch2512(alvo)
      const m = M.abrirMedidor2612('hoje', R.fetchSemRede2612(alvo)); await assert.rejects(() => m.criar({ model: 'gpt-4o' }, { timeout: 1000 })); igual(v, [[OPENAI, 'gpt-4o']], 'uma chamada, só na OpenAI'); assert.equal(m.relato().comparacao_vale, false) }
    { const M = mundo()(MEDIDOR); igual([['gpt-4o', 'gpt-4o'], ['gpt-4o', 'gpt-4o-2024-08-06'], ['gpt-4o', 'gpt-4o-mini-2024-07-18'], ['gpt-4o', null], ['gpt-4o-mini', 'gpt-6-luna']].map((x) => M.mesmoModelo2612(...x)), [true, true, false, false, false]); igual([undefined, null, 'gpt-4o', 'constructor', true].map((x) => M.abrirMedidor2612(x)), [null, null, null, null, null])
      // a perdedora que o prazo cortou é lentidão, não troca
      let n = 0; const m = M.abrirMedidor2612('hoje', async () => { if (n++) throw new Error('abortada'); return diz({}, 'gpt-4o') }); await m.criar({ model: 'gpt-4o' }, { timeout: 1000 }); await assert.rejects(() => m.criar({ model: 'gpt-4o' }, { timeout: 1000 })); assert.equal(m.relato().comparacao_vale, true) }
    const s = f[SONDA] ?? lf(SONDA); assert.ok(s.indexOf("{ erro: 'nao_e_da_casa' }") < s.indexOf('await medirLeitura2612(medida)') && s.indexOf('estado.ocupada = true') < s.indexOf('await medirLeitura2612(medida)'), 'a casa e a vaga vêm antes') }
  if (!comRota) return
  // 6. a rota inteira: a escrita das cenas
  const CASA = createOfflineLoader()('@/lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
  const filme = async (x = {}, o = {}) => { const v = [], r = await pedirFilme({ email: 'a@example.org', script: ROTEIRO, idea: 'a shy baker finds a key in the basket', source: fonte(x), ...o, corpo: { voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, ...(o.corpo ?? {}) },
    iaAntes: (t, c) => { const s = String(c.messages?.[0]?.content ?? ''); const q = /^You are a cinematographer/.test(s) ? 'cena' : /return its CAST/.test(s) ? 'elenco' : null; if (q) v.push([q, c]); return q === 'cena' ? JSON.stringify({ descriptions: FORTES }) : q ? JSON.stringify(GENTE) : null } }); v.json = r.json; return v }
  const de = (v, q) => v.filter((x) => x[0] === q).map((x) => x[1]), modelos = (v, q) => [...new Set(de(v, q).map((c) => c.model))].sort()
  const hoje = await filme(), nova = await filme(liga('cena'))
  igual([modelos(hoje, 'cena'), modelos(hoje, 'elenco')], [['gpt-4o', 'gpt-4o-mini'], ['gpt-4o-mini']]); igual([modelos(nova, 'cena'), modelos(nova, 'elenco')], [['gpt-6-luna'], ['gpt-4o-mini']])
  assert.equal(de(nova, 'cena').length, de(hoje, 'cena').length)
  const semHora = (c) => JSON.stringify([c.messages, c.response_format]); igual(de(nova, 'cena').map(semHora).sort(), de(hoje, 'cena').map(semHora).sort(), 'o mesmo texto e o mesmo formato')
  igual([de(nova, 'cena')[0].reasoning_effort, 'temperature' in de(nova, 'cena')[0], 'max_tokens' in de(nova, 'cena')[0]], ['none', false, false])
  // o cliente que manda o campo não muda nada; a casa, no ensaio, mede só naquele pedido
  { const v = await filme({}, { corpo: { medir_leituras: 'luna' } }); igual([modelos(v, 'cena'), modelos(v, 'elenco')], [['gpt-4o', 'gpt-4o-mini'], ['gpt-4o-mini']], 'cliente não escolhe o modelo') }
  { const v = await filme({}, { email: CASA, corpo: { medir_leituras: 'luna' } }); assert.ok(!modelos(v, 'cena').includes('gpt-6-luna'), 'fora do ensaio, nem a casa') }
  { const v = await filme({}, { email: CASA, corpo: { dry_run: true } }); assert.equal(v.json.medida_2612, undefined) }
  { const v = await filme({}, { email: CASA, corpo: { dry_run: true, medir_leituras: 'luna' } }), m = v.json.medida_2612; igual([m.quem, m.usos.length, [...new Set(m.usos.map((x) => x.pedido))]], ['luna', de(v, 'cena').length + de(v, 'elenco').length, ['gpt-6-luna']]); igual([modelos(v, 'cena'), modelos(v, 'elenco')], [['gpt-6-luna'], ['gpt-6-luna']], 'ensaio da casa') }
}
await suite()
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  [muda(CHAVE, "  critico: 'off',", "  critico: 'luna',")], [muda(CHAVE, 'as Corpo, quem) as T : corpo', 'as Corpo, quem) as T : { ...corpo }')], [muda(CHAVE, "chaves[qual] === 'off'", "chaves.cena === 'off'")],
  [muda(CRITICO, "}, opts.medir)),", '})),')], [muda(CRITICO, "custoDoCriticoUsd(data.usage, imagens, caracteres, preco2612)", 'custoDoCriticoUsd(data.usage, imagens, caracteres)')], [muda(CRITICO, "pedidoDaLeitura2612('critico', {", "pedidoDaLeitura2612('elenco', {")],
  [muda(ELENCO, "{ medir: opts?.medir, prazoMs:", '{ prazoMs:')], [muda(ELENCO, 'tempo, ctrl, o.medir)', 'tempo, ctrl)')], [muda(CUSTO, ' ?? PRECO_DE_JANEIRO_2612[u.model]', '')],
  [muda(REDE, ' && !ehSubstituto2612(modelo)', '')], [muda(REDE, 'await lerErro(r), corpoDoSubstituto2512(dito, substituto, simples))', 'null, dito)')],
  [muda(MEDIR, "u.origin === new URL(balde).origin && ", '')], [muda(MEDIR, 'if (!medir) return null\n', '')], [muda(MEDIR, "if (o.referencia !== undefined && !(url && descricao)) return null\n", '')], [muda(MEDIR, 'fetchImpl: m.fetch, medir: p.medir })\n  return', 'fetchImpl: m.fetch })\n  return')],
  [muda(CHAVE, "medir === 'hoje' ? null : ", '')], [muda(REDE, 'segunda.ok ? null : await semSaldo(', 'true ? null : await semSaldo(')], [muda(REDE, 'corpoDoSubstituto2512(dito, substituto, true))\n', 'dito)\n')], [muda(REDE, '  g[DE_BAIXO] = alvo.fetch\n', '')], [muda(MEDIDOR, 'r.ok && mesmoModelo2612(uso.pedido, uso.respondeu)', 'r.ok')], [muda(MEDIDOR, ' || x.status === null)', ')')], [muda(MEDIDOR, '(?:-\\d{4}-\\d{2}-\\d{2})?$', '')],
  [muda(ROTA, 'body.dry_run === true && (contaDaCasaNoEnsaio2412 !== null || contaDaCasaExata2511(user.email)) ?', 'true ?'), 1], [muda(ROTA, "CENA_MEDIDA_2612.set(classicVisualPolicy, medidor2612)", 'void 0'), 1], [muda(ROTA, "pedidoDaLeitura2612('cena', corpo, medirCena2612) : corpo", 'corpo : corpo'), 1], [muda(ROTA, 'medidorDaCena2612 ? { chat: { completions:', 'false ? { chat: { completions:'), 1],
]
const parte = Number(process.env.PARTE ?? 0), partes = Number(process.env.PARTES ?? 1), vivos = []
for (const [i, [m, rota]] of MUTANTES.entries()) { if (i % partes !== parte) continue; let e = null; try { await suite(m, !!rota) } catch (x) { e = x } if (e === null || e.code !== 'ERR_ASSERTION') vivos.push(`${i + 1}: ${e ? e.message.slice(0, 80) : 'vivo'}`) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: leituras de janeiro (${MUTANTES.length} contraprovas reprovadas)`)
