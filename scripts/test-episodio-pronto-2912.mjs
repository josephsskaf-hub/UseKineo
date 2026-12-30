// node scripts/test-episodio-pronto-2912.mjs · sem rede, monta o editor e lê o pedido que chegou à próxima tela.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'
import { pessoa, tela as montarDestino, ESCRITOR, ANALISE, FILMES } from './test-support/pessoa-na-tela-2712.mjs'
import { pedidoLocal } from './test-support/pedido-local-2912.mjs'

const flag = 'lib/create/episodioPronto2912.ts', studio = 'components/studio/StudioSimples.tsx'
const filme = 'components/fluxoA/FilmeNoFluxo.tsx', vivo = 'components/fluxoA/StudioVivo.tsx'
const ler = f => readFileSync(f, 'utf8').replaceAll('\r', '')
const base = Object.fromEntries([studio, filme, vivo, 'components/fluxoA/Palco.tsx', 'lib/create/publicEditor.ts', 'lib/create/tabs.ts', 'lib/create/historiasDoStudio2412.ts'].map(f =>
  [f, execFileSync('git', ['show', 'a0687804e:' + f], { encoding: 'utf8', windowsHide: true })]))
const alterar = (f, de, para) => {
  const fonte = ler(f)
  assert.equal(fonte.split(de).length, 2, de)
  return { [f]: fonte.replace(de, () => para) }
}
// A chave pode estar em qualquer dos três valores: cada caso diz o seu.
const chave = modo => {
  const fonte = ler(flag), atual = /EPISODIO_PRONTO_2912 = '(off|casa|public)' as/
  assert.match(fonte, atual)
  return { [flag]: fonte.replace(atual, () => "EPISODIO_PRONTO_2912 = '" + modo + "' as") }
}
const id = 'd6190ff0-4a43-4fd7-9d63-6a27cd1ab457', outro = id.slice(0, -1) + '8'
const dono = 'u1', capa = '/minha-capa.webp'
const m = abrir().m
const { ideiaDoProximoEpisodio } = m('lib/proximoEpisodioStudio')
const { lerEpisodioPronto } = m(flag)
const ficha = { formato: 'story', origem: 'modelo', fichas: ['Lina, a pilot in a white suit', 'Tess, a radio operator'] }
const casos = [
  [{ ficha, titulo: 'The Quiet Orbit', narracao: 'Lina has turned her ship around to find a satellite lost forty years ago.' }, 'A Knock in the Dark', 'Lina cuts the radio. The knocking continues, this time from inside her helmet.'],
  [{ ficha: { ...ficha, fichas: [] }, episodeNumber: 4 }, 'La llave de papel', 'Al amanecer, una puerta se abre en el techo del tren.'],
  [{ titulo: 'مصابيح البحر', narracao: 'مصابيح البحر تضيء بفضل الكائنات الدقيقة' }, 'مصابيح البحر', 'لماذا يضيء البحر في ليلة بلا قمر؟'],
  [{ ficha, titulo: 'The Quiet Orbit', narracao: 'Lina has turned her ship around to find a satellite lost forty years ago.' }, 'Dr. Lina Returns', 'Lina holds her breath. The whole town stops breathing.'],
  [{ ficha, titulo: 'The Quiet Orbit', narracao: 'Lina has turned her ship around to find a satellite lost forty years ago.' }, 'J. R. and Lina', 'Lina holds her breath. A key turns twice.'],
  [{ ficha, titulo: 'The Quiet Orbit', narracao: 'Lina has turned her ship around to find a satellite lost forty years ago.' }, 'Plan B', 'Lina holds her breath. The lights go out.'],
  [{ ficha, titulo: 'The Quiet Orbit', narracao: 'Lina has turned her ship around to find a satellite lost forty years ago.' }, 'The Answer Is No', 'Lina holds her breath. Nobody moves.'],
  [{ ficha: { ...ficha, fichas: ['לינה, טייסת'] } }, 'הקול בחלון', 'לינה שומעת קול מוכר מעבר לזכוכית.'],
]
const exemplos = casos.map(([entrada, titulo, gancho]) => {
  const { ideia, numero } = ideiaDoProximoEpisodio({ ...entrada, episodio: { title: titulo, script: 'HOOK\n' + gancho } })
  assert.deepEqual(lerEpisodioPronto(ideia), { numero, serie: entrada.titulo ?? '', titulo, gancho, daCasa: false })
  return { texto: ideia, titulo, gancho, numero }
})
// Os três cartões de "What happens next?" (Library e filme pronto) mandam o texto dirigido: a tela mostra o cartão escolhido.
const { directedIdea, filmDirections } = m('lib/growth/filmDirections')
const dirigidos = []
for (const [entrada] of casos) for (const nome of ['The Quiet Orbit', 'The Fox and the Lantern', 'The Last Train']) for (const { label, idea } of filmDirections(nome)) {
  for (const fim of [entrada.narracao, null, 'The bell rings. ' + 'far away '.repeat(60) + 'home.', 'One.\nA door opens in the sea.']) {
    const { ideia, numero } = ideiaDoProximoEpisodio({ ...entrada, episodio: null })
    const texto = directedIdea(ideia, idea, fim)
    assert.deepEqual(lerEpisodioPronto(texto), { numero, serie: entrada.titulo ?? '', titulo: label, gancho: idea, daCasa: true }, texto)
    dirigidos.push({ texto, titulo: label, gancho: idea, numero })
  }
}
assert.equal(new Set(dirigidos.map(d => d.titulo)).size, 9)
{
  const { texto: d, gancho } = dirigidos[0]
  for (const s of [d.replace(gancho, 'Follow my own idea.'), d.replace('Preserve the existing', 'Preserve an existing'), d.replace('Previous ending:', 'The ending:'),
    d.replace(/\nThis episode: .*$/, ''), d + ' And a dragon.', d.replace('Keep the same characters', 'Keep these characters'), d.replace('Previous ending: ', 'Previous ending: ' + 'x'.repeat(181))]) {
    assert.notEqual(s, d)
    assert.equal(lerEpisodioPronto(s), null, s)
  }
  assert.equal(lerEpisodioPronto(d.replace('Lina', 'Lena'), d), null)
}
// O menu usa o dicionário do fluxo. Os demais idiomas ficam nas tabelas da interface.
const fluxo = JSON.parse(ler('lib/ui/fluxoACopy.json'))
const extras = m('lib/ui/interfaceBotoes0411').INTERFACE_BOTOES_0411
const hi = m('lib/ui/interfaceHindi').INTERFACE_HI
for (const { code } of m('lib/ui/interfaceLanguage').INTERFACE_LANGUAGE_OPTIONS.concat({ code: 'he' })) {
  if (code === 'en' || code === 'pt') continue
  const d = fluxo[code] ?? (code === 'hi' ? hi : extras[code])
  for (const k of ['Episode {n} is ready', 'Read or change the text', 'In the box above', 'From your previous film.']) {
    assert.ok(d[k]?.trim() && d[k] !== k, code + ': ' + k)
    assert.equal(d[k].includes('{n}'), k.includes('{n}'))
    assert.doesNotMatch(d[k], /[—–]/)
  }
}
const { texto } = exemplos[0]
const editado = texto.replace('knocking', 'knockIng')
const falsos = [texto.replace('This episode:', 'This episodE:'), texto.replace('payoff', 'payOff'),
  texto.replace(/This episode: .*\n/, ''), texto + '\n', ' ' + texto, texto.replace('Main character:', 'Lead:'),
  texto.replace('Story so far:', 'Also in the story:'), 'Episode 2 of my series.\nThis episode: Out at Sea. Lina sees a whale.']
for (const s of falsos) assert.equal(lerEpisodioPronto(s), null)
assert.equal(lerEpisodioPronto(editado, texto), null)
const caixa = p => p.id === 'cx-ideia', botao = p => p['data-testid'] === 'studio-simple-generate'
const limpar = p => p['data-proximo-limpar'] !== undefined, abrirTexto = p => p['aria-controls'] === 'cx-ideia'
const cartao = qual => p => p['data-sv-historia'] === qual
const titulo = p => p.id === 'fa-titulo', resumo = p => p.className === 'sv-resumo'
const link = prompt => ({ duration: '35', script_mode: 'ai', prompt, engine: 'seedance', series: '1', continuation_source: 'next_episode_button', series_parent: id })
async function montar({ fontes = {}, casa = true, via = 'link', valor = texto, visitante = false, sessao = new Map(), local = new Map(), q = via === 'link' ? link(valor) : {}, foto = capa } = {}) {
  const chamadas = [], linhas = [outro, id].map(i => ({ id: i, title: 'Film ' + i, duration: 35, quality_mode: 'cinematic_ai', thumbnail_url: i === id ? foto : '/outra.webp' }))
  const banco = () => {
    chamadas.push('historias')
    const el = new Proxy({}, { get: (_, k) => k === 'then' ? ok => ok({ data: linhas }) : () => el })
    return el
  }
  let foco, subiu = 0
  const campo = { style: {}, value: '', focus: () => { foco = 'texto' } }
  const t = abrir({ fontes, conta: () => visitante ? null : dono, sessao, local, banco, campo, comoNoNavegador: true })
  // A bancada só liga refs de objeto. Monte também o ref de função do aviso:
  // o id antes vinha no HTML e hoje só é atribuído depois da hidratação.
  const palco = t.m('components/fluxoA/Palco'), aviso = palco.LugarDoAviso
  window.dispatchEvent = () => true
  palco.LugarDoAviso = () => {
    const div = aviso(), el = { id: div.props.id }
    div.ref(el)
    assert.equal(el.id, 'film-cookie-slot')
    return React.cloneElement(div, { id: el.id })
  }
  // O Link simplificado da bancada omite o onClick. Encaminhar os atributos como no navegador.
  t.m('next/link').default = props => React.createElement('a', props)
  t.m('@/lib/analytics').editorSignupAttribution = () => new URLSearchParams()
  const eventos = []
  t.m('@/lib/analytics').trackClosedEvent = async (nome, props) => { eventos.push([nome, props]); return 'stored' }
  window.requestIdleCallback = f => { f(); return 1 }
  window.cancelIdleCallback = () => {}
  window.location.assign = url => t.log.pushes.push(url)
  window.location.search = '?' + new URLSearchParams(q)
  document.querySelector = sel => sel.includes('studio-simple-generate') ? {
    closest: () => ({ scrollIntoView: () => { subiu++ } }), focus: () => { foco = 'gerar' },
  } : null
  const fetchBase = globalThis.fetch
  globalThis.fetch = async url => {
    chamadas.push(String(url))
    if (url !== '/api/create/next-episode') return fetchBase(url)
    const proximo = { texto: valor, filme: { id, titulo: 'The Quiet Orbit', video: '/a.mp4', poster: foto }, numero: 2, serie: 'The Quiet Orbit', ajustes: { seconds: 35 } }
    return { ok: true, json: async () => ({ dono, proximo }) }
  }
  const entry = t.m('lib/create/publicEditor').filmEntry(q, visitante, true)
  const { origem } = t.m('lib/create/chegadaNaTelaNova2412').chegadaNaTelaNova(q)
  if (origem) entry.origem = origem
  if (casa && !visitante) entry.episodioCasa = dono
  await t.montar(React.createElement(t.m('components/create/StudioNaMoldura').default, {
    entry, showFilmStyle: true, caixaNova: true, fluxoA: true, ideiaInicial: entry.text, proximoNaCaixa: via === 'box', motor: 'seedance', campanha: 'create_film',
  }))
  await t.assentar()
  const rotulo = sel => t.texto(t.um(sel, String(sel)))
  return Object.assign(t, { foco: () => foco, subiu: () => subiu, chamadas, rotulo,
    campo: () => t.um(caixa, 'caixa').props, eventos: n => eventos.filter(([nome]) => nome === n).map(([, p]) => p),
    gerar: async () => { await t.clicar(botao, 'Generate'); return pedidoLocal(t, 0, dono) },
  })
}
function conferir(t, via, exemplo = exemplos[0]) {
  const { numero, titulo: nome, gancho, texto: valor } = exemplo
  assert.equal(t.rotulo(titulo), 'Episode ' + numero + ' is ready')
  assert.equal(t.rotulo(resumo), nome + gancho)
  assert.equal(t.campo().value, valor)
  assert.equal(t.campo().hidden, true)
  assert.equal(t.um(p => p['data-frente'], 'carta').props['aria-label'], gancho)
  assert.deepEqual(t.eventos('episode_ready_shown'), [{ video_id: id, numero, via }])
}
function tela(t, anterior = false, via = 'link') {
  const nodes = t.achar(() => true)
  if (!anterior) {
    const { earlyEditor } = t.m('components/fluxoA/earlyEditor')
    const scripts = nodes.filter(n => n.type === 'script' && n.props.dangerouslySetInnerHTML?.__html === earlyEditor)
    assert.equal(scripts.length, 1)
    nodes.splice(nodes.indexOf(scripts[0]), 1)
  }
  return JSON.stringify(nodes.map(({ type, props: { children, ...p } }) => {
    if (!anterior && type === 'textarea' && p.id === 'cx-ideia') {
      assert.equal(p['data-idea-sample'], via === 'box' ? '' : undefined)
      delete p['data-idea-sample']
    }
    return [type, p, t.texto({ props: { children } })]
  }))
}
// O mesmo destinatário que abre o pedido local e faz o POST. Interromper no escritor simulado.
async function corpoDoPedido(t, pedido) {
  const destino = await montarDestino(pessoa(150), 'app/(dashboard)/studio/create/PedidoLocal.tsx',
    { id: pedido.id, initialUserId: dono, fluxoA: true, seedance15: true }, t.log.pushes[0],
    p => p === '/api/compose/active' ? [{ state: 'none' }] : [ESCRITOR, ANALISE].includes(p) ? [{ error: 'expired' }, 401] : null,
    null, [...t.log.sessao])
  destino.fala()
  await destino.ate(() => destino.de(ESCRITOR).length, 'chegou ao escritor')
  const corpos = destino.de(ESCRITOR)
  assert.equal(corpos.length, 1)
  assert.equal(corpos[0].topic, texto)
  assert.equal(destino.de(FILMES).length, 0)
  await destino.aba.desmontar()
  return JSON.stringify(corpos[0])
}
for (const e of exemplos) conferir(await montar({ valor: e.texto }), 'link', e)
for (const e of [dirigidos[0], dirigidos[4 * 3 + 5], dirigidos.at(-1)]) {
  const t = await montar({ valor: e.texto })
  conferir(t, 'link', e)
  await t.clicar(abrirTexto, 'abrir')
  assert.ok(!t.campo().hidden && t.campo().value === e.texto)
  assert.equal((await t.gerar()).query.get('prompt'), e.texto)
}
for (const via of ['link', 'box']) {
  const antes = await montar({ fontes: base, via })
  const visual = tela(antes, true), preco = antes.rotulo(botao), original = await antes.gerar()
  assert.equal(original.query.get('prompt'), texto)
  const corpoBase = await corpoDoPedido(antes, original)
  for (const op of [{ fontes: chave('off') }, { fontes: chave('casa'), casa: false }]) {
    const t = await montar({ ...op, via })
    assert.equal(tela(t, false, via) === visual, true, 'off ou conta externa difere da base')
    assert.equal(t.eventos('episode_ready_shown').length, 0)
  }
  for (const abrirAntes of [false, true]) {
    const t = await montar({ via })
    conferir(t, via)
    assert.ok(t.achar(p => p.src === capa).length >= 2)
    assert.equal(t.rotulo(botao), preco)
    assert.ok(t.rotulo(cartao(id)).endsWith('In the box above'))
    assert.ok(t.rotulo(cartao(outro)).endsWith('Next episode'))
    const antesDoToque = [...t.chamadas]
    for (let i = 0; i < 2; i++) await t.clicar(cartao(id), 'cartão')
    assert.deepEqual(t.chamadas, antesDoToque)
    assert.deepEqual(t.log.pushes, [])
    assert.ok(t.subiu() && t.foco() === 'gerar')
    assert.deepEqual(t.eventos('episode_card_returned'), [{ video_id: id, numero: 2, via }])
    if (abrirAntes) {
      await t.clicar(abrirTexto, 'abrir')
      assert.equal(t.foco(), 'texto')
      assert.ok(!t.campo().hidden && t.campo().value === texto)
      assert.deepEqual(t.eventos('episode_text_opened'), [{ video_id: id, numero: 2, via }])
    }
    const pedido = await t.gerar()
    assert.equal(pedido.query.toString(), original.query.toString())
    assert.deepEqual(pedido.draft, original.draft)
    assert.equal(await corpoDoPedido(t, pedido), corpoBase)
    assert.equal(t.log.events.filter(([n, v]) => n === 'next_episode_generate_clicked' && v.episode_ready).length, 1)
    assert.equal(t.eventos('episode_ready_shown').length, 1)
    const volta = await montar({ via, q: { checkout_return: pedido.id }, sessao: t.log.sessao })
    conferir(volta, via)
    assert.equal((await volta.gerar()).query.toString(), original.query.toString())
  }
  const semSaldo = await montar({ via })
  const enviado = await semSaldo.gerar()
  const caminho = semSaldo.m('lib/create/saidaDaParede2712').pedidoParou(dono, texto, enviado.draft, 0)
  assert.ok(caminho?.startsWith('/create/film'))
  const deVolta = await montar({ via, q: Object.fromEntries(new URL(caminho, 'https://teste.invalid').searchParams), sessao: semSaldo.log.sessao })
  conferir(deVolta, via)
  assert.equal((await deVolta.gerar()).query.toString(), original.query.toString())
  const ed = await montar({ via })
  await ed.clicar(abrirTexto, 'abrir')
  await ed.escrever(caixa, editado, 'editar')
  assert.equal(ed.rotulo(titulo), 'What do you want to make?')
  assert.ok(ed.rotulo(cartao(id)).endsWith('Next episode'))
  assert.equal((await ed.gerar()).query.get('prompt'), editado)
  const limpo = await montar({ via })
  await limpo.clicar(limpar, 'Clear')
  assert.equal(limpo.campo().value, '')
  assert.equal(limpo.foco(), 'texto')
  assert.ok(limpo.rotulo(cartao(id)).endsWith('Next episode'))
  assert.equal(limpo.achar(p => p['data-episodio'] !== undefined).length, 0)
  await limpo.escrever(caixa, 'The cat takes the last train home.', 'novo')
  assert.ok(!(await limpo.gerar()).query.has('series_parent'))
  console.log(via, '· off idêntico, preço, duplo toque, limpar, edição, pedido local, corpo do POST ao escritor e volta dos planos')
}

for (const valor of [falsos[1], falsos[2], falsos.at(-1)]) {
  const antigo = tela(await montar({ fontes: base, valor }), true)
  assert.ok(tela(await montar({ valor })) === antigo)
}
assert.ok(!(await montar({ q: { prompt: texto } })).achar(resumo).length)
// O servidor da caixa automática normalmente entrega só a narração. Não inventar título ou número.
const natural = { via: 'box', valor: exemplos[0].gancho }
assert.equal(tela(await montar(natural), false, natural.via) === tela(await montar({ ...natural, fontes: base }), true), true)
const semCapa = await montar({ foto: null })
conferir(semCapa, 'link')
assert.ok(semCapa.achar(p => p.src?.includes('/home-zero/')).length)
const quebrada = await montar()
quebrada.achar(p => p.src === capa)[0].props.onError()
await quebrada.assentar()
assert.equal(quebrada.achar(p => p.src === capa).length, 1)
assert.equal(quebrada.um(p => p['data-frente'], 'exemplo').props['aria-label'], exemplos[0].gancho)
const publico = chave('public')
for (const casa of [true, false]) for (const editar of [false, true]) {
  const fontes = casa ? chave('casa') : publico
  const v = await montar({ fontes, visitante: true })
  if (casa) assert.equal(v.achar(resumo).length, 0)
  else conferir(v, 'link')
  if (editar) {
    if (!casa) await v.clicar(abrirTexto, 'ler')
    await v.escrever(caixa, editado, 'mudar')
  }
  await v.clicar(p => p['data-fa-login'] !== undefined, 'login')
  const url = new URL(v.log.pushes[0], 'https://teste.invalid')
  assert.equal(url.pathname, '/login')
  const volta = url.searchParams.get('redirect')
  v.m('lib/create/publicEditor').bindHomeFilmPasswordLogin(volta, dono)
  const t = await montar({ fontes, casa, local: v.log.local, sessao: v.log.sessao,
    q: Object.fromEntries(new URL(volta, url).searchParams) })
  if (editar) assert.ok(!t.achar(resumo).length)
  else conferir(t, 'link')
  const pedido = await t.gerar()
  assert.equal(pedido.query.get('prompt'), editar ? editado : texto)
  assert.equal(pedido.query.get('series_parent'), id)
}
// Parecer de 29/12: sair pelo topo (planos, Library) guarda a mesma marca de edição do login; e a volta de uma recusa não põe o foco num campo guardado.
const fonteDoStudio = ler(studio)
assert.equal(fonteDoStudio.split("origem?.episodioDe && texto !== (proximo?.texto ?? originalDoLink) ? { episodioEditado: true as const } : {}").length, 3)
assert.match(fonteDoStudio, /hdNoRascunho, ativo, origem, proximo, originalDoLink\]\)/)
assert.match(fonteDoStudio, /if \(campo\.hidden\) \{ document\.querySelector<HTMLElement>\('\[aria-controls="cx-ideia"\]'\)\?\.focus\(\{ preventScroll: true \}\); return \}\n\s+const celular/)
console.log('4 línguas, 3 fechos, duas fichas, sem ficha, sem história, factual, falsos, sem capa, login com e sem edição')
const mutantes = [
  [alterar(flag, 'texto !== original ||', ''), async t => {
    await t.clicar(abrirTexto, 'abrir')
    await t.escrever(caixa, editado, 'editar')
    assert.equal(t.rotulo(titulo), 'What do you want to make?')
  }],
  [alterar(filme, "pronto ? [ganchoDoPronto ?? '']", 'pronto ? [c.texto]'), async t => conferir(t, 'link')],
  [alterar(studio, 'motor, texto: t, duracao, formato, lingua: linguaDoPedido', 'motor, texto: t.slice(1), duracao, formato, lingua: linguaDoPedido'), async t => assert.equal((await t.gerar()).query.get('prompt'), texto)],
  [alterar(vivo, 'if (h.id === naCaixa)', 'if (false)'), async t => {
    await t.clicar(cartao(id), 'voltar')
    assert.equal(t.foco(), 'gerar')
  }],
  [alterar(filme, 'nome, { video_id, numero, via }', 'nome, { video_id, numero, via, texto: c.texto }'), async t => conferir(t, 'link')],
  // O cartão de continuação: sem reconhecer a direção, sem tirar o fim do filme anterior e com o nome trocado pelo gancho.
  [alterar('lib/growth/filmDirections.ts', 'text === idea)', 'text === idea + "?")'), async t => conferir(t, 'link', dirigidos[0]), dirigidos[0].texto],
  [alterar(flag, '/^Previous ending: .{1,180}$/', '/^Previous ending; .{1,180}$/'), async t => conferir(t, 'link', dirigidos[0]), dirigidos[0].texto],
  [alterar(filme, 'pronto.daCasa ? t(pronto.titulo)', 'pronto.daCasa ? t(pronto.gancho)'), async t => conferir(t, 'link', dirigidos[0]), dirigidos[0].texto],
]
for (const [fontes, prova, valor] of mutantes) {
  const t = await montar({ fontes, ...(valor ? { valor } : {}) })
  await assert.rejects(() => prova(t), e => e.code === 'ERR_ASSERTION')
}
console.log('EPISODIO-PRONTO-2912 · passou ·', mutantes.length, 'defeitos introduzidos e rejeitados')
