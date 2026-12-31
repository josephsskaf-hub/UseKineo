// TELA-ANTIGA-SAI-2412 — o próximo episódio, a série, o texto do ChatGPT e o Next film abrem a tela nova, sem perder nada do que a antiga mandava.
// Monta a tela REAL (StudioNaMoldura → StudioSimples → FilmeNoFluxo), sem navegador e sem rede, e quebra cada regra de propósito.
import { pedidoLocal } from './test-support/pedido-local-2912.mjs'
import React from 'react'
import { readFileSync } from 'node:fs'
import { abrir } from './test-support/tela-viva-2312.mjs'

const ler = f => readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const REGRA = 'lib/create/chegadaNaTelaNova2412.ts', TELA = 'components/studio/StudioSimples.tsx', STUDIO = 'app/(dashboard)/studio/page.tsx', CRIAR = 'app/create/[tab]/page.tsx'
const PAI = 'd6190ff0-4a43-4fd7-9d63-6a27cd1ab457'
const ORIGEM = 'lib/library/episodeLookServer.ts'
const ideia = p => p.id === 'cx-ideia', gerarBotao = p => p['data-testid'] === 'studio-simple-generate'
const EPISODIO = { engine: 'seedance', duration: '35', script_mode: 'ai', language: 'en', prompt: 'Next episode of my series. The keeper finds a second logbook.', series: '1', continuation_source: 'next_episode_button', series_parent: PAI, look: 'anime', look_source: 'create_film' }
const QUICK = { engine: 'seedance', duration: '35', script_mode: 'verbatim', intent_campaign: 'chatgpt_quickstart_v6', chatgpt_quickstart: 'finished_script', prompt: 'The keeper walks down to the shore. He waits for the boat. Nobody comes back tonight.' }
const SERIE = { prompt: 'The lost ship', series: '1', continuation_source: 'library_video_card', studio_continuation: 'topic-v1', script_mode: 'ai', engine: 'fast', duration: '35', intent_campaign: 'studio_series_review_v1' }
const IDEIA_GPT = { ...QUICK, chatgpt_quickstart: 'idea', script_mode: 'ai', duration: '60' }
const VERSAO = { prompt: 'Why the river turned red', engine: 'seedance', duration: '35', intent_campaign: 'public_video_remake', utm_source: 'public_video', utm_medium: 'share', utm_campaign: 'public_video_remake', utm_content: PAI }
const GRATIS = { credits: 10, entitlementsResolved: true, hasPaid: false, isStarter: false, isCreator: false, isStudio: false, filmsDelivered: 0, trial: { phase: 'active', creditsGranted: 10, msLeft: 9e6, creditsUsedForDisplay: 0 } }

/** `so` limita aos casos que um defeito alcança: cada tela montada recompila tudo, e o defeito só precisa de um caso para aparecer. */
async function rodar(fontes = {}, so = null) {
  const caso = nome => !so || so === nome
  const erros = [], checa = (nome, certo) => { if (!certo) erros.push(nome) }
  if (caso('regra')) {
  const base = abrir({ fontes }), entrada = base.m('lib/create/entry'), regra = base.m('lib/create/chegadaNaTelaNova2412')
  const vai = q => q.avancado === undefined && entrada.filmParamsSupported(regra.chegadaNaTelaNova(q).limpos, { arrival: true })

  // A. Quem vai para a tela nova e quem fica.
  const nova = {
    episodio: EPISODIO, 'episódio de motor que saiu': { ...EPISODIO, engine: 'omni' }, 'episódio de duração solta': { ...EPISODIO, duration: '20' },
    'episódio sem estilo no link': { ...EPISODIO, look: undefined, look_source: undefined },
    serie: SERIE, 'roteiro do ChatGPT': QUICK, 'ideia do ChatGPT': IDEIA_GPT,
    'Next film': { focus: 'idea', engine: 'seedance', duration: '15' }, 'só o foco': { focus: 'idea' }, 'versão de um filme público': VERSAO,
  }
  for (const [n, q] of Object.entries(nova)) { const limpo = Object.fromEntries(Object.entries(q).filter(([, v]) => v !== undefined)); checa(`vai para a tela nova: ${n}`, vai(limpo)) }
  const antiga = {
    avancado: { ...EPISODIO, avancado: '1' }, 'versão de 60 s': { film60: '1', engine: 'seedance' }, retomada: { ...EPISODIO, resume: '1' }, 'revisão do episódio': { episode_return: PAI },
    'pai que não é id': { ...EPISODIO, series_parent: 'x' }, 'fonte desconhecida': { ...EPISODIO, continuation_source: 'x' }, 'atalho inválido': { ...QUICK, chatgpt_quickstart: '1' },
    'parâmetro repetido': { ...EPISODIO, look: ['anime', 'photoreal'] }, 'texto maior que a caixa': { ...QUICK, prompt: 'a '.repeat(2600) }, 'foco desconhecido': { focus: 'x' }, 'estilo desconhecido': { ...EPISODIO, look: 'x' },
  }
  for (const [n, q] of Object.entries(antiga)) checa(`fica no Studio antigo: ${n}`, !vai(q))
  checa('o que já ia segue igual, byte a byte', (q => regra.chegadaNaTelaNova(q).limpos === q && regra.chegadaNaTelaNova(q).origem === null)({ ideia: 'Rome', gclid: '1' }))
  checa("chave 'off' devolve tudo", regra.chegadaNaTelaNova(EPISODIO, 'off').limpos === EPISODIO)
  const com = q => new URL(regra.pedidoComOrigem('/studio/create?engine=seedance', regra.chegadaNaTelaNova(q).origem), 'https://x.test').searchParams
  checa('o pedido leva a série e o filme de origem', com(EPISODIO).get('series') === '1' && com(EPISODIO).get('continuation_source') === 'next_episode_button' && com(EPISODIO).get('series_parent') === PAI && com(EPISODIO).get('engine') === 'seedance')
  checa('o pedido leva a fonte da série por assunto', com(SERIE).get('continuation_source') === 'library_video_card' && !com(SERIE).has('series_parent'))
  }

  // ASSUNTO-VIRA-IDEIA-2512 — o assunto de um link antigo entra na caixa nova; quem já traz ideia segue igual.
  if (caso('assunto')) {
    const { assuntoComoIdeia, rotaDoFilmeNovo } = abrir({ fontes }).m('lib/create/fluxoDoFilme'), q = { topic: 'The last lighthouse', utm_source: 'mail' }
    const url = new URL(rotaDoFilmeNovo(assuntoComoIdeia(q)), 'https://x.test')
    checa('o assunto do link antigo vira a ideia', url.pathname === '/create/film' && url.searchParams.get('prompt') === 'The last lighthouse' && !url.searchParams.has('topic') && url.searchParams.get('utm_source') === 'mail')
    checa('a ideia do link ganha do assunto', assuntoComoIdeia({ topic: 'x', prompt: 'y' }).prompt === 'y' && assuntoComoIdeia({ ideia: 'z' }).ideia === 'z')
  }

  // B. Na tela: o texto, a origem e o pedido que sai.
  const montar = async (q, opts = {}) => {
    const t = abrir({ fontes, ...opts }), entry = t.m('lib/create/publicEditor').filmEntry(q, opts.visitante === true, opts.pais !== false)
    const { origem } = t.m('lib/create/chegadaNaTelaNova2412').chegadaNaTelaNova(q)
    if (origem) entry.origem = origem
    if (opts.escolha) t.log.sessao.set('kineo:episode-credit-choice:1', JSON.stringify(opts.escolha))
    await t.montar(React.createElement(t.m('components/create/StudioNaMoldura').default, { showFilmStyle: true, caixaNova: true, fluxoA: true, entry, motor: t.m('lib/growth/studioSimples').motorDaCaixa(q.engine), campanha: q.intent_campaign ?? 'create_film', ideiaInicial: entry.text }))
    return t
  }
  const sai = t => pedidoLocal(t).query
  if (caso('episodio')) {
  const e = await montar(EPISODIO)
  checa('episódio: o texto já está na tela', e.um(ideia, 'ideia').props.value === EPISODIO.prompt)
  checa('episódio: a tela diz que é o próximo episódio', e.achar(p => p['data-episodio'] !== undefined).map(e.texto).join('').includes('Next episode'))
  await e.clicar(gerarBotao, 'Generate')
  const pe = sai(e)
  checa('episódio: um clique, um pedido, no mesmo lugar de sempre', e.log.pushes.length === 1 && pedidoLocal(e).url.pathname === '/studio/create' && pe.get('autoanalyze') === '1' && pe.get('studio') === '1')
  checa('episódio: a série e o filme de origem seguem', pe.get('series') === '1' && pe.get('continuation_source') === 'next_episode_button' && pe.get('series_parent') === PAI)
  checa('episódio: motor, duração, modo e estilo do filme anterior', pe.get('engine') === 'seedance' && pe.get('duration') === '35' && pe.get('script_mode') === 'ai' && pe.get('look') === 'anime' && pe.get('look_source') === 'create_film')
  const ev = e.log.events.filter(([n]) => n === 'next_episode_generate_clicked')
  checa('episódio: o evento sai uma vez com o filme de origem', ev.length === 1 && ev[0][1].series_parent_video_id === PAI && ev[0][1].duration === 35)
  }
  const base2 = abrir({ fontes })
  if (caso('episodioGratis')) checa('episódio de conta grátis não encolhe', (await montar(EPISODIO, { credito: GRATIS })).achar(p => p['data-cx-chip'] === 'duracao').map(no => base2.texto(no)).join('').includes('35'))
  if (caso('lingua')) {
  const espanhol = 'El guardián del faro encuentra un cuaderno. Es su letra, pero él no lo escribió. La fecha es de mañana y el mar está muy tranquilo esta noche.'
  const es = await montar({ ...EPISODIO, prompt: espanhol }); await es.clicar(gerarBotao, 'Generate')
  checa('episódio em espanhol com palpite inglês no link sai em espanhol', sai(es).get('language') === 'es')
  }
  if (caso('resto')) {
  const s = await montar(SERIE); await s.clicar(gerarBotao, 'Generate')
  checa('série por assunto: a fonte segue, sem filme de origem inventado', sai(s).get('continuation_source') === 'library_video_card' && !sai(s).has('series_parent') && sai(s).get('engine') === 'seedance')

  }
  if (caso('chatgpt')) {
  const q = await montar(QUICK)
  const chegou = q.log.events.filter(([n]) => n === 'chatgpt_quickstart_studio_ready')
  checa('ChatGPT: a chegada é contada uma vez, com os mesmos dados', chegou.length === 1 && chegou[0][1].input_type === 'finished_script' && chegou[0][1].duration === 35 && chegou[0][1].variant === 'chatgpt_quickstart_v6')
  await q.clicar(gerarBotao, 'Generate')
  checa('ChatGPT: roteiro pronto sai palavra por palavra e em 35 s para quem paga', sai(q).get('script_mode') === 'verbatim' && sai(q).get('duration') === '35' && sai(q).get('prompt') === QUICK.prompt)
  }
  if (caso('gratis')) {
  const g = await montar(QUICK, { credito: GRATIS }); await g.clicar(gerarBotao, 'Generate')
  checa('ChatGPT com filme grátis: abre em 15 s e o clique segue', g.log.pushes.length === 1 && sai(g).get('duration') === '15' && sai(g).get('script_mode') === 'verbatim')
  }
  if (caso('resto')) {
  const i = await montar(IDEIA_GPT, { credito: GRATIS })
  checa('ideia do ChatGPT com filme grátis: o botão diz que é grátis', /first film free/i.test(i.texto(i.um(gerarBotao, 'Generate'))))
  const n = await montar({ focus: 'idea', engine: 'seedance', duration: '35' })
  checa('Next film: abre na ideia, sem o texto anterior, e conta a chegada', n.um(ideia, 'ideia').props.value === '' && n.log.events.filter(([x]) => x === 'film_ready_next_film_arrived').length === 1)
  const c = await montar({ ideia: 'A quiet harbor at night' }); await c.clicar(gerarBotao, 'Generate')
  checa('filme comum: nada de série no pedido nem evento a mais', !['series', 'continuation_source', 'series_parent', 'onboarding_goal'].some(k => sai(c).has(k)) && !c.log.events.some(([x]) => /episode|quickstart|next_film/.test(x)))

  }
  // Quem chega sem conta: a porta de verdade do ChatGPT. O cadastro fica no meio e nada pode se perder.
  if (caso('cadastro')) {
  const ida = async (q, opts = {}) => {
    const v = await montar(q, { visitante: true, conta: () => null, ...opts }), botao = v.texto(v.um(gerarBotao, 'Generate'))
    if (opts.muda) await opts.muda(v)
    await v.clicar(gerarBotao, 'Generate')
    const volta = new URL(new URL(v.log.pushes[0], 'https://x.test').searchParams.get('redirect'), 'https://x.test')
    return { v, botao, volta: Object.fromEntries(volta.searchParams), local: v.log.local }
  }
  const depois = async (i, credito) => { const t = await montar(i.volta, { local: i.local, credito }); const botao = t.texto(t.um(gerarBotao, 'Generate')); await t.clicar(gerarBotao, 'Generate'); return { t, botao, q: sai(t) } }
  const PAGO = { ...GRATIS, credits: 200, hasPaid: true, has_paid: true, plan: 'pro', trial: null, filmsDelivered: 3 }
  const a = await ida(IDEIA_GPT)
  checa('visitante com ideia do ChatGPT vê o filme grátis no botão', /first film free/i.test(a.botao))
  const b = await depois(a, GRATIS)
  checa('depois do cadastro, sai o filme grátis de 15 s com o texto inteiro', /first film free/i.test(b.botao) && b.q.get('duration') === '15' && b.q.get('prompt') === IDEIA_GPT.prompt)
  checa('a volta do cadastro não conta outra chegada', !b.t.log.events.some(([x]) => x === 'chatgpt_quickstart_studio_ready'))
  const p = await depois(await ida(IDEIA_GPT), PAGO)
  checa('assinante que estava deslogado volta com a duração do link', p.q.get('duration') === '60')
  const vb = await depois(await ida(QUICK), GRATIS)
  checa('roteiro pronto de visitante: 15 s, palavra por palavra', vb.q.get('duration') === '15' && vb.q.get('script_mode') === 'verbatim')
  const fora = await ida(IDEIA_GPT, { pais: false })
  checa('país sem filme grátis: o botão não promete', !/free/i.test(fora.botao))
  const nf = await depois(await ida({ focus: 'idea', engine: 'seedance', duration: '35', ideia: 'A quiet harbor' }), GRATIS)
  checa('Next film deslogado: também cai no filme grátis', nf.q.get('duration') === '15')
  const ep = await depois(await ida({ ...EPISODIO, onboarding_goal: 'creator' }), GRATIS)
  checa('episódio de quem estava deslogado: a série, o filme de origem, o objetivo e os 35 s voltam', ep.q.get('series_parent') === PAI && ep.q.get('continuation_source') === 'next_episode_button' && ep.q.get('onboarding_goal') === 'creator' && ep.q.get('duration') === '35')
  const mexido = await ida(EPISODIO)
  for (const [k, v] of mexido.local) { try { const d = JSON.parse(v); if (d?.draft) mexido.local.set(k, JSON.stringify({ ...d, draft: { ...d.draft, sugerida: 60 } })) } catch { /* outro registro */ } }
  checa('episódio com sugestão enxertada no rascunho não encolhe', [...mexido.local.values()].some(v => v.includes('"sugerida":60')) && (await depois(mexido, GRATIS)).q.get('duration') === '35')
  }
  if (caso('proximo')) {
  const g = await montar({ focus: 'idea', engine: 'seedance', duration: '35', ideia: 'A quiet harbor' }, { credito: GRATIS })
  checa('Next film com filme grátis: abre em 15 s e o botão diz grátis', /first film free/i.test(g.texto(g.um(gerarBotao, 'Generate'))))
  // VERSAO-DO-FILME-2512 — a página do filme promete o primeiro grátis: a duração do filme de origem é sugestão.
  const v = await montar(VERSAO, { visitante: true })
  checa('versão de um filme público, visitante do país grátis: 15 s e grátis no botão', /first film free/i.test(v.texto(v.um(gerarBotao, 'Generate'))) && v.um(ideia, 'ideia').props.value === VERSAO.prompt)
  const p = await montar(VERSAO)
  checa('versão de um filme público, quem paga: a duração do filme', p.texto(p.um(gerarBotao, 'Generate')).includes(p.m('lib/credits/engineCost').creditCostForDuration('cinematic_ai', true, 35) + ' credits'))
  const dois = await montar({ ...IDEIA_GPT, focus: 'idea' })
  checa('ChatGPT com foco: uma chegada só', dois.log.events.filter(([x]) => /quickstart_studio_ready|next_film_arrived/.test(x)).length === 1)
  }
  if (caso('rascunho')) {
  const { origemDoRascunho } = abrir({ fontes }).m('lib/create/chegadaNaTelaNova2412')
  checa('origem mexida no rascunho não passa', origemDoRascunho({ episodioDe: 'x', chatgpt: 'hack', objetivo: '<b>', proximoFilme: 'sim' }) === undefined && origemDoRascunho('x') === undefined)
  checa('a versão guardada no cadastro volta igual, e id inventado não passa', origemDoRascunho({ versaoDe: PAI })?.versaoDe === PAI && origemDoRascunho({ versaoDe: 'x' }) === undefined)
  checa('origem boa volta igual', JSON.stringify(origemDoRascunho({ serieDe: 'library_video_card' })) === JSON.stringify({ serieDe: 'library_video_card' }))
  }

  // C. As duas páginas usam a mesma leitura.
  const studio = fontes[STUDIO] ?? ler(STUDIO), criar = fontes[CRIAR] ?? ler(CRIAR)
  checa('/studio decide pela leitura nova', studio.includes('const pedido = semMotorForaDaOferta(publicFilmEditor() ? assuntoComoIdeia(searchParams) : searchParams)') && studio.includes('chegadaNaTelaNova(pedido).limpos') && studio.includes('filmParamsSupported(paraATelaNova, { arrival: true })) redirect('))
  checa('/create/film parte da mesma leitura e entrega a origem', criar.includes('{ ...(chegada?.limpos ?? searchParams) }') && criar.includes('entry.origem = chegada.origem'))
  const origem = fontes[ORIGEM] ?? ler(ORIGEM)
  const trecho = nome => origem.split('async function ' + nome + '(')[1]?.split('\n}')[0] ?? ''
  checa('o estilo e a voz do episódio vêm da conta autenticada',
    criar.includes('const loggedIn = Boolean(user && !authError)') &&
    criar.includes('if (user && loggedIn && entry.origem?.episodioDe &&') &&
    criar.includes('await settingsForEpisode(supabase, user.id, entry.origem.episodioDe)') &&
    trecho('lookForEpisode').includes('await settingsForEpisode(db, userId, videoId)') &&
    trecho('settingsForEpisode').includes('await claimForEpisode(db, userId, videoId)'))
  checa('o vídeo concluído e seu recibo pertencem ao mesmo dono',
    trecho('claimForEpisode').includes(".eq('id', videoId).eq('user_id', userId).eq('status', 'completed')") &&
    trecho('claimForEpisode').includes('await claimForRender(userId, data.render_id)') &&
    trecho('lookForRender').includes('await settingsForRender(userId, renderId)') &&
    trecho('settingsForRender').includes('await claimForRender(userId, renderId)') &&
    trecho('claimForRender').includes('await loadSettledCinematicClaimForRender({ db, secret, userId, renderId })') &&
    trecho('claimForRender').includes("if (!receipt.ok || receipt.claim?.status !== 'settled' || receipt.claim.userId !== userId) return"))
  return erros
}

const falhas = await rodar()
const MUTANTES = [
  ['episódio sem filtro do dono', 'dono', ORIGEM, ".eq('user_id', userId)", ''],
  ['recibo de outra conta', 'dono', ORIGEM, ' || receipt.claim.userId !== userId', ''],
  ['série some do pedido', 'regra', REGRA, "q.set(SERIES_PARENT_PARAM, origem.episodioDe)", 'void 0'],
  ['fonte da série some', 'regra', REGRA, "else if (origem.serieDe) q.set('continuation_source', origem.serieDe)", ''],
  ['episódio segue na tela antiga', 'regra', REGRA, 'if (origem.episodioDe || origem.serieDe) for (const k of SERIE) delete limpos[k]', ''],
  ['ChatGPT segue na tela antiga', 'regra', REGRA, '    delete limpos.chatgpt_quickstart\n', ''],
  ['Next film segue na tela antiga', 'regra', REGRA, 'origem.proximoFilme = true; delete limpos.focus', 'origem.proximoFilme = true'],
  ['motor que saiu trava o episódio', 'regra', REGRA, "if (um('engine')) delete limpos.engine", ''],
  ['duração solta trava o episódio', 'regra', REGRA, 'delete limpos.duration', 'void 0'],
  ['texto longo perdido na caixa nova', 'regra', REGRA, "if (texto.length > analyzePromptMaxChars(um('script_mode') === 'verbatim' ? 'verbatim' : 'ai')) return intacta", ''],
  ['chave desligada não volta', 'regra', REGRA, "if (release !== 'public') return intacta", ''],
  ['atalho inválido aceito', 'regra', REGRA, 'if (escolha && isChatGptQuickstartChoice(escolha))', 'if (escolha)'],
  ['origem não segue no pedido', 'episodio', TELA, ' }), origem)', ' }), null)'],
  ['evento do episódio some', 'episodio', TELA, 'void trackEvent(NEXT_EPISODE_GENERATE_EVENT,', 'void (0,'],
  ['chegada do ChatGPT não é contada', 'chatgpt', TELA, "if (origem.chatgpt) void trackEvent('chatgpt_quickstart_studio_ready'", "if (false) void trackEvent('chatgpt_quickstart_studio_ready'"],
  ['filme grátis perde os 15 s', 'gratis', TELA, 'const touched = useRef(Boolean(entry?.resumed) && sugerida === null)', 'const touched = useRef(Boolean(entry?.resumed))'],
  ['visitante do ChatGPT não vê o grátis', 'cadastro', TELA, '(!entry.resumed || sugerida !== null) ? 15', '!entry.resumed ? 15'],
  ['o cadastro congela a duração', 'cadastro', TELA, 'touched.current = voiceTap.current !== null || aberta === null', 'touched.current = true'],
  ['o cadastro perde a origem', 'cadastro', TELA, 'if (saved.origem) setOrigem(saved.origem)', ''],
  ['sugestão do rascunho sem conferir', 'cadastro', 'lib/create/publicEditor.ts', ' && duracaoSugeridaPeloLink(origem, sugerida) ?', ' ?'],
  ['versão do filme abre cobrando', 'proximo', REGRA, ' || origem?.versaoDe) &&', ') &&'],
  ['o assunto do link some', 'assunto', 'lib/create/fluxoDoFilme.ts', '{ ...resto, prompt: topic } : params', 'params : params'],
  ['Next film não desce para 15 s', 'proximo', REGRA, '(origem?.chatgpt || origem?.proximoFilme || origem?.versaoDe)', '(origem?.chatgpt || origem?.versaoDe)'],
  ['origem do rascunho sem conferir', 'rascunho', REGRA, 'return origem ?? undefined', 'return o as OrigemDoFilme'],
  ['episódio encolhe na conta grátis', 'episodioGratis', REGRA, "duracao && (origem?.chatgpt || origem?.proximoFilme || origem?.versaoDe) && !origem.episodioDe ? duracao : null", 'duracao && origem ? duracao : null'],
  ['língua do link vence o texto', 'lingua', TELA, 'linguaDoRoteiro({ hint: lingua, explicita: false, texto: t, motor }).language : lingua', 'lingua : lingua'],
]
let mortos = 0
for (const [nome, caso, arquivo, de, para] of MUTANTES) {
  const fonte = ler(arquivo)
  if (fonte.split(de).length !== 2) { falhas.push(`mutante sem alvo único: ${nome}`); continue }
  let pegou = false
  try { pegou = (await rodar({ [arquivo]: fonte.replace(de, () => para) }, caso)).length > 0 } catch (erro) { falhas.push(`mutante quebrou em vez de falhar: ${nome}: ${erro.message}`) }
  if (pegou) mortos++; else falhas.push(`mutante vivo: ${nome}`)
}
console.log(`test-tela-antiga-sai-2412: ${falhas.length ? 'FALHOU' : 'ok'} · ${mortos}/${MUTANTES.length} defeitos pegos`)
for (const f of falhas) console.log('  ✗ ' + f)
process.exit(falhas.length ? 1 : 0)
