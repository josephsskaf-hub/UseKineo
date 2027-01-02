// FILME-EM-ANDAMENTO-2812 — quem está na caixa de criar com um filme sendo feito vê uma linha acima dela, com o tempo que falta, e um toque abre a espera com as fotos da história.
// As telas são as de verdade (a caixa do Film, a do Cartoon e a pílula que faz a pergunta); o servidor, o relógio e o navegador são de mentira. Sem rede.
//   anda:    com id e sem id, nas duas telas: a linha, o toque, a espera por cima da caixa; nada navega, nenhum filme começa, o texto fica;
//   tempo:   quanto falta: a faixa medida menos os minutos que passaram, contados de quando o filme nasceu;
//   fotos:   só entra na espera a foto que passou nas duas conferências; a pergunta segue a sonda, sem relógio próprio;
//   pronto:  a linha muda, e o filme passa ali mesmo, com som só para quem pediu; quem já viu não lê de novo;
//   texto:   ver o filme não custa o que a pessoa escreveu: a ideia, o personagem, o tamanho e a história em revisão;
//   voltar:  o voltar do navegador fecha a camada e mais nada; fechou de outro jeito, o próximo voltar sai da página num aperto só;
//   atras:   o que tocava na página para quando a camada abre, e os fundos mudos seguem;
//   conta:   trocou a conta nesta aba: a espera fecha, nada da primeira aparece para a segunda, nem a resposta que ainda vinha;
//   nada:    sem filme, visita, servidor fora, filme que falhou: nada na tela e nenhuma pergunta a mais;
//   lugar:   o filme some com a pessoa escrevendo: o lugar da linha fica; e o que está em cima cede a altura exata dela;
//   chave:   em 'off', a tela é a de antes e o servidor não é perguntado; fora da tela de criar a pílula é a de sempre;
//   linguas: as frases existem nas oito línguas do menu, com os mesmos números.
// Rodar uma parte só: node scripts/test-filme-em-andamento-na-criacao-2812.mjs <cena> [0 = sem contraprovas]
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { DESENHO, FILMES, GERADOR, le, pessoa, tela } from './test-support/pessoa-na-tela-2712.mjs'
import { abrir } from './test-support/tela-viva-2312.mjs'

const CARD = 'components/video/WaitingFilm3112.tsx', PLAYER = 'components/video/FilmReadyNotice1112.tsx', PERGUNTAS = 'lib/create/useFilmeEmAndamento2812.ts', VOLTAR = 'lib/ui/voltarFecha.ts', CAIXA = 'components/create/StudioNaMoldura.tsx', TELA = 'components/fluxoA/FilmeNoFluxo.tsx', CARTOON = 'components/fluxoA/CartoonNoFluxo.tsx', LINHA = 'components/fluxoA/FilmeEmAndamento.tsx', REGRA = 'lib/create/filmeEmAndamento2812.ts', PILULA = 'components/ActiveRenderPill.tsx', CSS = 'components/fluxoA/filmeEmAndamento.css', VIVO = 'components/fluxoA/studioVivo.css', TEXTOS = 'lib/ui/fluxoACopy.json'
const TEXTO = 'A paper boat crosses the city at night', GERACAO = '33333333-3333-4333-8333-333333333333', GERACAO_B = '55555555-5555-4555-8555-555555555555', FILME = '44444444-4444-4444-8444-444444444444', ATIVO = '/api/compose/active', LISTA = '/api/renders/in-flight', FOTOS = '/api/film-preview/first', CAPAS = '/api/film-preview/covers'
const ha = (s) => new Date(Date.now() - s * 1000).toISOString(), foto = (n) => `https://fotos.exemplo.test/${n}.webp`
const cenasNoMotor = (s = 70, mais = {}) => ({ state: 'rendering', render_id: null, resumable: false, stage: 'ai_scenes', started_at: ha(s), quality: 'cinematic_ai', duration: 15, ...mais }), montagem = (s = 10, mais = {}) => ({ state: 'rendering', render_id: 'r-1', resumable: true, started_at: ha(s), quality: 'cinematic_ai', duration: 15, ...mais })
const pronto = { state: 'completed', owner_id: 'u1', nao_visto: true, video_id: FILME, video_url: 'https://fotos.exemplo.test/f.mp4', thumbnail_url: 'https://fotos.exemplo.test/capa.webp', title: 'The paper boat', series_seed: 'The paper boat', completed_at: ha(5), render_id: 'r-1' }
const conta = { credits: 0, plan: 'free', hasPaid: false, isStarter: false, isCreator: false, isStudio: false, entitlementsResolved: true, entitlementTier: 'free', filmsDelivered: 0, trialActive: false, seedance15: true, kineo1: false }

/** O histórico do navegador: a página de antes, esta, e o que ela puser. Voltar avisa a página um pouco depois, como o de verdade. Antes do começo dela, a pessoa saiu. `sobra` = recarregou com a camada aberta; 2 = e chega um aviso fora de hora no meio da saída. */
function historico(h, url, sobra) {
  const doNext = (u) => ({ url: u, state: { __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: [u] } }), pilha = [doNext('/library'), doNext(url), ...(sobra ? [{ url, state: { ...doNext(url).state, camada: true } }] : [])], troca = h.replaceState
  let i = pilha.length - 1
  const anda = (n) => setImmediate(() => { if (pilha[i + n]) { i += n; globalThis.window.dispatchEvent({ type: 'popstate', state: pilha[i].state }) } })
  Object.defineProperties(h, { state: { get: () => pilha[i].state }, length: { get: () => pilha.length } })
  Object.assign(h, { pilha, onde: () => i, back: () => { if (sobra === 2) anda(0); anda(-1) }, forward: () => anda(1), pushState: (state, _t, u) => { pilha.splice(++i, 99, { url: u ?? pilha[i - 1].url, state }) }, replaceState: (state, t, u) => { pilha[i] = { url: u ? String(u) : pilha[i].url, state }; troca(state, t, u) } })
}

/** Uma tela de criar com o servidor neste estado. `srv` muda durante a cena; `sonda()` faz passar os 15 s da pílula. */
async function criar(ativo, { onde = 'film', busca = '', sobra = false, quem = 'u1', visita = quem === null, troca, local = {}, sessao = [], srv = {}, mais = {}, escreve = TEXTO } = {}) {
  Object.assign(srv, { ativo, nasceu: 70, etapa: 'scenes', fotos: [1, 2, 3].map((cena) => ({ cena, url: foto(cena) })), fora: [], nitida: () => true, ...srv })
  const casa = async (c, corpo, endereco) => {
    // a resposta é a de quando perguntaram, mesmo que chegue depois
    if (c === ATIVO) { const a = srv.ativo; await srv.sonda; if (a === 'rede') throw new TypeError('rede'); return typeof a === 'number' ? [{ error: 'x' }, a] : [a] }
    if (c === LISTA) { const lista = srv.lista ?? { films: [{ id: GERACAO, started_at: ha(srv.nasceu), stage: srv.etapa }] }; await srv.espera; return [lista] }
    if (c === FOTOS) return [{ fotos: srv.fotosDe?.[endereco.split('?g=')[1]] ?? srv.fotos, fora: srv.fora }]
    if (c === CAPAS) return srv.capas === 'fora' ? [{ error: 'x' }, 503] : [{ capas: corpo.urls.map((url) => ({ url, nitida: srv.nitida(url) })) }]
    if (c === '/api/kids-cartoon/story') return [{ script: 'Fynn finds a cold lamp. He breathes on it once, and the whole street wakes up.', caption: '' }]
    return c === '/api/credits' || c === '/api/me/credits' ? [srv.plano ? { ...conta, credits: 300 } : conta] : c === '/api/me/plan' ? [{ plan: 'free' }] : c === '/api/kids-venda/status' ? [{ cartoon_plan: srv.plano === true, free_film: false }] : null
  }
  const relogios = []; globalThis.setInterval = (f, ms) => { const r = { f, ms, vivo: true }; relogios.push(r); return r }; globalThis.clearInterval = (r) => { if (r) r.vivo = false } // nenhum relógio anda sozinho
  const voltas = new Set(), guardado = { *[Symbol.iterator]() {
    historico(globalThis.history, '/create/' + onde + busca, sobra)
    for (const [k, v] of Object.entries(local)) globalThis.localStorage.setItem(k, v)
    globalThis.document.addEventListener = (n, f) => { if (n === 'visibilitychange') voltas.add(f) }
    globalThis.document.removeEventListener = (n, f) => { if (n === 'visibilitychange') voltas.delete(f) }
    yield* sessao
  } }
  const chegada = { visitor: visita, confirmedCountry: false, draftId: undefined, duration: undefined, verbatim: false, look: undefined, adjustment: '', text: '', language: 'auto', aspect: '9:16', resumed: false }
  const entrega = ['conta do servidor', 'components/video/Entrega3112.tsx','return useContext(Conta)',"return require('@/components/AccountActorContext').useAccountActor()"]
  const fontes = [entrega, ...(troca ? Array.isArray(troca[0]) ? troca : [troca] : [])]
  const t = onde === 'film'
    ? await tela(pessoa(150), CAIXA, { entry: chegada, caixaNova: true, fluxoA: true, showFilmStyle: true, showRecreate: false, showClip: false, motor: 'seedance', campanha: 'create_film', ideiaInicial: '' }, '/create/film' + busca, casa, fontes, guardado, { quem })
    : await tela(pessoa(150), DESENHO, { fluxoA: true, showRecreate: false, showClip: false, visitante: visita, accountId: quem, ...mais }, '/create/cartoon' + busca, casa, fontes, guardado, { quem })
  t.aba.m('@/lib/analytics').trackClosedEvent = (n,m) => t.aba.log.events.push([n,m])
  t.fala(); await t.assenta(8); const react = t.aba.m('react'), usa = react.useRef, refs = new Set(), instante = async () => { await new Promise((r) => setTimeout(r, 5)); await t.assenta() }; react.useRef = (v) => { const r = usa(v); refs.add(r); return r }
  const um = (nome, valor) => t.acha((p) => (valor === undefined ? p[nome] !== undefined : p[nome] === valor))[0], limpo = (no) => (no ? t.texto(no) : null)
  Object.assign(t, {
    srv, campo: () => um('id', 'cx-ideia'), linha: () => um('data-filme') ?? um('className','waiting-watch'), sala: () => t.acha((p, tipo) => tipo === 'dialog' && ['fa-espera-aberta','film-ready-notice'].includes(p.className))[0], vaga: () => um('data-vaga'),
    /** As partes da linha: o que acontece, quanto falta, o convite. */
    diz: () => { const l = t.linha()
      if (l?.props.className === 'waiting-watch') return [t.texto(t.acha((_,tipo) => tipo === 'strong' && _.children === 'Your film is ready')[0]), t.texto(l).replace('▶ ','')]
      return l ? l.props.children.flat().filter((x) => x?.type && x.type !== 'i').map(limpo) : null },
    toca: () => t.clica(t.linha(), 'a linha'), filme: () => t.acha((p, tipo) => tipo === 'video' && (p.className === 'fa-filme' || p.onPlaying && p.src === pronto.video_url))[0], fecha: async () => { await t.clica(um('className','fa-volta') ?? um('className','film-ready-close'), 'Back'); await t.avisa() }, esc: async () => { t.janela().open = false; await t.avisa() },
    /** A janela da camada como o navegador a vê. Quando ela fecha, seja por quem for, o aviso chega à página. */
    janela: () => [...refs].map((r) => r.current).find((e) => e?.tipo === 'dialog'), avisa: async () => { if (t.janela()?.open === false) t.sala().props.onClose(); await t.assenta(); await instante() },
    instante, voltar: async () => { globalThis.history.back(); await instante(); await t.avisa() }, avancar: async () => { globalThis.history.forward(); await instante(); await instante() },
    /** Outra conta (ou ninguém) nesta aba. A tela fica sabendo pelo mesmo lugar de sempre. */
    entra: async (id) => { t.aba.m('@/components/AccountActorContext').useAccountActor = () => id; t.campo().props.onChange({ target: { value: TEXTO + '!' } }); await t.assenta(8) }, quadros: () => t.acha((p, tipo) => tipo === 'img' && String(p.src).startsWith('https://fotos.')).map((n) => n.props.src).filter((s, i, l) => l.indexOf(s) === i),
    vivos: (ms) => relogios.filter((r) => r.vivo && r.ms === ms).length, relogios, voltaAAba: async () => { for (const f of voltas) f(); await t.assenta(8) }, sonda: async () => { for (const r of relogios.filter((x) => x.vivo && x.ms === 15000)) r.f(); await t.assenta(8) },
    eventos: (nome) => t.aba.log.events.filter(([n]) => n === nome).map(([, m]) => m), perguntas: (c) => t.pedidos.filter(([x]) => x === c).length,
  })
  if (escreve) { t.campo().props.onChange({ target: { value: escreve }, currentTarget: { value: escreve } }); await t.assenta(4) }
  return t
}
/** Nada saiu do lugar: nenhuma página nova, nenhum filme pedido, e o texto da pessoa inteiro. */
const parada = (t, nome) => assert.deepEqual([t.idas, t.aba.log.pushes, t.perguntas(FILMES), t.campo().props.value], [[], [], 0, TEXTO], nome + ': o texto fica, nada navega, nenhum filme começa')
/** A tela inteira, para comparar: tags, classes e textos. */
const retrato = (no) => (no == null || typeof no === 'boolean' ? '' : Array.isArray(no) ? no.map(retrato).join('') : typeof no === 'object' ? (typeof no.type === 'string' ? `<${no.type} ${no.props.className ?? ''}>${retrato(no.props.children)}</>` : retrato(no.props.children)) : String(no))
const telaToda = (t) => retrato(t.acha((_, tipo) => tipo === 'main')[0])

const cenas = {
  anda: async (troca) => {
    for (const onde of ['film', 'cartoon']) for (const [nome, ativo, etapa] of [['sem id', cenasNoMotor(), 'Filming your scenes'], ['com id', montagem(), 'Putting your final film together'], ['começando', { state: 'none', starting_at: ha(20) }, 'Getting your scenes ready to film']]) {
      const t = await criar(ativo, { onde, troca, srv: { etapa: nome === 'com id' ? 'final_cut' : 'scenes' } }), oque = `${onde}, ${nome}`
      assert.deepEqual(t.diz(), ['Your film is being made', nome === 'começando' ? 'it just started' : '2–4 min left', 'See it'], oque); assert.equal(t.sala(), undefined, 'a espera só abre com o toque'); assert.equal(t.linha().type, 'button'); assert.equal(t.perguntas(FOTOS), 0)
      await t.toca(); await t.assenta(6); assert.ok(t.sala(), oque + ': um toque abre a espera')
      const dito = t.texto(t.sala()); assert.ok(dito.includes('Your film is being made') && dito.includes(etapa), `${oque}: ${dito}`); if (nome !== 'começando') assert.match(dito, /2–4 min left/)
      assert.match(dito, nome === 'começando' ? /Keep this tab open until we confirm/ : /we keep making it\. It will be in your Library/, 'antes do aceite, a tela não promete terminar sozinha')
      assert.deepEqual(t.quadros(), [1, 2, 3].map(foto), oque + ': as fotos da história'); parada(t, oque)
      assert.deepEqual(t.eventos('active_render_pill_shown').map((e) => [e.state, e.path]), [['rendering', '/create/' + onde]]); assert.deepEqual(t.eventos('active_render_pill_clicked').map((e) => [e.action, e.same_screen, e.path]), [['wait', true, '/create/' + onde]])
      await t.fecha(); assert.equal(t.sala(), undefined); assert.ok(t.linha()); parada(t, oque + ', de volta')
      const linha = telaToda(t).indexOf('fa-andando'); assert.ok(linha > 0 && linha < telaToda(t).indexOf('fa-caixa'), 'acima da caixa')
    }
  },
  tempo: async (troca) => {
    const m = abrir({ fontes: troca ? { [troca[1]]: le(troca[1], troca) } : {} }).m, diz = (min, segundos = 15, motor = 'cinematic_ai') => m(REGRA.replace(/\.ts$/, '')).linhaDoFilme2812({ comecouEm: 0, agora: min * 60_000, segundos, motor }).split(' · ')[1], medido = m('lib/renderWaitCopy').deriveRenderWaitBounds()
    assert.deepEqual([medido.p50FloorMin, medido.p90CeilingMin], [3, 5], 'a medida mudou: confira esta tabela'); assert.deepEqual([0, .9, 1, 2.5, 3, 4.9, 5, 40].map((x) => diz(x)), ['3–5 min left', '3–5 min left', '2–4 min left', '1–3 min left', 'about 2 min left', 'about 1 min left', 'taking longer', 'taking longer'])
    assert.deepEqual([0, 4, 5, 9, 10].map((x) => diz(x, 60)), ['5–10 min left', '1–6 min left', 'about 5 min left', 'about 1 min left', 'taking longer'], 'outra duração'); assert.equal(diz(0, 15, 'cinematic_hollywood'), '5–10 min left', 'o Kling demora mais'); assert.equal(diz(-3), '3–5 min left', 'relógio do aparelho atrasado'); assert.equal(diz(NaN), '3–5 min left'); assert.equal(diz(2, null), 'it just started')
    assert.ok(le(GERADOR).includes("renderWaitStageFootnoteForDuration(filmagemLenta ? null : duration, 'Usually ready in 5–10 minutes.')"), 'a faixa sem medida é a da sala de espera')
    // a sonda conta a montagem do começo dela; a linha conta do nascimento do filme, e não diz número antes de saber
    { let solta; const t = await criar(montagem(10), { troca, srv: { nasceu: 130, etapa: 'final_cut', espera: new Promise((ok) => { solta = ok }) } }); assert.deepEqual(t.diz(), ['Your film is being made', 'See it']); solta(); await t.assenta(6); assert.deepEqual(t.diz(), ['Your film is being made', '1–3 min left', 'See it']); assert.equal(t.perguntas(LISTA), 1) }
    { const t = await criar(montagem(70), { troca, srv: { lista: { films: [], degraded: true } } }); assert.equal(t.diz()[1], '2–4 min left', 'sem a lista, vale a hora da sonda') }
    { const t = await criar(cenasNoMotor(70), { troca, srv: { lista: { films: [{ id: GERACAO, started_at: ha(200), stage: 'final_cut' }, { id: FILME, started_at: ha(70), stage: 'scenes' }] } } }); assert.equal(t.diz()[1], '2–4 min left', 'com dois filmes, vale o da etapa que a sonda leu') }
  },
  fotos: async (troca) => {
    { const t = await criar(cenasNoMotor(), { troca, srv: { nitida: (url) => url !== foto(2) } }); await t.toca(); await t.assenta(6); assert.deepEqual(t.quadros(), [foto(1), foto(3)], 'a que a conferência de segurança não liberou fica fora')
      // chega mais uma, e outra sai do filme: tudo na próxima leitura da sonda, sem relógio próprio
      const antes = [t.perguntas(FOTOS), t.perguntas(LISTA)]; t.srv.fotos = [{ cena: 1, url: foto(1) }, { cena: 4, url: foto(4) }]; t.srv.fora = [foto(3)]; await t.sonda(); assert.deepEqual(t.quadros(), [foto(1), foto(4)]); assert.deepEqual([t.perguntas(FOTOS), t.perguntas(LISTA)], [antes[0] + 1, antes[1]])
      assert.deepEqual([t.vivos(15000), t.relogios.filter((r) => r.ms !== 15000 && r.ms !== 1000).length], [1, 0], 'um relógio só fala com o servidor') }
    { const t = await criar(cenasNoMotor(), { troca, srv: { capas: 'fora' } }); await t.toca(); await t.assenta(6); assert.deepEqual(t.quadros(), [], 'sem a conferência, nenhuma foto'); assert.ok(t.sala()); t.srv.capas = undefined; await t.sonda(); assert.equal(t.quadros().length, 3, 'e a próxima leitura pede de novo') }
  },
  pronto: async (troca) => {
    const passa = (t, pediu) => {
      const v = t.filme(); assert.ok(v, 'o filme passa ali mesmo')
      const p = v.props
      assert.deepEqual([p.src,p.poster,p.controls,p.playsInline],[pronto.video_url + (pediu ? '' : '#t=0.1'),pronto.thumbnail_url,true,true])
      if (pediu) assert.equal(p.muted,false)
      else assert.deepEqual([p.autoPlay,p.controlsList],[false,'nodownload'])
      assert.match(t.texto(t.sala()), /Your film is ready.*The paper boat/)
      assert.doesNotMatch(t.texto(t.sala()), /min left|we keep making it/)
      return p
    }
    // esperava com as fotos abertas: o filme entra no lugar delas, na capa, sem som de surpresa. Fechou sem ver: a linha continua
    { const t = await criar(cenasNoMotor(), { troca }); await t.toca(); await t.assenta(6); assert.equal(t.filme(), undefined); t.srv.ativo = pronto; await t.sonda(); assert.equal(t.diz(), null, 'sem segundo anúncio na sala'); passa(t, false); parada(t, 'ficou pronto'); assert.equal(t.vivos(15000), 0, 'pronto: ninguém pergunta mais'); await t.fecha(); assert.deepEqual([t.sala(), t.diz()], [undefined, ['Your film is ready', 'Watch your film']], 'não viu: o aviso fica') }
    const t = await criar(pronto, { troca }); assert.deepEqual(t.diz(), ['Your film is ready', 'Watch your film']); assert.deepEqual([t.perguntas(LISTA), t.sala()], [0, undefined]); await t.toca(); const v = passa(t, true)
    // o arquivo que acabou de ficar pronto ainda recusa: tenta de novo, e para
    const esperou = [], relogio = globalThis.setTimeout; let cargas = 0; globalThis.setTimeout = (f, ms) => { esperou.push(ms); f() }; try { for (let i = 0; i < 6; i++) v.onError({ currentTarget: { isConnected: i !== 3, load: () => { cargas++ } } }) } finally { globalThis.setTimeout = relogio } assert.deepEqual([esperou, cargas], [[2000, 4000, 8000, 16000], 3])
    v.onPlaying({currentTarget:{controls:true}}); await t.fecha()
    assert.deepEqual([t.sala(), t.linha()], [undefined, undefined], 'viu e fechou: o cartão sai')
    parada(t, 'fechou')
    assert.deepEqual(t.aba.log.events.filter(([n]) => n.startsWith('film_waiting_card_') || n === 'video_ready_viewed').map(([n]) => n),
      ['film_waiting_card_opened','video_ready_viewed'], 'viu: não conta como dispensado')
    const espera = await criar(cenasNoMotor(), { troca })
    await espera.toca(); espera.srv.ativo = pronto; await espera.sonda()
    espera.filme().props.onPlaying(); await espera.fecha()
    assert.equal(espera.linha(), undefined, 'viu na espera: o cartão não repete')
    assert.deepEqual(espera.eventos('video_ready_viewed').map(e => e.video_id), [FILME])
    const local = Object.fromEntries(t.aba.log.local); assert.equal((await criar(pronto, { troca, local })).linha(), undefined, 'viu: na volta a linha não repete'); assert.equal((await criar({ ...pronto, pendentes:[{id:FILME,src:'',readyAt:Date.now()}] }, { troca })).linha(), undefined, 'sem o arquivo não há o que tocar'); assert.ok((await criar({ ...pronto, video_id: GERACAO }, { troca, local })).linha(), 'outro filme pronto ganha a dele')
    const visto = await criar(pronto, { troca, local: { 'kineo:first-film-ready-viewed:1012:u1': FILME } }); assert.deepEqual([visto.linha(), visto.eventos('active_render_pill_shown').length], [undefined, 0], 'viu o filme na tela do gerador: nem linha, nem medida de quem viu a linha'); assert.ok((await criar(pronto, { troca, local: { 'kineo:first-film-ready-viewed:1012:outra-conta': FILME } })).linha())
  },
  texto: async (troca) => {
    // o endereço que já escolhe o personagem abre sempre nele, sem a ideia de antes: sair dali custaria o que a pessoa escreveu
    const escolhas = (t) => [t.campo().props.value, ...t.acha((p) => p['data-cx-chip'] !== undefined).map(t.texto)], monta = () => criar(pronto, { onde: 'cartoon', troca, mais: { personagemInicial: 'fynn' }, srv: { plano: true } }), um = (t, nome, valor) => t.acha((p) => p[nome] === valor)[0]
    { const t = await monta(); await t.clica(um(t, 'data-cx-chip', 'duracao'), 'o tamanho'); await t.clica(um(t, 'data-kids-duration', '60'), '60 s'); const antes = escolhas(t); assert.ok(antes[0] === TEXTO && antes.includes('60 s') && antes.includes('Fynn'), antes.join(' | ')); await t.toca(); parada(t, 'vendo'); t.filme().props.onPlaying({currentTarget:{controls:true}}); await t.fecha(); parada(t, 'viu'); assert.deepEqual(escolhas(t), antes, 'a ideia, o personagem e o tamanho') }
    { const t = await monta(), minha = 'Fynn finds a cold lamp. He breathes on it twice, because the first time he sneezed.'; await t.clica(um(t, 'data-testid', 'fluxo-ideia-segue'), 'escrever a história'); await t.ate(() => um(t, 'data-kids-story', '1'), 'a história para revisar'); t.campo().props.onChange({ target: { value: minha } }); await t.assenta(4); await t.toca(); t.filme().props.onPlaying({currentTarget:{controls:true}}); await t.fecha(); assert.deepEqual([t.campo().props.value, um(t, 'data-kids-story', '1') !== undefined, t.idas, t.aba.log.pushes, t.perguntas(FILMES)], [minha, true, [], [], 0], 'a história que ela mexeu') }
  },
  voltar: async (troca) => {
    const h = () => globalThis.history, onde = () => h().onde(), escolhas = (t) => t.acha((p) => p['data-cx-chip'] !== undefined).map(t.texto)
    for (const [tela, busca, ativo] of [['film', '?utm_source=a', cenasNoMotor()], ['cartoon', '?character=fynn&utm_source=a', pronto]]) {
      const t = await criar(ativo, { onde: tela, busca, troca, mais: tela === 'cartoon' ? { personagemInicial: 'fynn' } : {} }), nome = ativo.state + ': ', doNext = h().state; assert.equal(onde(), 1)
      if (tela === 'cartoon') for (const [p, v] of [['data-cx-chip', 'duracao'], ['data-kids-duration', '60']]) await t.clica(t.acha((x) => x[p] === v)[0], v); const dela = escolhas(t); if (tela === 'cartoon') assert.ok(dela.includes('60 s') && dela.includes('Fynn'), dela.join(' | '))
      await t.toca(); const { camada, ...resto } = h().state; assert.deepEqual([onde(), h().pilha[2]?.url, resto, camada], [2, '/create/' + tela + busca, doNext, true], nome + 'uma volta a mais, no mesmo endereço e com o estado do Next')
      await t.voltar(); assert.deepEqual([t.sala(), onde(), escolhas(t)], [undefined, 1, dela], nome + 'voltar fecha a camada, e só ela: o personagem e o tamanho ficam'); parada(t, nome + 'voltou')
      if (ativo === pronto) {
        assert.equal(t.linha(),undefined,'saiu pelo Voltar, o mesmo cartão não volta')
        for (const botao of ['fechar','Escape']) {
          const outro = await criar(pronto, { onde:tela, busca, troca })
          await outro.toca()
          if (botao === 'Escape') { outro.sala().props.onCancel({preventDefault(){}}); await outro.avisa() }
          else await outro.fecha()
          assert.deepEqual([outro.sala(),outro.linha(),onde()],[undefined,undefined,1],botao)
        }
        continue
      }
      await t.toca(); await t.fecha(); assert.deepEqual([t.sala(), onde()], [undefined, 1], nome + 'o botão fecha e tira a volta'); await t.toca(); assert.deepEqual([onde(), h().length], [2, 3], nome + 'abrir de novo não soma'); await t.esc(); assert.deepEqual([t.sala(), onde()], [undefined, 1], nome + 'Escape também')
      await t.toca(); await t.voltar(); await t.avancar(); assert.deepEqual([t.sala(), onde()], [undefined, 1], nome + 'avançar até uma camada fechada não deixa volta sobrando'); parada(t, nome + 'fechou'); await t.voltar(); assert.equal(onde(), 0, nome + 'e o próximo voltar sai, num aperto só')
    }
    // o roteiro que ela mexeu continua, e o filme visto conta como visto
    { const t = await criar(pronto, { onde: 'cartoon', busca: '?character=fynn', troca, mais: { personagemInicial: 'fynn' }, srv: { plano: true } }), um = (nome, valor) => t.acha((p) => p[nome] === valor)[0], minha = 'Fynn finds a cold lamp. He breathes on it twice, because the first time he sneezed.'
      await t.clica(um('data-testid', 'fluxo-ideia-segue'), 'escrever a história'); await t.ate(() => um('data-kids-story', '1'), 'a história para revisar'); t.campo().props.onChange({ target: { value: minha } }); await t.assenta(4); await t.toca(); t.filme().props.onPlaying({currentTarget:{controls:true}}); await t.voltar(); assert.deepEqual([t.sala(), t.campo().props.value, um('data-kids-story', '1') !== undefined, onde(), t.linha()], [undefined, minha, true, 1, undefined], 'voltou do filme para o roteiro dela') }
    // a camada saiu sozinha: o filme sumiu, trocou a conta, saiu da conta
    for (const [nome, sai] of [['o filme sumiu', async (t) => { t.srv.ativo = { state: 'none' }; await t.sonda() }], ['outra conta', (t) => t.entra('u2')], ['saiu da conta', (t) => t.entra(null)]]) { const t = await criar(cenasNoMotor(), { troca }); await t.toca(); assert.equal(onde(), 2); await sai(t); await t.avisa(); assert.deepEqual([t.sala(), onde()], [undefined, 1], nome + ': a volta sai junto') }
    // a página mudou de endereço com a camada aberta: ninguém desfaz a mudança. Recarregou com ela aberta: a volta não sobra
    { const t = await criar(cenasNoMotor(), { troca }); await t.toca(); h().pushState({ __NA: true }, '', '/studio/create'); await t.aba.desmontar(); await t.instante(); assert.deepEqual([onde(), h().pilha[3].url], [3, '/studio/create'], 'a página nova fica') }
    for (const sobra of [1, 2]) { const t = await criar(cenasNoMotor(), { troca, sobra }); await t.avisa(); assert.deepEqual([t.sala(), onde()], [undefined, 1], 'recarregou: sai uma volta, e uma só') }
  },
  atras: async (troca) => {
    for (const ativo of [cenasNoMotor(), pronto]) {
      const t = await criar(ativo, { onde: 'cartoon', troca }), midia = (m) => ({ paused: false, muted: false, loop: false, pause() { this.paused = true }, ...m }), capitulo = midia(), semSom = midia({ muted: true }), fundo = midia({ muted: true, loop: true })
      globalThis.document.querySelectorAll = (s) => (s === 'video,audio' ? [capitulo, semSom, fundo] : []); await t.toca(); assert.ok(t.sala()); assert.deepEqual([capitulo.paused, semSom.paused, fundo.paused], [true, true, false], ativo.state + ': o capítulo para, o fundo segue')
    }
  },
  conta: async (troca) => {
    const daB = { ativo: cenasNoMotor(20), lista: { films: [{ id: GERACAO_B, started_at: ha(20), stage: 'scenes' }] }, fotosDe: { [GERACAO_B]: [{ cena: 1, url: foto('b1') }] } }
    { const t = await criar(cenasNoMotor(), { troca }); await t.toca(); await t.assenta(6); assert.equal(t.quadros().length, 3); Object.assign(t.srv, daB); await t.entra('u2'); assert.deepEqual([t.sala(), t.quadros()], [undefined, []], 'a espera da primeira conta fechou'); assert.deepEqual(t.diz(), ['Your film is being made', '3–5 min left', 'See it'], 'a linha é a do filme da segunda')
      await t.toca(); await t.assenta(6); assert.deepEqual(t.quadros(), [foto('b1')], 'só as fotos do filme dela'); assert.equal(t.vivos(15000), 1, 'a pergunta da primeira parou') }
    // as respostas que ainda vinham para a primeira conta chegam depois da troca
    { let solta; const t = await criar(cenasNoMotor(), { troca, srv: { sonda: new Promise((ok) => { solta = ok }) } }); assert.equal(t.linha(), undefined); Object.assign(t.srv, { ativo: { state: 'none' }, sonda: undefined }); await t.entra('u2'); solta(); await t.assenta(8); assert.deepEqual([t.linha(), t.vaga(), t.perguntas(ATIVO)], [undefined, undefined, 2], 'o filme da primeira não é desenhado para a segunda') }
    { let solta; const t = await criar(cenasNoMotor(), { troca, srv: { espera: new Promise((ok) => { solta = ok }) } }); await t.toca(); Object.assign(t.srv, daB, { espera: undefined }); await t.entra('u2'); await t.toca(); await t.assenta(6); solta(); await t.assenta(8); assert.deepEqual(t.quadros(), [foto('b1')], 'nem as fotos da primeira') }
    // saiu da conta noutra aba: nada fica, e ninguém pergunta mais
    { const t = await criar(cenasNoMotor(), { troca }); await t.toca(); const n = t.perguntas(ATIVO); await t.entra(null); assert.deepEqual([t.linha(), t.vaga(), t.sala(), t.vivos(15000), t.perguntas(ATIVO)], [undefined, undefined, undefined, 0, n]) }
  },
  nada: async (troca) => {
    for (const [onde, nome, ativo] of [['film', 'sem filme', { state: 'none' }], ['film', 'servidor sem banco', { state: 'none', degraded: true }], ['film', '500', 500], ['film', 'sessão vencida', 401], ['film', 'sem rede', 'rede'], ['film', 'falhou', { state: 'failed', message: 'x', started_at: ha(60) }], ['cartoon', 'sem filme', { state: 'none' }], ['cartoon', '500', 500]]) {
      const canais = () => process.getActiveResourcesInfo().filter((x) => x === 'MessagePort').length, abertos = canais(), t = await criar(ativo, { onde, troca, local: { kineo_proxima_ideia_v1: JSON.stringify({ seed: 'A kite that remembers', savedAt: Date.now() }) } }), oque = `${onde}, ${nome}`; assert.deepEqual([t.linha(), t.vaga(), t.sala()], [undefined, undefined, undefined], oque); assert.equal(t.acha((p) => /kineo-render-notice/.test(p.className ?? '')).length, 0, oque + ': nem a pílula'); parada(t, oque)
      await t.sonda(); assert.deepEqual([t.perguntas(ATIVO), t.perguntas(LISTA), t.vivos(15000), t.vivos(1000)], [1, 0, 0, 0], oque + ': uma pergunta ao abrir, e só'); assert.equal(canais(), abertos, oque + ': nem fica escutando'); assert.deepEqual(t.aba.log.events.filter(([n]) => /render_pill|next_idea/.test(n)), [], oque + ': nada medido')
    }
    for (const [onde, quem] of [['film', null], ['cartoon', null], ['film', 'u1']]) { const t = await criar(cenasNoMotor(), { onde, quem, visita: true, troca }); assert.deepEqual([t.linha(), t.perguntas(ATIVO), t.relogios.filter((r) => r.ms === 15000).length], [undefined, 0, 0], onde + ': visita não pergunta nada') }
  },
  lugar: async (troca) => {
    const recusa = { state: 'failed', qualityCheckFailed: true, generationId: 'teste-recusa', reason: 'quality_check_failed' }
    { const t = await criar(recusa, { troca }); assert.equal(t.sala(), undefined, 'uma recusa antiga não abre sozinha') }
    { const t = await criar(cenasNoMotor(), { troca }); await t.toca()
      const janela = t.janela()
      t.srv.ativo = recusa
      await t.sonda()
      assert.ok(t.sala() && janela.open && t.janela() === janela, 'a mesma janela explica o que aconteceu')
      assert.match(t.texto(t.sala()), /This video needs a review/)
      assert.match(t.texto(t.sala()), /Contact support/)
      assert.doesNotMatch(t.texto(t.sala()), /credits were returned|Your film is being made/)
      assert.equal(t.vivos(15000), 0)
      await t.voltar()
      assert.equal(t.sala(), undefined)
      parada(t, 'recusa durante a espera')
    }
    { const t = await criar(cenasNoMotor(), { troca }); await t.toca(); for (const soluço of [500, 'rede', { state: 'none', degraded: true }]) { t.srv.ativo = soluço; await t.sonda(); assert.ok(t.linha() && t.sala(), 'o servidor falhou uma vez: a linha e a espera ficam'); assert.equal(t.vivos(15000), 1) }
      t.srv.ativo = { state: 'none' }; await t.sonda(); assert.deepEqual([t.linha(), t.sala()], [undefined, undefined], 'o filme deixou de andar'); assert.equal(t.vaga().props.className, 'fa-andando', 'o lugar fica'); assert.equal(t.texto(t.vaga()), ''); parada(t, 'sumiu'); assert.equal(t.vivos(15000), 0)
      // outro filme começou noutra aba: na volta a esta, a linha aparece no mesmo lugar, e a espera não se abre sozinha
      t.srv.ativo = cenasNoMotor(5); await t.voltaAAba(); assert.ok(t.linha()); assert.deepEqual([t.vaga(), t.sala(), t.vivos(15000)], [undefined, undefined, 1], 'só o toque abre a espera') }
    // o que está em cima da caixa cede exatamente a altura da linha (medido no navegador: a caixa não anda um pixel)
    const css = le(CSS, troca), vivo = le(VIVO), n = (texto, re) => { const x = re.exec(texto); assert.ok(x, String(re)); return Number(x[1]) }, alto = n(css, /\.fa-andando \{[^}]*height:(\d+)px/), vao = n(css, /\.fa-andando \{[^}]*margin:-(\d+)px 0/)
    assert.equal(vao * 2, n(vivo, /\.fa-coluna \{ position:relative;[^}]*gap:(\d+)px/)); assert.equal(n(css, /34px\) - (\d+)px/) + n(css, /\.sv-tipos \{ margin-bottom:-(\d+)px/) + n(vivo, /\.sv-tipos button \{[^}]*height:(\d+)px/) - n(css, /\.sv-tipos button \{ height:(\d+)px/), alto, 'Film no computador')
    const celular = css.slice(css.indexOf('@media (max-width:860px)')), vivoCelular = vivo.slice(vivo.indexOf('@media (max-width:860px)')); assert.equal(n(celular, /margin:-(\d+)px 0/) * 2, n(vivoCelular, /\.fa-coluna \{ align-self:start;[^}]*gap:(\d+)px/)); for (const faixa of ['clamp(120px,23svh,210px)', 'clamp(96px,18svh,130px)']) { assert.ok(vivo.includes(`--ch:${faixa}`), 'a altura do baralho mudou: ' + faixa); assert.ok(css.includes(`--ch:calc(${faixa} - ${alto}px)`), 'Film no celular: ' + faixa) }
    const fluxo = le('components/fluxoA/fluxoA.css'), carta = (texto) => n(texto, /\.fa-cenas (?::is\()?button:has\(img\)[^{]*\{ width:(\d+)px/), cimaDe = (texto) => n(texto, /\.fa-cenas \{[^}]*padding(?:-top)?:(\d+)px/), fluxoCelular = fluxo.slice(fluxo.indexOf('@media (max-width:860px)')); assert.equal(Math.round(cimaDe(fluxoCelular) - cimaDe(celular) + (carta(fluxoCelular) - carta(celular)) * 16 / 9), alto, 'Cartoon no celular')
  },
  chave: async (troca) => {
    const off = ['off', REGRA, "= 'public' as 'off' | 'public'", "= 'off' as 'off' | 'public'"]
    for (const onde of ['film', 'cartoon']) {
      const antes = telaToda(await criar({ state: 'none' }, { onde, troca })), t = await criar(cenasNoMotor(), { onde, troca }); assert.notEqual(telaToda(t), antes); t.aba.m(REGRA.replace(/\.ts$/, '')).FILME_NA_CRIACAO_2812 = 'off'; t.campo().props.onChange({ target: { value: TEXTO + '.' } }); await t.assenta(); t.campo().props.onChange({ target: { value: TEXTO } }); await t.assenta(); assert.equal(telaToda(t), antes, onde + ': em off a tela é a de antes'); assert.equal(t.vivos(15000), 0)
      if (!troca) { const d = await criar(cenasNoMotor(), { onde, troca: off }); assert.equal(telaToda(d), antes); assert.deepEqual([d.perguntas(ATIVO), d.relogios.filter((r) => r.ms === 15000).length], [0, 0], onde + ': em off ninguém pergunta') }
    }
    // a pílula das outras telas não muda
    for (const [ativo, dito] of [[cenasNoMotor(), /^Rendering… 1m 1\dsLibrary$/], [montagem(70), /^Rendering… 1m 1\dsOpen$/]]) { const t = await tela(pessoa(150), PILULA, {}, '/viral-now', async (c) => (c === ATIVO ? [ativo] : null), troca); t.fala(); const p = t.acha((x) => /kineo-render-notice/.test(x.className ?? ''))[0]; assert.match(t.texto(p), dito); await t.clica(t.acha((_, tipo) => tipo === 'button')[0]); assert.deepEqual(t.aba.log.pushes, [ativo.render_id ? '/studio/create' : '/library']); assert.equal(t.pedidos.filter(([c]) => c === LISTA).length, 0) }
  },
  linguas: async (troca) => {
    const textos = JSON.parse(le(TEXTOS, troca)), regra = le(REGRA), chaves = ['Your film is being made · {n}–{n} min left', 'Your film is being made · about {n} min left', 'Your film is being made · taking longer', 'Your film is being made · it just started', 'See it', 'Watch it'], conta = (s, x) => s.split(x).length
    assert.deepEqual(Object.keys(textos), ['es', 'de', 'fr', 'it', 'ru', 'he', 'nl', 'pl']); for (const k of chaves.slice(0, 4)) assert.ok(regra.includes(k.split(' · ')[1].replace('{n}–{n} min left', 'min left').replace('about {n} min left', 'about')), 'a tela diz: ' + k)
    for (const [l, d] of Object.entries(textos)) for (const k of [...chaves, 'Your film is being made', 'Filming your scenes', 'Putting your final film together', 'Getting your scenes ready to film']) { assert.ok(d[k] && d[k] !== k, l + ': ' + k); assert.deepEqual([conta(d[k], '{n}'), conta(d[k], ' · ')], [conta(k, '{n}'), conta(k, ' · ')], l + ': ' + k); assert.doesNotMatch(d[k], /\d/) }
    // na tela, com a pessoa trocando a língua do menu
    const t = await criar(cenasNoMotor(), { troca }); for (const [l, dito] of [['fr', ['Votre film se prépare', 'encore 2–4 min', 'Voir']], ['he', ['הסרט שלכם בהכנה', 'עוד 2–4 דק׳', 'לראות']], ['de', ['Dein Film entsteht', 'noch 2–4 Min.', 'Zeigen']]]) { t.aba.m('components/InterfaceLanguage').useInterfaceLanguage = () => l; await t.sonda(); assert.deepEqual(t.diz(), dito) }
  },
}

const contraprovas = [
  ['o toque leva ao gerador ou à Library', PILULA, '    telaDeCriar: naTelaDeCriar ? pathname : null,\n', '', 'anda'],
  ['a linha não abre a espera', LINHA, "setAberta('espera')", 'void 0', 'anda'],
  ['a espera sem fotos', LINHA, 'geracao={geracao?.id}', 'geracao={undefined}', 'anda'],
  ['a segunda conta vê as fotos da primeira', LINHA, '<ActiveRenderPill key={conta} ', '<ActiveRenderPill ', 'conta'],
  ['saiu da conta, e a pergunta continua', LINHA, "=== 'public' && conta ? ", "=== 'public' ? ", 'conta'],
  ['destino errado para assistir na própria tela', CARD, 'onClick={play}', 'onClick={() => window.location.assign("/library")}', 'pronto'],
  ['ver o filme tira a pessoa da página', CARD, "flushSync(() => onOpen(true))", "window.location.assign('/library')", 'texto'],
  ['o voltar sai da página', VOLTAR, "window.history.pushState({ ...window.history.state, camada: true }, '')", 'void 0', 'voltar'],
  ['o voltar não fecha a camada', VOLTAR, "    window.addEventListener('popstate', voltou)\n", '', 'voltar'],
  ['fechou no botão, e o voltar seguinte não leva a lugar nenhum', VOLTAR, 'setTimeout(acerta)', 'void 0', 'voltar'],
  ['a volta perde o estado do Next', VOLTAR, '{ ...window.history.state, camada: true }', '{ camada: true }', 'voltar'],
  ['desfaz a página que abriu depois', VOLTAR, ' || volta?.camada !== true', '', 'voltar'],
  ['recarregou com a camada aberta, e sobra uma volta', VOLTAR, '  useEffect(() => {\n    acerta()\n', '  useEffect(() => {\n', 'voltar'],
  ['sai duas vezes, e a pessoa vai embora', VOLTAR, ' || volta === saindo', '', 'voltar'],
  ['avançou até a camada fechada, e sobra uma volta', VOLTAR, "    window.addEventListener('popstate', acerta)\n", '', 'voltar'],
  ['o capítulo anterior fala por baixo do filme', LINHA, 'm.pause()', 'void 0', 'atras'],
  ['o fundo da tela congela', LINHA, ' && !(m.muted && m.loop)', '', 'atras'],
  ['promete terminar sozinho antes do aceite', LINHA, "rodape={terminou ? undefined : filme.segundos ? ", 'rodape={true ? ', 'anda'],
  ['o Cartoon não tem a linha', CARTOON, '        {signedIn && <FilmeEmAndamento />}\n', '', 'anda'],
  ['o Film não tem a linha', TELA, '        {!c.visitor && <FilmeEmAndamento />}\n        {!pronto && <>', '        {!pronto && <>', 'anda'],
  ['toda duração usa a medida de 15 s', REGRA, ' && f.segundos === medido.durationSec ?', ' ?', 'tempo'],
  ['o tempo não anda', REGRA, 'const foram = Math.max(0, Math.floor((f.agora - f.comecouEm) / 60_000) || 0)', 'const foram = 0', 'tempo'],
  ['passou do prazo e segue contando', REGRA, 'if (foram >= tarde) return', 'if (false) return', 'tempo'],
  ['conta do começo da montagem', LINHA, 'geracao ? Date.parse(geracao.started_at) : Infinity', 'Infinity', 'tempo'],
  ['diz um número antes de saber', LINHA, 'montando && geracao === undefined ? undefined : falta', 'falta', 'tempo'],
  ['com dois filmes, pega o errado', PERGUNTAS, "lista.filter(g => (g.stage === 'final_cut') === montando).pop() ?? lista.pop() ?? null", 'lista[0] ?? null', 'tempo'],
  ['mostra foto sem a conferência de segurança', PERGUNTAS, 'return fotosNitidas2712(fotos.vistas, conferidas)', 'return [...fotos.vistas]', 'fotos'],
  ['um relógio próprio', PERGUNTAS, "    void le('/api/renders/in-flight')", "    setInterval(() => void le('/api/renders/in-flight'), 5000)\n    void le('/api/renders/in-flight')", 'fotos'],
  ['a conferência falhou e ninguém pede de novo', PERGUNTAS, '      else novas.forEach(u => pedidas.current.delete(u))', '      else void 0', 'fotos'],
  ['pronto, e o filme não passa', LINHA, 'src={comPrimeiroQuadro(filme.url)} ', '', 'pronto'],
  ['o som começa sem ninguém pedir', LINHA, 'autoPlay={false}', 'autoPlay', 'pronto'],
  ['o arquivo recusou e ninguém tenta de novo', PLAYER, 'if (ms) setTimeout(', 'if (false) setTimeout(', 'pronto'],
  ['arquivo do cartão errado', PLAYER, 'ref={preview} src={src}', 'ref={preview} src=""', 'pronto'],
  ['viu, fechou, e a linha repete', LINHA, 'if (viu) f.visto()', '', 'pronto'],
  ['fechou sem ver, e o aviso some', LINHA, 'if (viu) f.visto()', 'f.visto()', 'pronto'],
  ['quem viu conta como quem dispensou', CARD, '\n    film.onSeen()', '\n    close()', 'pronto'],
  ['pronto sem arquivo', 'lib/create/avisoUnico0201.ts', "|| !row.src.startsWith('https://')", '', 'pronto'],
  ['conta de novo o filme que a pessoa já viu', REGRA, "localStorage.getItem(firstFilmReadyKey(conta!)) === filme", 'false', 'pronto'],
  ['o visto de outra conta cala a linha', REGRA, 'localStorage.getItem(firstFilmReadyKey(conta!)) === filme', "Object.values(Object.fromEntries([['x', localStorage.getItem('kineo:first-film-ready-viewed:1012:outra-conta')], ['y', localStorage.getItem(firstFilmReadyKey(conta!))]])).includes(filme)", 'pronto'],
  ['o filme que falhou aparece', PILULA, "(naTelaDeCriar && probe.state === 'failed')", "false", 'nada'],
  ['visita também pergunta (Film)', TELA, '        {!c.visitor && <FilmeEmAndamento />}\n        {!pronto && <>', '        <FilmeEmAndamento />\n        {!pronto && <>', 'nada'],
  ['sem filme, segue perguntando', PILULA, 'if (suppressed || !visible || !hasActiveRender) return', 'if (suppressed || !visible) return', 'nada'],
  ['sem filme, fica escutando', PILULA, 'if (suppressed || nadaAnda) return', 'if (suppressed) return', 'nada'],
  ['conta como vista a ideia guardada que ninguém viu', PILULA, '    if (naTelaDeCriar) return // a ideia guardada é a que está na caixa\n', '', 'nada'],
  ['uma falha do servidor fecha a espera', PILULA, 'if (naTelaDeCriar && res.status >= 500) return', 'if (false) return', 'lugar'],
  ['o servidor sem banco fecha a espera', PILULA, 'if (naTelaDeCriar && data?.degraded === true) return', 'if (false) return', 'lugar'],
  ['o filme some e a caixa pula', LINHA, 'return apareceu.current ? ', 'return false ? ', 'lugar'],
  ['a espera se abre sozinha com o filme seguinte', LINHA, '  useEffect(() => { if (sumiu) setAberta(false) }, [sumiu])\n', '', 'lugar'],
  ['as cartas não cedem a altura', CSS, '.sv-tipos button { height:56px; }', '.sv-tipos button { height:78px; }', 'lugar'],
  ['o baralho do celular não cede', CSS, '--ch:calc(clamp(120px,23svh,210px) - 40px)', '--ch:clamp(120px,23svh,210px)', 'lugar'],
  ['em off, a linha continua', LINHA, "FILME_NA_CRIACAO_2812 === 'public' && ", '', 'chave'],
  ['a pílula das outras telas perde o destino', PILULA, 'telaDeCriar: naTelaDeCriar ? pathname : null', 'telaDeCriar: pathname', 'chave'],
  ['falta uma tradução', TEXTOS, '    "Your film is being made · taking longer": "Je film wordt gemaakt · duurt iets langer",', '', 'linguas'],
]

export { criar, cenasNoMotor, GERACAO, GERACAO_B, foto }

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [soCena, semContra] = process.argv.slice(2), rodar = Object.keys(cenas).filter((c) => !soCena || c === soCena); assert.ok(rodar.length, 'cena que não existe')
  const fala = [console.error, console.warn], calada = () => { [console.error, console.warn] = fala }
  for (const nome of rodar) { try { await cenas[nome]() } catch (e) { calada(); e.message = `cena "${nome}": ${e.message}`; throw e } }
  let vivas = 0, acusadas = 0
  if (semContra !== '0') for (const c of contraprovas.filter((x) => rodar.includes(x[4]))) { try { await cenas[c[4]](c); calada(); vivas++; console.log('CONTRAPROVA VIVA: ' + c[0]) } catch (e) { calada(); if (/sem âncora única/.test(e.message)) throw e; acusadas++; if (process.env.MOSTRA) console.log('acusada: ' + c[0] + ' · ' + String(e.message).split('\n')[0].slice(0, 160)) } }
  assert.equal(vivas, 0, `${vivas} contraprova(s) sem acusar`)
  console.log(`filme em andamento na tela de criar: ${rodar.length} cenas certas, ${acusadas} contraprovas acusadas`)
  process.exit(0)
}
