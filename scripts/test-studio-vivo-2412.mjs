// STUDIO-VIVO-2412 — /create/film em uma tela só. Monta a tela REAL (StudioNaMoldura → StudioSimples → FilmeNoFluxo), sem navegador e sem rede,
// compara com a tela de duas etapas (chave em 'off') e quebra cada regra de propósito.
import { pedidoLocal } from './test-support/pedido-local-2912.mjs'
import React from 'react'
import { readFileSync } from 'node:fs'
import { abrir } from './test-support/tela-viva-2312.mjs'

const ler = f => readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const CHAVE = 'lib/create/studioVivo2412.ts', TELA = 'components/fluxoA/FilmeNoFluxo.tsx', SIMPLES = 'components/studio/StudioSimples.tsx', PECAS = 'components/fluxoA/StudioVivo.tsx', HISTORIAS = 'lib/create/historiasDoStudio2412.ts', FILMES = 'lib/growth/completedFilmRows.ts'
const DUAS_ETAPAS = { [CHAVE]: ler(CHAVE).replace("= 'public' as", "= 'off' as") }
const PAI = 'd6190ff0-4a43-4fd7-9d63-6a27cd1ab457', FRASES = ['A keeper lights the lamp.', 'A ship answers.', 'Nobody is on board.']
const TEXTO = FRASES.join(' ')
const GRATIS = { credits: 10, entitlementsResolved: true, hasPaid: false, isStarter: false, isCreator: false, isStudio: false, filmsDelivered: 0, trial: { phase: 'active', creditsGranted: 10, msLeft: 9e6, creditsUsedForDisplay: 0 } }
const FILME = (id, extra = {}) => ({ id: PAI.slice(0, -1) + id, title: 'The lighthouse ' + id, topic: null, duration: 36, quality_mode: 'cinematic_ai', thumbnail_url: `/capa-${id}.webp`, ...extra })
const ideia = p => p.id === 'cx-ideia', gerarBotao = p => p['data-testid'] === 'studio-simple-generate', com = (nome, valor) => p => valor === undefined ? p[nome] !== undefined : p[nome] === valor
const classe = nome => p => String(p.className ?? '').split(' ').includes(nome)
/** Os elementos dentro de um elemento já desenhado. */
const dentro = (no, pred, fora = []) => { if (Array.isArray(no)) no.forEach(n => dentro(n, pred, fora)); else if (no && typeof no === 'object') { if (typeof no.type === 'string' && pred(no.props, no.type)) fora.push(no); dentro(no.props?.children ?? null, pred, fora) } return fora }
const img = (p, tipo) => tipo === 'img'

async function rodar(fontes = {}, so = null) {
  const caso = nome => !so || so === nome
  const erros = [], checa = (nome, certo) => { if (!certo) erros.push(nome) }
  const montar = async (q, opts = {}) => {
    const t = abrir({ fontes, ...opts })
    globalThis.window.requestIdleCallback = f => { f(); return 1 }; globalThis.window.cancelIdleCallback = () => {}; globalThis.window.location.assign = u => t.log.pushes.push(u)
    const entry = t.m('lib/create/publicEditor').filmEntry(q, opts.visitante === true, true), { origem } = t.m('lib/create/chegadaNaTelaNova2412').chegadaNaTelaNova(q)
    if (origem) entry.origem = origem
    await t.montar(React.createElement(t.m('components/create/StudioNaMoldura').default, { showFilmStyle: true, caixaNova: true, fluxoA: true, entry, motor: t.m('lib/growth/studioSimples').motorDaCaixa(q.engine), campanha: q.intent_campaign ?? 'create_film', ideiaInicial: entry.text }))
    await t.assentar()
    return t
  }
  const sai = t => pedidoLocal(t).query, botao = t => t.texto(t.um(gerarBotao, 'Generate'))
  const cartas = t => t.achar(classe('fa-carta')), imagens = t => cartas(t).map(c => dentro(c, img)[0]?.props.src ?? '')
  const origens = t => t.log.events.filter(([n]) => n === t.m('components/create/CaixaNovaDoFilme').ATIVACAO_EVENTO_ORIGEM)

  if (caso('vazia')) {
    const t = await montar({})
    checa('uma tela: caixa, opções e um só botão de gerar, sem passo', t.achar(ideia).length === 1 && t.achar(gerarBotao).length === 1 && t.achar(com('data-cx-chip', 'duracao')).length === 1 && t.achar(com('data-cx-chip', 'mais')).length === 1 && t.achar(com('data-fa-regua')).length === 0)
    checa('as opções ficam dentro da caixa', dentro(t.um(classe('fa-caixa'), 'caixa'), classe('fa-ajustes')).length === 1)
    checa('caixa vazia: o baralho convida e avisa que é exemplo', t.texto(cartas(t)[0]) === 'Your story starts here.' && t.achar((p, tipo) => tipo === 'figcaption').map(t.texto).join('') === 'Example images. Your film gets its own.')
    await t.clicar(gerarBotao, 'Generate')
    checa('gerar vazio diz o que falta e não pede nada', t.log.pushes.length === 0 && t.achar(classe('fa-falta')).length === 1 && origens(t).length === 0)
    checa('gerar vazio não apaga o botão', !t.um(gerarBotao, 'Generate').props.disabled)
    await t.escrever(ideia, TEXTO, 'ideia')
    checa('as frases da pessoa viram as legendas, com quem fala', FRASES.every((f, i) => t.texto(cartas(t)[i]) === 'Narrator' + f) && t.texto(cartas(t)[3]) === '')
    await t.clicar(gerarBotao, 'Generate')
    checa('um clique gera, uma vez, com o texto inteiro', t.log.pushes.length === 1 && pedidoLocal(t).url.pathname === '/studio/create' && sai(t).get('prompt') === TEXTO)
    checa('a origem do texto sai uma vez por pedido', origens(t).length === 1 && origens(t)[0][1].origin === 'digitado')
  }
  if (caso('dois')) {
    const t = await montar({ ideia: TEXTO }), tecla = { key: 'Enter', ctrlKey: true, preventDefault() {} }
    const [b, i] = [t.um(gerarBotao, 'Generate').props, t.um(ideia, 'ideia').props]
    b.onClick({ preventDefault() {}, currentTarget: { focus() {} } }); b.onClick({ preventDefault() {}, currentTarget: { focus() {} } }); i.onKeyDown(tecla); i.onKeyDown(tecla)
    await t.assentar(); await t.clicar(gerarBotao, 'Generate')
    checa('cliques e teclas seguidos fazem um pedido só', t.log.pushes.length === 1 && t.log.events.filter(([n]) => n === 'studio_simple_generate_clicked').length === 1)
    await t.escrever(ideia, TEXTO + ' The end.', 'ideia'); await t.clicar(gerarBotao, 'Generate')
    checa('texto novo é outro pedido', t.log.pushes.length === 2 && pedidoLocal(t, 1).id !== pedidoLocal(t).id && pedidoLocal(t, 1).query.get('prompt') === TEXTO + ' The end.' && sai(t).get('prompt') === TEXTO)
    const v = await montar({ ideia: TEXTO }, { visitante: true, conta: () => null })
    await v.clicar(gerarBotao, 'Generate'); await v.clicar(gerarBotao, 'Generate')
    checa('visitante: dois cliques, um cadastro', v.log.pushes.length === 1)
  }
  if (caso('cedo')) {
    const campo = { value: TEXTO, focus() {}, style: {}, scrollHeight: 60 }
    const t = await montar({}, { campo })
    checa('texto digitado antes de a página acordar fica na caixa', t.um(ideia, 'ideia').props.value === TEXTO && campo.value === TEXTO)
    t.um(ideia, 'ideia').props.onKeyDown({ key: 'Enter', ctrlKey: true, preventDefault() {} }); await t.assentar()
    checa('e gera pelo teclado', t.log.pushes.length === 1 && sai(t).get('prompt') === TEXTO)
    const vazio = await montar({}); vazio.um(ideia, 'ideia').props.onKeyDown({ key: 'Enter', ctrlKey: true, preventDefault() {} }); await vazio.assentar()
    checa('teclado com a caixa vazia diz o que falta', vazio.log.pushes.length === 0 && vazio.achar(classe('fa-falta')).length === 1)
  }
  if (caso('voz')) {
    const t = await montar({ ideia: 'A brave fox says goodbye to the moon.', duration: '15', voice_mode: 'characters' }, { visitante: true, conta: () => null })
    await t.clicar(com('data-cx-chip', 'voz'), 'Voice')
    const fala = t.achar((p, tipo) => tipo === 'button' && p['aria-pressed'] !== undefined && String(p.children) === 'Characters talk')
    checa('a escolha de voz está na tela', fala.length === 1)
    fala[0]?.props.onClick(); await t.assentar()
    checa('Characters talk vale depois do toque', t.achar(com('data-cx-chip', 'voz')).map(t.texto).join('').includes('Characters talk'))
    if (erros.length) return erros
    await t.clicar(com('data-sv-tipo', 'animated3d'), 'Cartoon')
    const vozNaTela = t.achar(com('data-cx-chip', 'voz')).map(t.texto).join(''), dito = t.achar(com('data-sv-voz')).map(t.texto).join('')
    checa('voz que muda sozinha é dita na tela: ' + vozNaTela + '|' + dito, vozNaTela.includes('Narrator') && dito.includes('Narrator selected'))
  }
  if (caso('estilo')) {
    const t = await montar({ ideia: TEXTO }), antes = imagens(t), tipo = look => t.um(com('data-sv-tipo', look), look)
    checa('Film começa aceso', tipo('photoreal').props['aria-pressed'] === true && tipo('animated3d').props['aria-pressed'] === false && antes.length === 4)
    checa('as cartas de estilo são botões, não links', tipo('animated3d').type === 'button' && tipo('animated3d').props.href === undefined)
    await t.clicar(com('data-sv-tipo', 'animated3d'), 'Cartoon')
    const desenhos = t.m('components/fluxoA/cenas').cenasDe('cartoon').map(c => c.nome)
    checa('Cartoon troca o estilo e mantém o texto', tipo('animated3d').props['aria-pressed'] === true && t.um(ideia, 'ideia').props.value === TEXTO && t.log.pushes.length === 0)
    checa('desenho mostra desenho', imagens(t).length === 4 && imagens(t).every(i => desenhos.some(n => i.includes('/' + n + '-'))) && antes.every(i => !desenhos.some(n => i.includes('/' + n + '-'))))
    await t.clicar(gerarBotao, 'Generate')
    checa('o pedido leva o estilo escolhido', t.log.pushes.length === 1 && sai(t).get('look') === 'animated3d' && sai(t).get('prompt') === TEXTO)
    // ESTILO-MOSTRADO-2712 — aceso é o estilo que o filme vai ter; só o toque vai no pedido, inclusive no cartão que já estava aceso
    const acesos = t => t.achar(com('data-sv-tipo')).filter(b => b.props['aria-pressed']).map(b => b.props['data-sv-tipo']).join()
    const f = await montar({ ideia: TEXTO }); await f.clicar(com('data-sv-tipo', 'photoreal'), 'Film'); await f.clicar(gerarBotao, 'Generate')
    checa('tocar em Film aceso também é escolher', acesos(f) === 'photoreal' && f.log.pushes.length === 1 && sai(f).get('look') === 'photoreal')
    const s = await montar({ ideia: TEXTO }); await s.clicar(gerarBotao, 'Generate'); checa('sem toque, nada vai no pedido', acesos(s) === 'photoreal' && s.log.pushes.length === 1 && !sai(s).has('look'))
    const d = await montar({ ideia: TEXTO }); await d.escrever(ideia, 'A 3D cartoon about a brave fox.', 'ideia')
    checa('o texto que pede desenho passa a luz para Cartoon, com exemplos de desenho', acesos(d) === 'animated3d' && imagens(d).length === 4 && imagens(d).every(i => desenhos.some(n => i.includes('/' + n + '-'))))
    await d.clicar(gerarBotao, 'Generate'); checa('e o pedido segue sem estilo: o servidor lê o mesmo texto', d.log.pushes.length === 1 && !sai(d).has('look'))
    const { LOTE1_NICHES } = d.m('lib/seo/paginasLote1'), c = await montar({ ideia: LOTE1_NICHES.cartoon.ideas[0], intent_campaign: 'push63_niche_cartoon' }, { visitante: true, conta: () => null })
    checa('quem chega da página de cartoon vê Cartoon aceso', acesos(c) === 'animated3d')
  }
  if (caso('formato')) {
    const t = await montar({ ideia: TEXTO, aspect: '16:9' })
    checa('16:9 deita as cartas, com a imagem deitada', t.um(classe('fa-baralho'), 'baralho').props['data-formato'] === '16:9' && imagens(t).every(i => /-d\.webp$/.test(i)))
    await cartas(t)[2].props.onClick(); await t.assentar()
    checa('tocar numa foto a traz para a frente', cartas(t)[2].props['data-frente'] === true && !cartas(t)[0].props['data-frente'])
    checa('e o texto da pessoa fica', t.um(ideia, 'ideia').props.value === TEXTO)
    // FOTO-VIRA-IDEIA-2512 — com a caixa vazia (ou com outra ideia nossa) o toque põe a ideia da foto na caixa, nos dois estilos.
    for (const q of [{}, { look: 'animated3d' }]) {
      const v = await montar(q), { cenasDe } = v.m('components/fluxoA/cenas'), lista = cenasDe(q.look ? 'cartoon' : 'film')
      await cartas(v)[2].props.onClick(); await v.assentar()
      checa('caixa vazia: a foto tocada vira a ideia e fica na frente, ' + (q.look ?? 'film'), v.um(ideia, 'ideia').props.value === lista[2].frase && cartas(v)[0].props['data-frente'] === true && v.texto(cartas(v)[0]).includes(lista[2].frase) && imagens(v)[0].includes(lista[2].nome))
      await cartas(v)[1].props.onClick(); await v.assentar()
      checa('outra foto troca a nossa ideia, ' + (q.look ?? 'film'), v.um(ideia, 'ideia').props.value === lista[0].frase)
    }
  }
  if (caso('preco')) for (const q of [{}, { duration: '60' }, { duration: '15', look: 'animated3d' }, { duration: '60', aspect: '16:9' }]) {
    const nova = await montar({ ideia: TEXTO, ...q }), preco = botao(nova)
    await nova.clicar(gerarBotao, 'Generate')
    const pedido = sai(nova)
    const antiga = await montar({ ideia: TEXTO, ...q }, { fontes: DUAS_ETAPAS })
    checa('preço igual ao da tela de antes: ' + JSON.stringify(q), /\d+ credits$/.test(preco) && preco === botao(antiga))
    await antiga.clicar(gerarBotao, 'Generate')
    checa('pedido igual ao da tela de antes: ' + JSON.stringify(q), nova.log.pushes.length === 1 && antiga.log.pushes.length === 1 && pedido.toString() === sai(antiga).toString())
  }
  if (caso('qualidade')) {
    // QUALIDADE-NUMA-FERRAMENTA-2512 — motor e imagem numa ferramenta só, na linha, com o preço que o botão mostra.
    const PRO = { credits: 900, entitlementsResolved: true, hasPaid: true, isStudio: true, filmsDelivered: 3, plan: 'pro', trial: null }
    const conta = async (hd, q = {}) => {
      const t = await montar({ ideia: TEXTO, duration: '60', ...q }, { credito: { ...PRO, ...(hd ? { hd1080: true } : {}) } }), antes = globalThis.fetch
      globalThis.fetch = async url => String(url) === '/api/me/credits' ? { ok: true, status: 200, json: async () => ({ internal: false, h3max: true, s25Liberado: false, plan: 'pro' }) } : antes(url)
      await abre(t)
      return t
    }, abre = async t => { t.achar(com('data-cx-chip', 'qualidade'))[0]?.props.onClick({ currentTarget: { focus() {} } }); await t.assentar() }
    const E = abrir({ fontes }).m('lib/create/motorOpcional'), linha = (t, k) => t.texto(t.um(com('data-studio-engine', k), k)), numero = s => (s.match(/(\d+) credits/) ?? [])[1]
    const t = await conta(true)
    checa('a qualidade está na linha, fora de More', dentro(t.um(classe('fa-linha'), 'linha'), com('data-cx-chip', 'qualidade')).length === 1 && t.achar(com('data-cx-chip', 'motor')).length === 0)
    if (erros.length) return erros
    checa('o Standard mostra o preço do botão', numero(linha(t, 'seedance')) === String(E.custoDoMotor('seedance', 60)) && botao(t).endsWith(numero(linha(t, 'seedance')) + ' credits'))
    checa('o 1080p custa o dobro', numero(t.texto(t.um(com('data-studio-hd', '1080'), '1080p'))) === String(2 * E.custoDoMotor('seedance', 60)))
    await t.clicar(com('data-studio-hd', '1080'), '1080p')
    checa('escolher 1080p muda o botão e a ferramenta', botao(t).endsWith(2 * E.custoDoMotor('seedance', 60) + ' credits') && t.texto(t.um(com('data-cx-chip', 'qualidade'), 'Quality')) === '1080p picture')
    await abre(t); await t.clicar(com('data-studio-engine', 'seedance'), 'Standard')
    checa('voltar ao Standard volta ao preço dele', botao(t).endsWith(' ' + E.custoDoMotor('seedance', 60) + ' credits') || botao(t).endsWith('video' + E.custoDoMotor('seedance', 60) + ' credits'))
    await abre(t); await t.clicar(com('data-studio-hd', '1080'), '1080p'); await abre(t)
    checa('o Kling aparece com o nome dele', t.achar(com('data-studio-engine', 'hollywood')).length === 1 && /Kling/.test(linha(t, 'hollywood')))
    await t.clicar(com('data-studio-engine', 'hollywood'), 'Kling')
    checa('escolher o Kling desliga o 1080p e o pedido vai com ele', /Kling/.test(t.texto(t.um(com('data-cx-chip', 'qualidade'), 'Quality'))))
    await abre(t)
    checa('com o Kling escolhido o 1080p continua na lista, desmarcado', t.achar(com('data-studio-hd', '1080')).map(b => b.props['aria-pressed']).join() === 'false')
    if (erros.length) return erros
    await t.clicar(gerarBotao, 'Generate')
    checa('o pedido leva o motor escolhido, sem 1080p', sai(t).get('engine') === 'hollywood' && !sai(t).get('hd'))
    const v = await conta(true); await v.clicar(com('data-studio-engine', 'hollywood'), 'Kling'); await abre(v)
    await v.clicar(com('data-studio-hd', '1080'), '1080p'); await v.clicar(gerarBotao, 'Generate')
    checa('do Kling para o 1080p: volta ao Standard com a imagem', sai(v).get('engine') !== 'hollywood' && sai(v).get('hd') === '1080')
    const s = await conta(false)
    checa('conta sem a opção não vê o 1080p, e vê o motor', s.achar(com('data-studio-hd')).length === 0 && s.achar(com('data-studio-engine')).length >= 2)
  }
  if (caso('visitante')) {
    const t = await montar({}, { visitante: true, conta: () => null, banco: () => { throw new Error('visitante leu o banco') } })
    checa('visitante: o primeiro filme é grátis no botão, sem número', botao(t) === 'First film free')
    checa('visitante: sem filmes de ninguém e sem Library', t.achar(com('data-sv-historia')).length === 0 && t.achar(classe('sv-historias')).length === 0)
    await t.escrever(ideia, TEXTO, 'ideia'); await t.clicar(gerarBotao, 'Generate')
    checa('visitante: um clique vai ao cadastro com o rascunho', t.log.pushes.length === 1 && /signup/.test(t.log.pushes[0]) && /draft/.test(decodeURIComponent(t.log.pushes[0])) && [...t.log.sessao.values(), ...t.log.local.values()].some(v => v.includes(FRASES[0])))
  }
  if (caso('gratis')) {
    const t = await montar({ ideia: TEXTO, duration: '15' }, { credito: GRATIS })
    checa('conta com filme grátis: o botão diz que é grátis', botao(t) === 'First film free')
    checa('no grátis, o que muda a cobrança fica atrás de um toque', t.achar(com('data-cx-avancado')).length === 1 && t.achar(com('data-cx-chip', 'duracao')).length === 0 && t.achar(com('data-cx-chip', 'mais')).length === 0)
    await t.clicar(com('data-cx-avancado'), 'Advanced options'); await t.clicar(com('data-cx-chip', 'mais'), 'More')
    checa('o Anime continua a dois toques', t.achar(com('data-cx-chip', 'estilo')).length === 1)
  }
  if (caso('episodio')) {
    const q = { engine: 'seedance', duration: '35', script_mode: 'ai', language: 'en', prompt: 'Next episode of my series. The keeper finds a second logbook.', series: '1', continuation_source: 'next_episode_button', series_parent: PAI, look: 'anime', look_source: 'create_film' }
    const t = await montar(q)
    checa('episódio: a tela diz e o texto já está lá', t.achar(com('data-episodio')).map(t.texto).join('').includes('Next episode') && t.um(ideia, 'ideia').props.value === q.prompt)
    await t.clicar(gerarBotao, 'Generate')
    checa('episódio: um clique leva a série e o filme de origem', t.log.pushes.length === 1 && sai(t).get('series_parent') === PAI && sai(t).get('look') === 'anime' && sai(t).get('duration') === '35')
  }
  if (caso('historias')) {
    const pedidos = [], banco = linhas => tabela => { const p = { tabela, passos: [] }; pedidos.push(p); const elo = new Proxy({}, { get: (_, k) => k === 'then' ? (ok => ok({ data: linhas, error: null })) : (...a) => { p.passos.push([k, ...a]); return elo } }); return elo }
    const t = await montar({ ideia: TEXTO }, { banco: banco([FILME(1), FILME(2, { thumbnail_url: null }), FILME(3, { title: null, topic: 'A quiet harbor\nsecond line' }), FILME(4)]) })
    const h = t.achar(com('data-sv-historia')), passo = nome => pedidos[0]?.passos.filter(([k]) => k === nome) ?? []
    checa('lê uma vez, só do dono, só três', pedidos.length === 1 && pedidos[0].tabela === 'videos' && passo('eq').some(([, c, v]) => c === 'user_id' && v === 'conta-de-teste') && passo('eq').some(([, c, v]) => c === 'status' && v === 'completed') && passo('limit')[0]?.[1] === 3)
    checa('até três filmes, com título e Next episode', h.length === 3 && t.texto(h[0]) === 'The lighthouse 1Next episode' && t.texto(h[2]).startsWith('A quiet harborNext'))
    checa('sem capa, sem imagem quebrada', dentro(h[1], img).length === 0)
    dentro(h[0], img)[0].props.onError(); await t.assentar()
    checa('capa que falha sai da tela', dentro(t.achar(com('data-sv-historia'))[0], img).length === 0)
    const L = t.m('lib/proximoEpisodioLink'), motor = L.motorDoStudio('cinematic_ai')
    checa('o link é o da Library', h[0].props.href === L.linkDoProximoEpisodio({ prompt: L.ideiaDeReserva('The lighthouse 1'), parentVideoId: FILME(1).id, engine: motor, duration: L.duracaoDoStudio(motor, 36) }))
    const toca = async () => { t.achar(com('data-sv-historia'))[0].props.onClick({ preventDefault() {}, button: 0 }); await t.assentar(); await t.assentar() }
    await toca()
    checa('com texto da pessoa na caixa, o primeiro toque pergunta', t.log.pushes.length === 0 && t.texto(t.achar(com('data-sv-historia'))[0]).includes('Replace your text?'))
    await toca()
    checa('o segundo toque abre o próximo episódio', t.log.pushes.length === 1 && t.log.pushes[0] === h[0].props.href && t.log.events.some(([n, m]) => n === 'next_episode_button_clicked' && m.surface === 'create_studio'))
    const vazio = await montar({}, { banco: banco([]) })
    checa('sem filme, a seção não aparece', vazio.achar(classe('sv-historias')).length === 0)
  }
  if (caso('off')) {
    const t = await montar({}, { fontes: { ...fontes, ...DUAS_ETAPAS } })
    checa("'off': a ideia sozinha, com as cenas e sem baralho", t.um((p, tipo) => tipo === 'main', 'tela').props['data-fa-tela'] === 'idea' && t.achar(gerarBotao).length === 0 && t.achar(com('data-cx-exemplo')).length === 4 && t.achar(classe('fa-baralho')).length === 0 && t.achar(com('data-sv-tipo')).length === 0)
    if (erros.length) return erros
    await t.escrever(ideia, TEXTO, 'ideia'); await t.clicar(com('data-testid', 'fluxo-ideia-segue'), 'seguir')
    checa("'off': o roteiro na segunda etapa", t.um((p, tipo) => tipo === 'main', 'tela').props['data-fa-tela'] === 'script' && t.log.pushes.length === 0 && t.achar(gerarBotao).length === 1 && t.achar(com('data-fa-regua', 'Script')).length === 1)
  }
  return erros
}

const falhas = await rodar()
if (!/STUDIO_VIVO_2412 = 'public' as 'off' \| 'public'/.test(ler(CHAVE))) falhas.push('a chave não está aberta a todos')
const textos = JSON.parse(ler('lib/ui/fluxoACopy.json'))
for (const [l, d] of Object.entries(textos)) for (const k of ['Continue your stories', 'Your story starts here.', 'Character speaking', 'Replace your text?']) if (!d[k] || d[k] === k) falhas.push(`sem tradução em ${l}: ${k}`)
const css = ler('components/fluxoA/studioVivo.css').replace(/\/\*[\s\S]*?\*\//g, '')
for (const regra of css.matchAll(/([^{}]+)\{[^{}]*\}/g)) if (!/^\s*@|data-fa-tela=studio|\.sv-|data-formato|>span em/.test(regra[1])) falhas.push('estilo fora da tela única: ' + regra[1].trim())

const MUTANTES = [
  ['motor volta para dentro de More', 'qualidade', TELA, "valor: c.motor !== MOTOR_PADRAO ? engineDisplayName(c.motor) : hdLigado ? '1080p picture' : ROTULO_PADRAO, naLinha: true", "valor: c.motor !== MOTOR_PADRAO ? engineDisplayName(c.motor) : hdLigado ? '1080p picture' : ROTULO_PADRAO"],
  ['Standard mantém o 1080p', 'qualidade', TELA, 'onClick={() => { hd?.escolher(false); c.escolherMotor(MOTOR_PADRAO); f() }}', 'onClick={() => { c.escolherMotor(MOTOR_PADRAO); f() }}'],
  ['1080p some com outro motor', 'qualidade', SIMPLES, '...(hd1080Aberto ? { hd1080:', "...(hd1080Aberto && motor === 'seedance' ? { hd1080:"],
  ['1080p mantém o Kling', 'qualidade', TELA, 'onClick={() => { c.escolherMotor(MOTOR_PADRAO); hd.escolher(true); f() }}', 'onClick={() => { hd.escolher(true); f() }}'],
  ['preço do motor errado', 'qualidade', TELA, 'custoNoBotao(motor, segundos, c.kling4, regra)', 'custoNoBotao(motor, 15, c.kling4, regra)'],
  ['gerar vazio vai em frente', 'vazia', TELA, "else { setFalta(true); c.caixa.current?.focus() }\n  }\n  /** Texto", 'else gerar()\n  }\n  /** Texto'],
  ['dois cliques, dois pedidos', 'dois', SIMPLES, 'if (enviado.current.texto === t && Date.now() - enviado.current.em < 6_000) return', ''],
  ['trava presa ao texto novo', 'dois', SIMPLES, 'enviado.current.texto === t && ', ''],
  ['texto cedo se perde', 'cedo', TELA, 'if (!c.texto && noCampo.trim()) escrever(noCampo)', ''],
  ['voz muda em silêncio', 'voz', TELA, "typeof avisoDaVoz === 'string' && avisoDaVoz &&", 'false &&'],
  ['o clique não gera', 'vazia', TELA, 'if (temTexto) gerar()\n', 'if (temTexto) seguir()\n'],
  ['frases não viram legendas', 'vazia', PECAS, '...(frases[i] ? { texto: frases[i], quem }', '...(false ? { texto: frases[i], quem }'],
  ['Cartoon apaga o texto', 'estilo', TELA, 'escolher={trocarEstilo}', "escolher={x => { trocarEstilo(x); c.escrever('') }}"],
  ['Cartoon não muda o estilo', 'estilo', PECAS, 'onClick={() => escolher(x.look)}', 'onClick={() => {}}'],
  ['tocar no aceso não conta', 'estilo', PECAS, 'onClick={() => escolher(x.look)}', 'onClick={() => { if (look !== x.look) escolher(x.look) }}'],
  ['a luz não segue o texto', 'estilo', SIMPLES, 'const look = selectedLook ?? lido?.vai ?? null', "const look = selectedLook ?? (showFilmStyle ? 'photoreal' as const : null)"],
  ['a luz vai no pedido sem toque', 'estilo', SIMPLES, '...(selectedLook ? { look: selectedLook } : {}), ...(filmVoiceEnabled()', '...(look ? { look } : {}), ...(filmVoiceEnabled()'],
  ['desenho com foto de filme', 'estilo', TELA, "const doEstilo = desenho ? cenasDe('cartoon') : CENAS", 'const doEstilo = CENAS'],
  ['a foto tocada não faz nada', 'formato', TELA, 'i => { if (cenas[i]) abrirCena(cenas[i].nome) }', '() => {}'],
  ['a foto troca o texto da pessoa', 'formato', TELA, 'abre || (temTexto && !cenaDoTexto(c.texto) && !prontaDoTexto(c.texto)) ? undefined', 'abre ? undefined'],
  ['16:9 em pé', 'formato', TELA, "deitada = c.formato === '16:9'", 'deitada = false'],
  ['preço some do botão', 'preco', TELA, 'aria-describedby="fa-confianca" custo={custo}>{rotulo}</Vai>\n        </>}>{campo}', 'aria-describedby="fa-confianca">{rotulo}</Vai>\n        </>}>{campo}'],
  ['visitante perde o grátis', 'visitante', TELA, "const rotulo = t(gratis ?", 'const rotulo = t(false ?'],
  ['grátis mostra a duração solta', 'gratis', TELA, 'const ajustes: Ajuste[] = modoGratis ?', 'const ajustes: Ajuste[] = false ?'],
  ['episódio calado', 'episodio', TELA, '{destacar && episodio && <p className="fa-suave" data-episodio="">', '{false && <p className="fa-suave" data-episodio="">'],
  ['filme de outra pessoa', 'historias', HISTORIAS, ".eq('user_id', dono)", ''],
  ['filme não terminado', 'historias', FILMES, ".eq('status','completed')", ''],
  ['capa ausente vira imagem quebrada', 'historias', PECAS, 'h.capa && !semCapa.includes(h.id) &&', 'true &&'],
  ['troca o texto sem perguntar', 'historias', PECAS, 'abrindo || (guarda && confirma !== h.id)', 'abrindo'],
  ['off não volta', 'off', TELA, "const VIVO = STUDIO_VIVO_2412 === 'public'", 'const VIVO = true'],
]
// `--sem-mutantes`: só a passada das regras, para conferir num computador ocupado. A bateria roda sem a opção.
if (process.argv.includes('--sem-mutantes')) MUTANTES.length = 0
let mortos = 0
for (const [nome, caso, arquivo, de, para] of MUTANTES) {
  const fonte = ler(arquivo)
  if (fonte.split(de).length !== 2) { falhas.push(`mutante sem alvo único: ${nome}`); continue }
  let pegou = false
  try { pegou = (await rodar({ [arquivo]: fonte.replace(de, () => para) }, caso)).length > 0 } catch (erro) { falhas.push(`mutante quebrou em vez de falhar: ${nome}: ${erro.message}`) }
  if (pegou) mortos++; else falhas.push(`mutante vivo: ${nome}`)
}
console.log(`test-studio-vivo-2412: ${falhas.length ? 'FALHOU' : 'ok'} · ${mortos}/${MUTANTES.length} defeitos pegos`)
for (const f of falhas) console.log('  ✗ ' + f)
process.exit(falhas.length ? 1 : 0)
