// SAIDA-DA-PAREDE-2712 — a pessoa pediu um filme na caixa, faltou crédito e ela fechou os planos sem pagar. Ela volta à caixa com o pedido inteiro e lê o que falta em uma linha.
// As telas são as de verdade (a caixa, o gerador e a parede); o servidor e o navegador são de mentira. Sem rede. A prova de que "tudo voltou" é o pedido: gerar de novo manda o mesmo endereço, letra por letra.
//   fecha:     abre os planos sem iniciar roteiro nem compra. A seta Voltar devolve todas as escolhas.
//   volta:     aperta voltar no navegador, recarrega, ou vai à página de planos (quem já tem um filme) e volta;
//   linha:     a linha acompanha: o crédito chegou, e ela sai; outra ideia, e ela sai também;
//   assina:    quem assina recupera a recarga ao voltar dos planos.
//   episodio:  o próximo episódio continua ligado ao filme de onde veio;
//   desenho:   a tela dos desenhos abre os planos por cima: fechar deixa o texto e as escolhas onde estavam, e a mesma linha;
//   ninguem:   outra conta, visita, pedido velho e filme já aceito: nem texto nem linha;
//   alto:      no celular, a marca, o botão de comprar, o saldo e a conta cabem na mesma linha; e a etiqueta que tem fundo da cor da ação leva a letra que se lê sobre ela;
//   parada:    a cortina com o pedido gasto leva de volta ao texto. O filme em curso tem a sua tela.
// Rodar uma parte só: node scripts/test-saida-da-parede-2712.mjs <cena> [0 = sem contraprovas, ou 1/2 = a primeira metade delas]
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { ANALISE, CLIQUE, DESENHO, ESCRITOR, FILMES, GERADOR, PRONTO, le, pessoa, tela } from './test-support/pessoa-na-tela-2712.mjs'

const CAIXA = 'components/create/StudioNaMoldura.tsx', EDITOR = 'components/studio/StudioSimples.tsx', VOLTA = 'lib/create/saidaDaParede2712.ts', LINHA = 'components/fluxoA/PedidoParado.tsx', DESENHISTA = 'components/kidsCartoon/KidsCartoonTemplate.tsx', CORTINA = 'components/create/CortinaSaida.tsx', BOTAO = 'components/fluxoA/FilmeNoFluxo.tsx', CORES = 'components/siteNovo/filmEditionStyle.ts', PAINEL = 'components/create/studio-panel.css', FLUXO = 'components/fluxoA/fluxoA.css'
const TEXTO = 'A shy fox learns to skate on the frozen moon', GUARDADO = 'kineo:pedido-da-caixa:v1', RECADO = 'kineo:film-library-return:v1', PLANOS = '/pricing?from=next_film&intent_campaign=second_film_2512', FILME_DE_ANTES = '22222222-2222-4222-8222-222222222222'
/** Nunca assinou: o teste acabou, e sobraram `credits`. */
const livre = (credits, filmsDelivered = 0) => ({ credits, plan: 'free', hasPaid: false, isStarter: false, isCreator: false, isStudio: false, entitlementsResolved: true, entitlementTier: 'free', filmsDelivered, trialActive: false, trial: { phase: 'downgraded', creditsGranted: 10, creditsUsed: 10, creditsUsedForDisplay: 10, msLeft: 0 }, seedance15: true, kineo1: false })
const creator = (credits) => ({ credits, plan: 'basic', hasPaid: true, isStarter: false, isCreator: true, isStudio: false, entitlementsResolved: true, entitlementTier: 'creator', filmsDelivered: 4, trialActive: false, hd1080: true, seedance15: true, kineo1: false })
const servidor = (conta, extra = () => null) => (c, corpo) => extra(c, corpo) ?? (c === '/api/credits' || c === '/api/me/credits' ? [conta] : c === '/api/me/plan' ? [{ plan: conta.plan }] : c === '/api/compose/active' ? [{ state: 'none' }] : c === '/api/billing/recarga-assinante' ? [conta.hasPaid ? { show: true, go: '/api/billing/recarga-assinante?go=1', qa: false } : { show: false }] : null)
const aba = (t) => [...t.aba.log.sessao], semGatilho = (url) => { const u = new URL(url, 'https://x'); u.searchParams.delete('autoanalyze'); return u.pathname + u.search }

/** A caixa do Film neste endereço, com o que a aba já guardava. */
async function caixa(conta, { url = '/create/film', sessao = [], entry = {}, troca, quem = 'u1', extra } = {}) {
  const chegada = { visitor: quem === null, confirmedCountry: false, draftId: undefined, duration: undefined, verbatim: false, look: undefined, adjustment: '', text: '', language: 'auto', aspect: '9:16', resumed: false, ...entry }
  const t = await tela(pessoa(150), CAIXA, { entry: chegada, caixaNova: true, fluxoA: true, showFilmStyle: true, showRecreate: false, showClip: false, motor: 'seedance', campanha: 'create_film', ideiaInicial: chegada.text }, url, servidor(conta, extra), troca, sessao, { quem }); await t.assenta(8)
  const um = (nome, valor) => t.acha((p) => (valor === undefined ? p[nome] !== undefined : p[nome] === valor))[0], toca = (no, nome) => t.clica(no, nome), muda = async (no, value, nome) => { assert.ok(no, nome); no.props.onChange({ target: { value, checked: value }, currentTarget: { value } }); await t.assenta() }
  return Object.assign(t, {
    campo: () => um('id', 'cx-ideia'), gerarDiz: () => t.texto(um('data-testid', 'studio-simple-generate')), valor: () => um('id', 'cx-ideia').props.value, linha: () => { const l = um('data-parede', ''); return l ? t.texto(l) : null }, 
    /** Escreve e escolhe, pelos mesmos botões que a pessoa usa. */
    pede: async (o) => {
      const abre = async (chip, dentro) => { if (dentro) await toca(um('data-cx-chip', 'mais'), 'More'); await toca(um('data-cx-chip', chip), chip) }, fecha = async () => { const x = t.acha((p, tipo) => tipo === 'button' && p['aria-label'] === 'Close')[0]; if (x) await toca(x, 'fechar') }
      await muda(t.campo(), o.texto ?? TEXTO, 'a caixa')
      if (o.desenho) await toca(um('data-sv-tipo', 'animated3d'), 'Cartoon style')
      if (o.fala) { await toca(um('data-cx-chip', 'voz'), 'Voice'); await toca(t.acha((p, tipo) => tipo === 'button' && /Characters/.test(t.texto({ props: p })) && p['data-cx-chip'] === undefined)[0], 'Characters talk'); await fecha() }
      if (o.segundos) { await abre('duracao'); await toca(um('data-studio-duration', String(o.segundos)), o.segundos + ' s') }
      if (o.lingua || o.verbatim) { await abre('narracao'); if (o.lingua) await muda(um('id', 'cx-lingua'), o.lingua, 'a língua'); if (o.verbatim) await muda(t.acha((p, tipo) => tipo === 'input' && p.type === 'checkbox' && p.checked === false)[0], true, 'palavra por palavra'); await fecha() }
      if (o.formato) { await abre('formato', true); await toca(um('data-studio-format', o.formato), o.formato); await fecha() }
      if (o.camera) { await toca(um('data-cx-chip', 'mais'), 'More'); const s = um('data-film-camera', ''); await muda(s, t.acha((p, tipo) => tipo === 'option', null).map((n) => n.props.value).find((v) => v && s.props.children.flat(9).some((x) => x?.props?.value === v)), 'a câmera'); await fecha() }
      if (o.hd) { await abre('qualidade'); await toca(um('data-studio-hd', '1080'), '1080p') }
    },
    gera: async () => { const n = t.aba.log.pushes.length, m = t.idas.length; await toca(um('data-testid', 'studio-simple-generate'), 'gerar'); await t.ate(() => t.aba.log.pushes.length > n || t.idas.length > m, 'o pedido saiu'); const url = new URL(t.idas.length > m ? t.idas.at(-1) : t.aba.log.pushes.at(-1), 'https://x')
      assert.equal(url.searchParams.has('prompt'), false)
      if (url.pathname === '/signup') return url.pathname + url.search
      const result = t.aba.m('lib/create/pedidoNaAba2912').readFilmRequest('u1', url.searchParams.get('pedido'))
      assert.ok(result, 'o editor transmite a referência da aba')
      return url.pathname + '?' + result.query },
  })
}
/** O gerador com o pedido da caixa. */
const gerador = (conta, url, sessao, { troca, extra } = {}) => tela(pessoa(150), GERADOR, { initialViralPrompt: '', initialUserId: 'u1', initialChipSeed: .5, refusalNotice: null, kineo1Visible: null, fluxoA: true, seedance15: true, ...(new URL(url, 'https://x').searchParams.get('look') ? { filmLook: new URL(url, 'https://x').searchParams.get('look'), publicLookEntry: true } : {}), ...(new URL(url, 'https://x').searchParams.get('voice_mode') ? { initialVoiceMode: new URL(url, 'https://x').searchParams.get('voice_mode') } : {}) }, url, servidor(conta, extra), troca, sessao)
function comTentativa(url) {
  const q = new URL(url, 'https://www.usekineo.com')
  assert.match(q.searchParams.get('editor_attempt') ?? '', /^[a-f0-9-]{36}$/)
  q.searchParams.delete('editor_attempt')
  return q.pathname + q.search
}
const parede = (t) => t.acha((p) => p['data-conversion-upgrade'] !== undefined || p['aria-labelledby'] === 'upgrade-modal-title')[0]
function voltaDosPlanos(g, esperado = '/create/film') {
  assert.equal(g.idas.length, 1)
  const p = new URL(g.idas[0], 'https://www.usekineo.com')
  assert.equal(p.pathname, '/pricing')
  assert.ok(p.searchParams.has('editor_attempt'), 'a compra preserva o pedido')
  assert.equal(p.searchParams.has('prompt'), false)
  assert.equal(Boolean(parede(g)), false)
  assert.equal(escritas(g), 0)
  assert.equal(g.de('/api/stripe/checkout').length, 0)
  const { pathname, search } = globalThis.window.location
  assert.equal(pathname + search, esperado, 'a seta Voltar retorna ao editor com o mesmo endereço')
  return esperado
}
const emCurso = t => t.acha(p => p['data-fluxo-a-filme'] === 'filming')[0]
const escreve = (t) => /Writing your script|Directing your film/.test(t.texto({ props: { children: t.acha((_, tipo) => tipo === 'main') } })), escritas = (t) => t.de(ESCRITOR).length + t.de(ANALISE).length + t.de(FILMES).length
/** O preço de verdade, da função que cobra. */
const precoDe = (t, url) => { const q = new URL(url, 'https://x').searchParams, s = Number(q.get('duration')); return t.aba.m('lib/credits/engineCost').creditCostForDuration('cinematic_ai', true, s) * (q.get('hd') === '1080' ? 2 : 1) }
/** SEGUNDA-IDEIA-2812 — este navegador já pediu um filme com esta ideia. */
const marca = (t, texto) => t.aba.m('lib/growth/segundaIdeia2812').guardarIdeiaDoFilme('u1', texto, Date.now())
const frase = (n) => `Your text is saved. This film needs ${n} more ${n === 1 ? 'credit' : 'credits'}.`
/** Da caixa até a parede. Devolve o pedido, a aba como ficou e a tela da parede. */
async function ateAParede(conta, o, { url, entry, troca, sessao } = {}) {
  const c = await caixa(conta, { url, entry, troca, sessao }); await c.pede(o); assert.equal(c.linha(), null, 'antes de pedir, nenhuma linha'); const pedido = await c.gera(); c.fala()
  const g = await gerador(conta, pedido, aba(c), { troca }); await g.ate(() => parede(g) || g.idas.length, 'a parede abre'); assert.equal(escritas(g), 0, 'antes do roteiro'); return { pedido, g }
}
/** De volta à caixa: a linha, o texto e o mesmo pedido. */
async function voltou(conta, { endereco, sessao, pedido, o, entry, troca, plano = true }) {
  const c = await caixa(conta, { url: endereco, sessao, entry, troca }), falta = precoDe(c, pedido) - conta.credits
  assert.equal(c.valor(), o.texto ?? TEXTO, 'o texto dela'); assert.ok(o.verbatim ? /^Your text is saved\.(View plans|Buy credits)$/.test(c.linha()) : c.linha()?.startsWith(frase(falta)), `a linha: ${c.linha()} · faltam ${falta}`)
  if (plano) assert.equal(c.acha((p) => p.href === '/pricing' && c.texto({ props: p }) === 'View plans').length, 1, 'o caminho dos planos')
  assert.equal(await c.gera(), pedido, 'gerar de novo manda o mesmo pedido'); c.fala(); return c
}

const cenas = {
  fecha: async (troca) => {
    for (const [nome, o] of Object.entries({ 'só a ideia': {}, 'desenho, 35 s, deitado, em espanhol': { desenho: true, segundos: 35, formato: '16:9', lingua: 'es' }, 'câmera escolhida': { camera: true, segundos: 45 }, 'palavra por palavra': { texto: PRONTO, verbatim: true, segundos: 35 }, 'os personagens falam': { fala: true, texto: 'A fox tells a joke to the moon' } })) {
      const conta = livre(o.fala ? 3 : 0), { pedido, g } = await ateAParede(conta, o, { troca }); const endereco = voltaDosPlanos(g)
      assert.equal(Boolean(parede(g)), false, nome)
      await g.assenta(4); assert.equal(g.idas.length, 1, 'uma ida só'); g.fala(); await voltou(conta, { endereco, sessao: aba(g), pedido, o, troca })
    }
  },
  volta: async (troca) => {
    const o = { desenho: true, segundos: 35, formato: '16:9' }, conta = livre(0)
    { const { pedido, g } = await ateAParede(conta, o, { troca }), daAba = aba(g); g.fala(); await voltou(conta, { endereco: '/create/film', sessao: daAba, pedido, o, troca }) // apertou voltar com os planos abertos
      const r = await gerador(conta, semGatilho(pedido), daAba, { troca }); await r.ate(() => r.idas.length, 'recarregar não prende'); assert.deepEqual([r.idas, escritas(r), Boolean(parede(r))], [['/create/film'], 0, false]); r.fala(); await voltou(conta, { endereco: r.idas[0], sessao: aba(r), pedido, o, troca })
      // recarregou um pedido que não parou na parede: a volta traz o texto por referência, e uma só
      const s = await gerador(livre(300), semGatilho(pedido), daAba.filter(([k]) => k.startsWith('kineo:autoanalyze')), { troca }); await s.ate(() => s.idas.length, 'sai'); await s.assenta(8); assert.equal(s.idas.length, 1); const query = new URL(s.idas[0], 'https://x').searchParams; assert.equal(query.has('prompt'), false); assert.equal(s.aba.m('lib/create/libraryFilmDraft').peekFilmDraft('u1', query.get('checkout_return')).text, TEXTO); s.fala() }
    // já tem um filme: os planos são uma página. Voltar dela abre a mesma caixa
    { const jaViu = livre(0, 1), { pedido, g } = await ateAParede(jaViu, o, { troca }), aqui = globalThis.window.location; assert.deepEqual([g.idas.map(comTentativa), Boolean(parede(g)), aqui.pathname + aqui.search], [[PLANOS], false, '/create/film']); g.fala(); await voltou(jaViu, { endereco: '/create/film', sessao: aba(g), pedido, o, troca }) }
    // saiu da caixa com um texto no endereço e já o tinha mudado: volta o que ela mudou, no endereço de antes
    { const url = '/create/film?ideia=' + encodeURIComponent('A link wrote this'), entry = { text: 'A link wrote this' }, { pedido, g } = await ateAParede(conta, {}, { url, entry, troca }); voltaDosPlanos(g, url); g.fala(); await voltou(conta, { endereco: url, sessao: aba(g), pedido, o: {}, entry, troca }) }
  },
  linha: async (troca) => {
    // com a foto de uma pessoa o preço é outro, e só o botão o sabe: a linha não diz número
    assert.ok(le(BOTAO, troca).includes('custo === null || advanced.starActive || advanced.surcharge ? { faltam: null } : c.parado'))
    // o crédito chegou com a caixa aberta: a linha sai sozinha. Trocou de ideia: também
    { let conta = livre(0); const { g } = await ateAParede(conta, {}, { troca }); voltaDosPlanos(g); g.fala(); const c = await caixa(conta, { sessao: aba(g), troca }); assert.ok(c.linha()); c.campo().props.onChange({ target: { value: TEXTO + ', alone' } }); await c.assenta(); assert.ok(c.linha(), 'um retoque continua o mesmo pedido')
      // o texto pede outra duração: o botão esconde o preço, e a linha esconde o número. Tirou o pedido, os dois voltam
      const cheia = c.linha(); assert.match(cheia, /needs \d+ more credits/); c.campo().props.onChange({ target: { value: TEXTO + '. Make it 30 seconds' } }); await c.assenta(); assert.deepEqual([c.linha(), /credits/.test(c.gerarDiz())], ['Your text is saved.View plans', false]); c.campo().props.onChange({ target: { value: TEXTO } }); await c.assenta(); assert.deepEqual([c.linha(), /credits/.test(c.gerarDiz())], [cheia, true])
      c.campo().props.onChange({ target: { value: 'Something else entirely, about boats' } }); await c.assenta(); assert.equal(c.linha(), null, 'outra ideia'); c.campo().props.onChange({ target: { value: TEXTO } }); await c.assenta(); assert.ok(c.linha()); conta.credits = 300; globalThis.window.dispatchEvent(new Event('creditsChanged')); await c.assenta(8); assert.equal(c.linha(), null, 'o crédito chegou'); c.fala() }
  },
  assina: async (troca) => {
    const conta = creator(5); for (const o of [{}, { hd: true, segundos: 35 }]) { const { pedido, g } = await ateAParede(conta, o, { troca }); if (o.hd) assert.match(pedido, /hd=1080/); voltaDosPlanos(g); g.fala(); const c = await voltou(conta, { endereco: '/create/film', sessao: aba(g), pedido, o, troca, plano: false }); assert.deepEqual([c.acha((p) => p['data-kineo'] === 'buy-credits-entry').length >= 2, c.acha((p) => p['data-parede-planos'] !== undefined).length], [true, 0], 'quem assina compra créditos ali mesmo') }
    // A compra ocorre em /pricing. No gerador não há como abrir ou fechar a antiga parede.
    assert.doesNotMatch(le(GERADOR, troca), /<UpgradeModal\b|<ConversionUpgrade\b/)

  },
  episodio: async (troca) => {
    const url = '/create/film?' + new URLSearchParams({ series: '1', continuation_source: 'next_episode_button', series_parent: FILME_DE_ANTES, prompt: 'The fox comes back to the moon' }), entry = { text: 'The fox comes back to the moon', origem: { episodioDe: FILME_DE_ANTES } }, o = { texto: 'The fox comes back to the moon', segundos: 35 }, conta = livre(0), { pedido, g } = await ateAParede(conta, o, { url, entry, troca })
    assert.match(pedido, new RegExp('series_parent=' + FILME_DE_ANTES)); voltaDosPlanos(g, url); g.fala(); await voltou(conta, { endereco: url, sessao: aba(g), pedido, o, entry, troca })
    // o botão de dentro do filme pronto abre o gerador direto, sem passar pela caixa: fechar os planos leva à caixa, ainda ligado ao mesmo filme
    { const direto = '/studio/create?' + new URLSearchParams({ studio: '1', prompt: TEXTO, autoanalyze: '1', engine: 'seedance', duration: '35', series: '1', continuation_source: 'next_episode_button', series_parent: FILME_DE_ANTES }), d = await gerador(conta, direto, [], { troca }); await d.ate(() => d.idas.length, 'os planos'); voltaDosPlanos(d); d.fala(); const c = await caixa(conta, { sessao: aba(d), troca }); assert.equal(c.valor(), TEXTO); assert.ok(c.linha()); const q = new URL(await c.gera(), 'https://x').searchParams; assert.deepEqual([q.get('series_parent'), q.get('duration')], [FILME_DE_ANTES, '35']); c.fala() }
  },
  desenho: async (troca) => {
    const TELA = 'A shy cloud learns to rain on a tiny garden', t = await tela(pessoa(150), DESENHO, { fluxoA: true, showRecreate: false, showClip: false, visitante: false, accountId: 'u1' }, '/create/cartoon', servidor(livre(0), (c) => (c === '/api/kids-venda/status' ? [{ cartoon_plan: false, free_film: false }] : null)), troca), campo = () => t.acha((p) => p.id === 'cx-ideia')[0], linha = () => { const l = t.acha((p) => p['data-parede'] !== undefined)[0]; return l ? t.texto(l) : null }, escolhas = () => t.acha((p) => p['data-cx-chip'] !== undefined).map(t.texto), sai = () => t.acha((p, tipo) => tipo === 'button' && /^Back to my cartoon$/.test(t.texto({ props: p })))[0]
    campo().props.onChange({ target: { value: TELA } }); await t.assenta(); const antes = escolhas(); assert.equal(linha(), null); await t.clica(t.acha((p) => p['data-testid'] === 'fluxo-ideia-segue')[0], 'gerar'); await t.ate(sai, 'os planos'); assert.equal(linha(), null, 'enquanto ela não fecha, nada muda'); await t.clica(sai(), 'voltar ao desenho')
    assert.deepEqual([campo().props.value, escolhas(), sai(), linha(), t.de(FILMES).length, t.de('/api/kids-cartoon/story').length], [TELA, antes, undefined, 'Your text is saved. This one comes with a plan.View plans', 0, 0]); t.fala()
  },
  ninguem: async (troca) => {
    const conta = livre(0), { g } = await ateAParede(conta, {}, { troca }); voltaDosPlanos(g); const daAba = aba(g); g.fala()
    { const c = await caixa(conta, { sessao: daAba, quem: 'u2', troca }); assert.deepEqual([c.valor(), c.linha()], ['', null], 'outra conta na mesma aba'); c.campo().props.onChange({ target: { value: TEXTO } }); await c.assenta(); assert.equal(c.linha(), null, 'nem escrevendo a mesma frase'); c.fala() }
    { const velho = daAba.map(([k, v]) => [k, k === GUARDADO || k === RECADO ? JSON.stringify({ ...JSON.parse(v), ...(k === GUARDADO ? { em: Date.now() - 2 * 3600_000 - 1 } : { at: Date.now() - 2 * 3600_000 - 1 }) }) : v]), c = await caixa(conta, { sessao: velho, troca }); assert.equal(c.linha(), null, 'duas horas depois, a linha não volta'); c.fala() }
    { const c = await caixa(conta, { quem: null, troca }); await c.pede({}); const foi = await c.gera(); assert.match(foi, /^\/signup\?/); assert.deepEqual([c.linha(), aba(c).some(([k]) => k === GUARDADO)], [null, false], 'visita: o cadastro de sempre, e nada guardado por esta peça'); c.fala() }
    // pagou e o filme foi aceito: a próxima caixa abre limpa
    { const rico = livre(300), pedido = '/studio/create?' + new URLSearchParams({ engine: 'seedance', prompt: TEXTO, duration: '35', script_mode: 'verbatim', autoanalyze: '1', studio: '1' }), n = await gerador(rico, pedido, [...daAba.filter(([k]) => !k.startsWith('kineo:autoanalyze')), [CLIQUE, JSON.stringify({ t: Date.now(), engine: 'seedance', prompt: TEXTO, language: 'en' })]], { troca, extra: (c, corpo) => (c === ANALISE ? [{ title: 'The fox', summary: 's', niche: 'nature', scenePlan: ['a'], hook: 'h', voiceover_script: TEXTO, scenes: [{ voiceover: TEXTO }], hashtags: ['#fox'] }] : c === FILMES ? [{ fal_request_ids: ['r1'], fal_model: 'm', scene_captions: ['x'], voiceover_script: TEXTO, scenes: [], generationId: corpo.generationId }] : null) })
      await n.ate(() => n.de(FILMES).length, 'o filme foi pedido'); await n.assenta(8); assert.deepEqual(aba(n).filter(([k]) => k === GUARDADO || k === RECADO), [], 'nada do pedido velho fica'); n.fala() }
  },
  alto: async (troca) => {
    const css = le(PAINEL, troca), estreito = css.slice(css.indexOf('@media (max-width: 480px) {'), css.indexOf('\n}\n', css.indexOf('@media (max-width: 480px) {'))), regra = (r) => { assert.ok(estreito.includes(r), r) }
    regra(':has(.ct-buy-credits) [data-saldo-frase] { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }'); regra(':has(.ct-buy-credits) [data-saldo-curto] { display: inline !important; }'); assert.doesNotMatch(le(FLUXO, troca), /\.fa-marca span[^{]*\{ display:none/, 'o nome da marca não some')
    const fundos = [...le(CORES, troca).matchAll(/\n\.site-film-edition span:not[^{]+\{([^}]+)\}/g)].filter(([, corpo]) => /background: var\(--sp-action\)!important/.test(corpo)); assert.equal(fundos.length, 1); assert.match(fundos[0][1], /color: var\(--sp-action-ink\)!important/, 'fundo cheio, letra escura')
  },
  parada: async (troca) => {
    const conta = livre(100), pedido = (prompt) => '/studio/create?' + new URLSearchParams({ engine: 'seedance', prompt, duration: '35', script_mode: 'ai', autoanalyze: '1', studio: '1' })
    // um link no lugar do texto: ninguém escreve, e a cortina não fica
    { const link = 'https://example.com/story', t = await gerador(conta, pedido(link), [], { troca }); assert.equal(escreve(t), true); await new Promise((r) => setTimeout(r, 1300)); assert.deepEqual(t.idas, []); await t.ate(() => t.idas.length, 'em dois segundos, de volta'); assert.deepEqual([t.idas, escritas(t)], [['/create/film'], 0]); await t.assenta(2); assert.equal(escreve(t), false); const daAba = aba(t); t.fala(); const c = await caixa(conta, { sessao: daAba, troca }); assert.deepEqual([c.valor(), c.linha()], [link, null], 'o texto está lá, e com crédito não há linha'); c.fala() }
    // o roteiro anda: a cortina fica o tempo que for
    { const t = await gerador(conta, pedido(TEXTO), [], { troca, extra: (c) => (c === ESCRITOR ? new Promise(() => {}) : null) }); await t.ate(() => t.de(ESCRITOR).length, 'o roteiro anda'); await new Promise((r) => setTimeout(r, 2600)); await t.assenta(2); assert.deepEqual([t.idas, escreve(t)], [[], true]); t.fala() }
    // SEGUNDA-IDEIA-2812 — a MESMA ideia, com o filme dela em curso, leva à Library, mesmo de quem tocou na tela enquanto esperava (a ideia nova está na cena "espera")
    { let solta; const t = await gerador(livre(0), pedido(TEXTO), [], { troca, extra: (c) => (c === '/api/compose/active' ? new Promise((ok) => { solta = () => ok([{ state: 'rendering', started_at: new Date(Date.now() - 60_000).toISOString() }]) }) : null) }); globalThis.window.dispatchEvent(new Event('pointerdown')); marca(t, TEXTO); solta(); await t.ate(() => emCurso(t), 'espera pelo filme'); assert.deepEqual([t.idas, Boolean(parede(t)), escritas(t)], [[], false, 0]); t.fala() }
    // a tela congelada que o navegador traz de volta não fica parada
    { const t = await gerador(livre(0, 1), pedido(TEXTO), [], { troca }); await t.ate(() => t.idas.length, 'os planos'); assert.deepEqual(t.idas.map(comTentativa), [PLANOS]); await new Promise((r) => setTimeout(r, 2400)); assert.equal(t.idas.length, 1, 'a ida aos planos não é cancelada'); globalThis.window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true })); await t.assenta(2); assert.deepEqual([comTentativa(t.idas[0]), ...t.idas.slice(1)], [PLANOS, '/create/film']); t.fala() }
  },
  // SEGUNDA-IDEIA-2812 — outra ideia (ou a mesma) enquanto o filme ainda está sendo feito, sem crédito para o próximo
  espera: async (troca) => {
    const ESTADO = '/api/compose/active', fazendo = (c) => (c === ESTADO ? [{ state: 'rendering', started_at: new Date(Date.now() - 60_000).toISOString() }] : null), SENDO_FEITO = /This film is already being made\. It will be in your Library in a few minutes\./
    const aperta = async (c) => { await c.clica(c.acha((p) => p['data-testid'] === 'studio-simple-generate')[0], 'gerar'); await c.assenta(8) }, diz = (c) => c.texto({ props: { children: c.acha((p) => p.role === 'alert') } })
    // ideia nova: do botão aos planos, com o aviso de que o filme continua; nada é escrito, nada vai à Library, e o voltar abre a caixa com o texto
    { const conta = livre(0), c = await caixa(conta, { troca, extra: fazendo }); marca(c, 'Another story, already on its way'); await c.pede({ texto: TEXTO }); const pedido = await c.gera(); c.fala()
      let solta; const g = await gerador(conta, pedido, aba(c), { troca, extra: (x) => (x === ESTADO ? new Promise((ok) => { solta = () => ok(fazendo(ESTADO)) }) : null) }); await g.ate(() => solta, 'pergunta ao servidor'); marca(g, 'Another story, already on its way'); solta(); await g.ate(() => g.idas.length, 'sai'); await g.assenta(4)
      assert.deepEqual([g.idas.map((u) => comTentativa(u).replace(/making=\d{10}$/, 'making=agora')), Boolean(parede(g)), escritas(g)], [[PLANOS + '&making=agora'], false, 0], 'a ideia nova vai aos planos'); g.fala(); await voltou(conta, { endereco: '/create/film', sessao: aba(g), pedido, o: {}, troca }) }
    // sem marca neste navegador (outro aparelho), ou conta que já paga: a tela de antes
    for (const [nome, conta, outra] of [['outro aparelho', livre(0), false], ['assina', creator(0), true], ['a leitura do pagamento falhou', { ...livre(0), entitlementsResolved: false }, true]]) { let solta; const g = await gerador(conta, '/studio/create?engine=seedance&prompt=' + encodeURIComponent(TEXTO) + '&duration=15&script_mode=ai&autoanalyze=1&studio=1&intent_campaign=create_film', [], { troca, extra: (c) => (c === ESTADO ? new Promise((ok) => { solta = () => ok(fazendo(ESTADO)) }) : null) }); await g.ate(() => solta, 'pergunta'); if (outra) marca(g, 'Another story, already on its way'); solta(); await g.ate(() => emCurso(g), nome); assert.deepEqual([g.idas, Boolean(parede(g)), escritas(g)], [[], false, 0], nome); g.fala() }
    // a mesma ideia: fica na caixa, com o texto, e lê que aquele filme já está sendo feito
    { const c = await caixa(livre(0), { troca, extra: fazendo }); await c.pede({}); marca(c, '  ' + TEXTO.toUpperCase() + ' '); const antes = c.de(ESTADO).length; await aperta(c) // a linha do filme em andamento também pergunta, ao abrir
      assert.deepEqual([c.aba.log.pushes.length, c.valor()], [0, TEXTO], 'a mesma ideia não sai da caixa'); assert.match(diz(c), SENDO_FEITO); assert.equal(c.de(ESTADO).length - antes, 1, 'uma pergunta só')
      await c.pede({ texto: TEXTO + ', and falls in love with the cold' }); await c.gera(); c.fala() } // mudou a ideia: segue
    // sem prova de que está sendo feito, ou com crédito para outro, nada segura
    for (const [nome, conta, extra] of [['o servidor não vê filme', livre(0), null], ['o servidor não responde', livre(0), (c) => (c === ESTADO ? [{}, 500] : null)], ['tem crédito para outro', livre(500), fazendo], ['assina', creator(0), fazendo]]) {
      const c = await caixa(conta, { troca, ...(extra ? { extra } : {}) }); await c.pede({}); marca(c, TEXTO); await c.gera(); assert.doesNotMatch(diz(c), SENDO_FEITO, nome); c.fala()
    }
    // o servidor não volta: a consulta tem prazo, e o pedido segue sozinho
    { const c = await caixa(livre(0), { troca, extra: (x) => (x === ESTADO ? new Promise(() => {}) : null) }); await c.pede({}); marca(c, TEXTO); await aperta(c); await new Promise((r) => setTimeout(r, 4_300)); await c.assenta(6); assert.equal(c.aba.log.pushes.length, 1, 'a consulta tem prazo'); assert.doesNotMatch(diz(c), SENDO_FEITO); c.fala() }
  },
}

// as frases novas existem nas línguas do menu, com os mesmos números, e nenhuma traz preço escrito
const textos = JSON.parse(fs.readFileSync('lib/ui/fluxoACopy.json', 'utf8')), marcas = (s) => s.split('{n}').length
for (const chave of ['This film is already being made. It will be in your Library in a few minutes. Write a new idea to make another one.', 'Your text is saved. This film needs {n} more credits.', 'Your text is saved. This film needs {n} more credit.', 'Your text is saved.']) for (const [l, d] of Object.entries(textos)) { assert.ok(d[chave], l + ': ' + chave); assert.equal(marcas(d[chave]), marcas(chave), l + ': ' + chave); assert.doesNotMatch(d[chave], /\d/) }

const contraprovas = [
  ['deixa a página antiga no histórico', GERADOR, "History.prototype.replaceState.call(window.history, window.history.state, '', caixaDoPedidoRef.current)", "History.prototype.replaceState.call(window.history, window.history.state, '', '/studio/create')", 'fecha'],
  ['não chega aos planos', GERADOR, "const salvo = saveStudioDraftNow(episodeOffer)\n    const destino = withIntentCampaign('/pricing')", "const salvo = saveStudioDraftNow(episodeOffer)\n    const destino = '/library'", 'fecha'],
  ['a caixa não guarda o pedido', EDITOR, '      guardarPedidoDaCaixa(actor, t, ', '      void (actor, t, ', 'fecha'],
  ['volta sem os ajustes', VOLTA, "leaveFilmForLibrary(dono, base.rascunho, undefined, base.busca)", "leaveFilmForLibrary(dono, { ...base.rascunho, duration: 60, look: undefined }, undefined, base.busca)", 'fecha'],
  ['a linha some', EDITOR, "...(naFalta ? { parado:", "...(false ? { parado:", 'fecha'],
  ['a linha diz o preço, e não o que falta', EDITOR, 'preco - saldoAgora', 'preco', 'fecha'],
  ['voltar no navegador não acha o pedido', GERADOR, 'pedidoParadoRef.current === prompt.trim() ? guardarParaACaixa(pedidoParadoRef.current) : null', 'false ? guardarParaACaixa(prompt) : null', 'volta'],
  ['recarregar perde os ajustes', GERADOR, '        if (jaParou(initialUserId, key)) { irParaACaixa(guardarParaACaixa(key)); return }', '        ', 'volta'],
  ['recarregar vai duas vezes', GERADOR, '        if (deSaidaRef.current) return // SAIDA-DA-PAREDE-2712 — este', '        // este', 'volta'],
  ['dos planos volta só o texto', GERADOR, "caixaDoPedidoRef.current ?? enderecoDoPedido(prompt) ?? '/create/film') } catch", "enderecoDoPedido(prompt) ?? '/create/film') } catch", 'volta'],
  ['o endereço de antes se perde', VOLTA, "if (!/[?&]checkout_return=/.test(search)) return search", "return ''", 'volta'],
  ['a foto muda o preço e a linha não sabe', BOTAO, 'advanced.starActive || advanced.surcharge ?', 'false ?', 'linha'],
  ['a linha diz um número que o botão não confirma', BOTAO, 'const parado = c.parado && (custo === null || ', 'const parado = c.parado && (', 'fecha'],
  ['a recarga antiga voltou', GERADOR, 'function openOutOfCreditsModal(', 'const antiga = <UpgradeModal />; function openOutOfCreditsModal(', 'assina'],
  ['a linha fica depois do crédito', EDITOR, "    window.addEventListener('creditsChanged', reler)\n", '', 'linha'],
  ['a linha persegue outra ideia', EDITOR, ' && aindaEhOProximo(texto, parou.texto)\n', '\n', 'linha'],
  ['quem assina é mandado aos planos', LINHA, 'c.contaPaga ? <BuyCreditsLink', 'false ? <BuyCreditsLink', 'assina'],
  ['o 1080p não volta', EDITOR, '    if (saved.hd1080) setHd1080Escolhido(true)', '    if (false) setHd1080Escolhido(true)', 'assina'],
  ['o pagamento perde o pedido', GERADOR, "vinculado ? editorPlansHref(destino, initialUserId, 'film', id) : destino", 'destino', 'assina'],
  ['o episódio volta sem o endereço dele', VOLTA, 'CAIXA + base.busca : null', 'CAIXA : null', 'episodio'],
  ['o episódio aberto direto perde o filme de antes', GERADOR, '...(origem ? { origem } : {}) }, credits)', '...{} }, credits)', 'episodio'],
  ['fechar os planos do desenho não diz nada', DESENHISTA, '  function dismissPlans() {\n    setPlanOwner(null)\n    setFechouPlanos(true)\n', '  function dismissPlans() {\n    setPlanOwner(null)\n', 'desenho'],
  ['a linha aparece para outra conta', VOLTA, 'dono && g?.dono === dono', 'dono && g', 'ninguem'],
  ['o pedido não vence', VOLTA, 'PRAZO = 2 * 3600_000', 'PRAZO = 99 * 3600_000', 'ninguem'],
  ['o filme aceito deixa o pedido para trás', GERADOR, '        esquecerPedidoDaCaixa(initialUserId)\n', '', 'ninguem'],
  ['o nome da marca some no celular', FLUXO, '  .fa .fa-topo .fa-direita .ct-buy-credits', '  .fa .fa-topo:has(.ct-buy-credits) .fa-marca span:last-child { display:none; }\n  .fa .fa-topo .fa-direita .ct-buy-credits', 'alto'],
  ['o saldo por extenso empurra a marca', PAINEL, '[data-saldo-curto] { display: inline !important; }', '[data-saldo-curto] { }', 'alto'],
  ['a etiqueta volta a ter letra da cor do fundo', CORES, 'background: var(--sp-action)!important; color: var(--sp-action-ink)!important; box-shadow: none!important;\n}\n.site-film-edition :is(p', 'background: var(--sp-action)!important; box-shadow: none!important;\n}\n.site-film-edition :is(p', 'alto'],
  ['a cortina fica para sempre', CORTINA, 'if (seguidas === 2) agora.current.sair()', '', 'parada'],
  ['a cortina não espera quem escreve', GERADOR, "{phase === 'idle' && <NadaAndando", '{<NadaAndando', 'parada'],
  ['a ida aos planos é cancelada', GERADOR, '      deSaidaRef.current = true\n      const planos = ideiaNovaNaEsperaRef', '      const planos = ideiaNovaNaEsperaRef', 'parada'],
  ['a ideia nova volta a cair na Library', GERADOR, " && qualIdeia(pergunta.conta, key, Date.now()) === 'nova') {", ' && false) {', 'espera'],
  ['o que não se sabe vira ideia nova', GERADOR, "qualIdeia(pergunta.conta, key, Date.now()) === 'nova'", "qualIdeia(pergunta.conta, key, Date.now()) !== 'mesma'", 'espera'],
  ['a consulta não tem prazo', 'lib/growth/segundaIdeia2812.ts', 'Promise.race([leitura, prazo])', 'leitura', 'espera'],
  ['os planos não dizem que o filme continua', GERADOR, '          ideiaNovaNaEsperaRef.current = true\n', '', 'espera'],
  ['a mesma ideia sai da caixa', EDITOR, "qualIdeia(actor, t, Date.now()) === 'mesma') {", 'false) {', 'espera'],
  ['quem tem crédito é segurado', EDITOR, 'saldo !== null && saldo < preco && ', '', 'espera'],
  ['segura sem prova do servidor', EDITOR, '      if (fazendo) {', '      if (true) {', 'espera'],
  ['a mesma ideia com outra caixa vira ideia nova', 'lib/growth/segundaIdeia2812.ts', ".toLowerCase().replace(", '.replace(', 'espera'],
  ['tocar na cortina prende', GERADOR, "if (pergunta.agiu && searchParams?.get('studio') !== '1')", 'if (pergunta.agiu)', 'parada'],
  ['a tela congelada fica', CORTINA, "const congelada = (e: PageTransitionEvent) => { if (e.persisted) agora.current.sair() }", 'const congelada = () => {}', 'parada'],
]
const [soCena, semContra] = process.argv.slice(2), rodar = Object.keys(cenas).filter((c) => !soCena || c === soCena); assert.ok(rodar.length, 'cena que não existe')
const fala = [console.error, console.warn], calada = () => { [console.error, console.warn] = fala }
for (const nome of rodar) { try { await cenas[nome]() } catch (e) { calada(); e.message = `cena "${nome}": ${e.message}`; throw e } }
let vivas = 0, acusadas = 0; const [qual, de] = /^\d\/\d$/.test(semContra ?? '') ? semContra.split('/').map(Number) : [1, 1]
if (semContra !== '0') for (const c of contraprovas.filter((c) => rodar.includes(c[4])).filter((_, i) => i % de === qual - 1)) { try { await cenas[c[4]](c); calada(); vivas++; console.log('CONTRAPROVA VIVA: ' + c[0]) } catch (e) { calada(); if (/sem âncora única/.test(e.message)) throw e; acusadas++; if (process.env.MOSTRA) console.log('acusada: ' + c[0] + ' · ' + String(e.message).split('\n')[0].slice(0, 140)) } }
assert.equal(vivas, 0, `${vivas} contraprova(s) sem acusar`)
console.log(`fechou os planos e voltou ao texto: ${rodar.length} cenas certas, ${acusadas} contraprovas acusadas`)
process.exit(0)
