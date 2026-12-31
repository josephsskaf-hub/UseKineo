// VOZ-NO-DESENHO-2512 — a fala escolhida em /create/cartoon. Monta a tela REAL (KidsCartoonNaCaixa → KidsCartoonTemplate → CartoonNoFluxo), sem navegador e sem rede, segue o pedido até
// o Films (visitante, pelo cadastro) e até /studio/create (conta), compara com o pedido que a tela Films monta e quebra cada regra de propósito.
import React from 'react'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { abrir } from './test-support/tela-viva-2312.mjs'
const ler = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const TELA = 'components/fluxoA/CartoonNoFluxo.tsx', PEDIDO = 'lib/create/vozDoDesenho2512.ts', PAGINA = 'app/create/[tab]/page.tsx', CAIXA = 'components/create/KidsCartoonNaCaixa.tsx', COPIA = 'lib/ui/fluxoACopy.json'
const JANELA = { 'components/kidsCartoon/CartoonPlanDialog.tsx': "import React from 'react'\nexport default function P(p: { story: string }) { return <div data-janela-dos-planos={p.story} /> }" }
const com = (nome, valor) => (p) => valor === undefined ? p[nome] !== undefined : p[nome] === valor, classe = (nome) => (p) => String(p.className ?? '').split(' ').includes(nome)
const ideia = (p) => p.id === 'cx-ideia', gerar = com('data-testid', 'fluxo-ideia-segue'), chip = (id) => (p) => p['data-cx-chip'] === id
const EXEMPLO = 'A lazy cat explains why Mondays should be illegal', TEXTO = 'A shy cloud argues with an umbrella.', LINHA = '15 seconds · English · one or two characters'

async function suite(fontes = {}) {
  const montar = async ({ visitante = false, plano = true, filmeGratis = false, fala = true, gratisNoPais = false, guarda = true } = {}) => {
    const t = abrir({ fontes: { ...JANELA, ...fontes }, conta: () => visitante ? null : 'conta-de-teste', caminho: '/create/cartoon' }), pedidos = []
    globalThis.window.requestIdleCallback = (f) => { f(); return 1 }; globalThis.window.cancelIdleCallback = () => {}; globalThis.window.location.assign = (u) => t.log.pushes.push(u)
    globalThis.window.location.pathname = '/create/cartoon'; globalThis.window.location.href = 'https://x.test/create/cartoon'; globalThis.location = globalThis.window.location
    Object.assign(globalThis.document, { body: { style: {}, dataset: {} }, documentElement: { dataset: {}, style: { setProperty() {}, removeProperty() {} }, classList: { add() {}, remove() {}, contains: () => false } }, visibilityState: 'visible', hidden: false })
    globalThis.fetch = async (url) => { const u = String(url); pedidos.push(u); return { ok: true, status: 200, json: async () => u.startsWith('/api/kids-venda/status') ? { cartoon_plan: plano, free_film: filmeGratis } : u.startsWith('/api/me/credits') ? { credits: 200 } : {} } }
    if (!guarda) { const l = globalThis.localStorage; globalThis.localStorage = new Proxy(l, { get: (o, k) => k === 'setItem' ? () => { throw new Error('bloqueado') } : typeof o[k] === 'function' ? o[k].bind(o) : o[k] }); globalThis.window.localStorage = globalThis.localStorage }
    await t.montar(React.createElement(t.m('components/create/KidsCartoonNaCaixa').default, { fluxoA: true, falaNoDesenho: fala, showRecreate: false, showClip: false, visitante, gratisNoPais, accountId: visitante ? null : 'conta-de-teste' })); await t.assentar()
    const diz = (id) => t.texto(t.um(chip(id), id)), abre = async (id) => { t.um(chip(id), id).props.onClick({ currentTarget: { focus() {}, contains: () => true } }); await t.assentar() }
    return Object.assign(t, { pedidos, diz, abre, escrito: () => t.um(ideia, 'ideia').props.value, voz: async (v) => { await abre('voz'); await t.clicar(com('data-voz', v), v) } })
  }
  // ── a escolha
  const t = await montar(); assert.equal(t.diz('voz'), 'Narrator', 'começa no narrador'); await t.abre('voz')
  const opcoes = t.achar(com('data-voz')); assert.deepEqual(opcoes.map((o) => [t.texto(o), o.props['aria-pressed']]), [['Narrator tells the story', true], ['The character talks' + LINHA, false]]); assert.match(t.texto(t.um(classe('fa-painel'), 'painel')), /Write the idea in English/)
  await t.clicar(com('data-voz', 'characters'), 'fala')
  assert.deepEqual(['duracao', 'personagem', 'voz', 'narracao'].map(t.diz), ['15 s', 'From your idea', 'The character talks', 'English']); assert.deepEqual(['duracao', 'personagem', 'narracao'].map((id) => t.um(chip(id), id).props.disabled), [true, true, true])
  assert.deepEqual([t.achar(chip('legenda')).length, t.achar(chip('mais')).length, t.achar(classe('fa-cenas')).length, t.achar(classe('fa-mais-ideias')).length, t.achar(classe('fa-painel')).length], [0, 0, 0, 0, 0], 'nada do elenco nem das histórias dele')
  const custo = t.m('lib/credits/engineCost').creditCostForDuration('cinematic_ai', true, 15); assert.equal(custo, 10); assert.equal(t.texto(t.um(gerar, 'gerar')), 'Generate video10 credits'); assert.equal(t.um(ideia, 'ideia').props.placeholder, EXEMPLO); assert.equal(t.escrito(), '')
  await t.clicar(gerar, 'gerar'); assert.equal(t.log.pushes.length, 0); assert.equal(t.achar(classe('fa-falta')).length, 1)
  // ── o pedido da conta é o do Films
  await t.escrever(ideia, TEXTO, 'ideia'); await t.clicar(gerar, 'gerar'); await t.clicar(gerar, 'gerar'); assert.equal(t.log.pushes.length, 1, 'dois cliques, um pedido')
  const u = new URL(t.log.pushes[0], 'https://x.test')
  assert.equal(u.pathname, '/studio/create')
  assert.equal(u.searchParams.has('prompt'), false)
  const { readFilmRequest } = t.m('lib/create/pedidoNaAba2912')
  const pedido = u.searchParams.get('pedido')
  assert.equal(readFilmRequest('outra', pedido), null)
  const q = Object.fromEntries(readFilmRequest('conta-de-teste', pedido).query)
  assert.deepEqual([q.prompt, q.duration, q.language, q.look, q.look_source, q.voice_mode, q.engine, q.script_mode, q.autoanalyze], [TEXTO, '15', 'en', 'animated3d', 'create_film', 'characters', 'seedance', 'ai', '1'])
  const doFilme = new URL(t.m('lib/growth/studioSimples').pedidoDoStudioSimples({ motor: 'seedance', texto: TEXTO, duracao: 15, formato: '9:16', lingua: 'en', palavraPorPalavra: false, campanha: 'x', look: 'animated3d', publicFilm: true, voiceMode: 'characters' }), 'https://x.test')
  for (const [k, v] of doFilme.searchParams) if (k !== 'intent_campaign') assert.equal(q[k], v, 'igual ao Films: ' + k)
  assert.equal(t.m('lib/cinematic/characterVoiceAvailable').characterVoiceAvailable(15, 'en', TEXTO, q.look, false, '', true), true); assert.equal(t.pedidos.filter((x) => /kids-cartoon\/story|generate/.test(x)).length, 0, 'nada do editor antigo é pedido')
  const gerador = 'app/(dashboard)/generate/GenerateClient.tsx'
  assert.match(fontes[gerador] ?? ler(gerador), /voiceForFilm\(duration, trimmed\) === 'characters' && filmVoiceEnabled\(\) \? \{ dialogue_or_ask: true/)
  // ── voltar devolve o que a pessoa tinha
  const v = await montar(); await v.abre('personagem'); await v.clicar(com('data-kids-character', 'miso'), 'Miso'); await v.abre('duracao'); await v.clicar(com('data-kids-duration', '60'), '60 s')
  const antes = ['duracao', 'personagem', 'narracao', 'legenda'].map(v.diz), historia = v.escrito(), preco = v.texto(v.um(gerar, 'gerar')); assert.match(historia, /^Miso /)
  await v.voz('characters'); assert.equal(v.escrito(), EXEMPLO, 'a nossa história dá lugar ao exemplo com fala'); await v.voz('narrator')
  assert.deepEqual([['duracao', 'personagem', 'narracao', 'legenda'].map(v.diz), v.escrito(), v.texto(v.um(gerar, 'gerar'))], [antes, historia, preco])
  await v.escrever(ideia, TEXTO, 'ideia'); await v.voz('characters'); assert.equal(v.escrito(), TEXTO, 'o texto da pessoa fica'); await v.escrever(ideia, TEXTO + ' Twice.', 'ideia'); await v.voz('narrator'); assert.equal(v.escrito(), TEXTO + ' Twice.')
  // ── visitante: cadastro e volta em Films com a ideia, o desenho e a fala
  const g = await montar({ visitante: true, gratisNoPais: true }); await g.voz('characters'); assert.equal(g.texto(g.um(gerar, 'gerar')), 'First film free'); assert.match(g.texto(g.um(com('data-desenho-fala'), 'linha')), /^15 seconds · English · one or two characters\. Your first 15 s cartoon is free\.$/)
  assert.ok(!/Lumi|every episode/.test(g.texto(g.um(classe('fa-coluna'), 'coluna'))), 'não promete o personagem do elenco')
  await g.escrever(ideia, TEXTO, 'ideia'); await g.clicar(gerar, 'gerar'); const s = g.log.pushes[0]; assert.match(s, /^\/signup\?/); const id = /draft(?:%3D|=)([0-9a-f-]{36})/.exec(decodeURIComponent(s))[1]
  const { draft } = JSON.parse(globalThis.localStorage.getItem('kineo:guest-film:' + id)); assert.deepEqual([draft.text, draft.duration, draft.language, draft.look, draft.verbatim, draft.dialogue?.language], [TEXTO, 15, 'en', 'animated3d', false, 'auto']); assert.ok(!decodeURIComponent(s).includes('cloud'), 'a ideia não vai no endereço')
  const guardado = globalThis.localStorage.getItem('kineo:guest-film:' + id), f = abrir({ fontes, caminho: '/create/film' }); globalThis.localStorage.setItem('kineo:guest-film:' + id, guardado)
  const entry = { ...f.m('lib/create/publicEditor').filmEntry({ volta: '1', draft: id }, false, true), cartoonTalk: true }
  await f.montar(React.createElement(f.m('components/create/StudioNaMoldura').default, { entry, caixaNova: true, showFilmStyle: true, showRecreate: false, motor: 'seedance', campanha: 'studio_simple' })); await f.assentar()
  assert.deepEqual(['Realistic', 'Cartoon', 'Narrator', 'Characters talk'].filter((n) => f.achar((p, tag) => tag === 'button' && f.texto(p.children) === n)[0]?.props['aria-pressed'] === true), ['Cartoon', 'Characters talk'], 'a volta abre com o desenho e a fala')
  // ── contas: sem plano e com filme grátis; sem plano e sem filme grátis; navegador que não guarda
  const semPlano = await montar({ plano: false, filmeGratis: true }); await semPlano.voz('characters'); assert.equal(semPlano.texto(semPlano.um(gerar, 'gerar')), 'First film free')
  const avulso = await montar({ plano: false }); await avulso.voz('characters'); assert.equal(avulso.texto(avulso.um(gerar, 'gerar')), 'Generate video10 credits'); await avulso.escrever(ideia, TEXTO, 'ideia'); await avulso.clicar(gerar, 'gerar'); assert.match(avulso.log.pushes[0], /^\/studio\/create\?/); assert.equal(avulso.achar(com('data-janela-dos-planos')).length, 0)
  const preso = await montar({ visitante: true, guarda: false }); await preso.voz('characters'); await preso.escrever(ideia, TEXTO, 'ideia'); await preso.clicar(gerar, 'gerar'); assert.equal(preso.log.pushes.length, 0); assert.match(preso.texto(preso.um(classe('fa-aviso'), 'aviso')), /could not save this draft/); assert.equal(preso.escrito(), TEXTO)
  // ── sem a chave do servidor, a tela de antes
  const sem = await montar({ fala: false }); assert.equal(sem.achar(chip('voz')).length, 0); assert.deepEqual(sem.achar(com('data-cx-chip')).map((x) => x.props['data-cx-chip']), ['duracao', 'personagem', 'narracao', 'legenda', 'mais'])
  assert.match(fontes[PAGINA] ?? ler(PAGINA), /<KidsCartoonNaCaixa espera3112=\{!!user && esperaAtiva3112\(contaDaCasaExata\(user\.email\)\)\} fluxoA=[^\n]* falaNoDesenho=\{bichoFalaLigado2412\(user\?\.email\)/)
  const d = JSON.parse(fontes[COPIA] ?? ler(COPIA)); for (const l of ['es', 'de', 'fr', 'it', 'ru', 'he', 'nl', 'pl']) for (const k of ['Voice', 'Narrator tells the story', 'The character talks', LINHA, 'From your idea', 'When the character talks, it comes from your idea. Write the idea in English.', 'Your first {n} s cartoon is free.']) assert.ok(d[l][k]?.trim() && (d[l][k] !== k), `${l}: ${k}`)
}
await suite()
console.log('ok suíte')
const M = [['app/(dashboard)/generate/GenerateClient.tsx', "&& filmVoiceEnabled() ? { dialogue_or_ask: true", "&& filmVoiceEnabled() ? { dialogue_or_ask: false"], [TELA, "...(podeFalar ? [voz] : []), ", ''], [TELA, "fixo('personagem', k.t.character, 'From your idea')", 'quemEstrela'], [TELA, "if (texto.trim() && fala) { gerarComFala(texto); return }", ''], [TELA, "if (saindo.current.texto === texto && Date.now() - saindo.current.em < 6_000) return", ''], [TELA, "if (era && k.idea.trim() === EXEMPLO_COM_FALA_2512)", 'if (false && era)'], [TELA, "if (sim && nossa)", 'if (sim)'],
  [TELA, "placeholder={revisando ? k.t.storyHint : fala ? EXEMPLO_COM_FALA_2512 :", 'placeholder={revisando ? k.t.storyHint :'], [TELA, "creditCostForDuration('cinematic_ai', true, VOZ_DO_DESENHO_SEGUNDOS_2512)", 'k.cost'], [TELA, "tela === 'idea' && !fala && (podeGratis", "tela === 'idea' && (podeGratis"], [TELA, '!k.sequel && !fala && <nav', '!k.sequel && <nav'],
  [PEDIDO, "voiceMode: 'characters' })", "voiceMode: 'narrator' })"], [PEDIDO, "look: 'animated3d', publicFilm: true", "publicFilm: true"], [PEDIDO, "  dialogue: { look: 'animated3d', engine: 'seedance', duration: VOZ_DO_DESENHO_SEGUNDOS_2512, aspect: '9:16', language: 'auto' },", '  dialogue: null,'], [CAIXA, '{...(fluxoA ? { falaNoDesenho } : {})}', ''], [PAGINA, 'falaNoDesenho={bichoFalaLigado2412(user?.email)', 'falaNoDesenho={true'], [COPIA, '"From your idea": "מתוך הרעיון שלכם"', '"From your idea": ""']]
let n = 0
for (const [arq, de, para] of M) { const s = ler(arq); assert.equal(s.split(de).length, 2, 'sem alvo único: ' + de); await assert.rejects(suite({ [arq]: s.replace(de, () => para) }), undefined, 'SOBREVIVEU: ' + de); n++ }
console.log(`PASS VOZ-NO-DESENHO-2512 · ${n}/${M.length} defeitos plantados pegos`)
