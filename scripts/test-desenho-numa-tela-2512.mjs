// DESENHO-NUMA-TELA-2512 — /create/cartoon com as ferramentas na caixa. Monta a tela REAL (KidsCartoonNaCaixa → KidsCartoonTemplate → CartoonNoFluxo),
// sem navegador e sem rede, compara com a tela do elenco (chave em 'off') e quebra cada regra de propósito.
// Uso: node scripts/test-desenho-numa-tela-2512.mjs
import React from 'react'
import { existsSync, readFileSync } from 'node:fs'
import { abrir } from './test-support/tela-viva-2312.mjs'

const ler = f => readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const CHAVE = 'lib/create/desenhoNumaTela2512.ts', TELA = 'components/fluxoA/CartoonNoFluxo.tsx', EDITOR = 'components/kidsCartoon/KidsCartoonTemplate.tsx', CAIXA = 'components/create/KidsCartoonNaCaixa.tsx', PALCO = 'components/fluxoA/Palco.tsx', PRONTAS = 'components/fluxoA/ideiasProntas.ts'
/** A janela dos planos tem o teste dela; aqui basta saber que ela abriu. */
const JANELA = { 'components/kidsCartoon/CartoonPlanDialog.tsx': "import React from 'react'\nexport default function P(p: { story: string }) { return <div data-janela-dos-planos={p.story} /> }" }
const COM_ELENCO = { [CHAVE]: ler(CHAVE).replace("= 'public' as", "= 'off' as") }
const com = (nome, valor) => p => valor === undefined ? p[nome] !== undefined : p[nome] === valor
const classe = nome => p => String(p.className ?? '').split(' ').includes(nome)
const ideia = p => p.id === 'cx-ideia', gerar = com('data-testid', 'fluxo-ideia-segue'), chip = id => p => p['data-cx-chip'] === id
const dentro = (no, pred, fora = []) => { if (Array.isArray(no)) no.forEach(n => dentro(n, pred, fora)); else if (no && typeof no === 'object') { if (typeof no.type === 'string' && pred(no.props, no.type)) fora.push(no); dentro(no.props?.children ?? null, pred, fora) } return fora }
const TEXTO = 'A shy cloud learns to rain on a tiny garden.'
const HISTORIA = 'The cloud was shy. One drop fell. The garden smiled.'

async function rodar(fontes = {}, so = null) {
  const caso = nome => !so || so === nome, erros = [], checa = (nome, certo) => { if (!certo) erros.push(nome) }
  const montar = async ({ props = {}, plano = true, filmeGratis = false, visitante = false, campo = null, historia = { script: HISTORIA, caption: 'c' }, segura = null } = {}) => {
    const t = abrir({ fontes: { ...JANELA, ...fontes }, campo, conta: () => visitante ? null : 'conta-de-teste', caminho: '/create/cartoon' }), pedidos = []
    globalThis.window.requestIdleCallback = f => { f(); return 1 }; globalThis.window.cancelIdleCallback = () => {}; globalThis.window.location.assign = u => t.log.pushes.push(u)
    globalThis.window.location.pathname = '/create/cartoon'; globalThis.window.location.href = 'https://x.test/create/cartoon'; globalThis.location = globalThis.window.location
    Object.assign(globalThis.document, { body: { style: {}, dataset: {} }, documentElement: { dataset: {}, style: { setProperty() {}, removeProperty() {} }, classList: { add() {}, remove() {}, contains: () => false } }, visibilityState: 'visible', hidden: false })
    globalThis.fetch = async (url, o = {}) => {
      const u = String(url); pedidos.push([u, o.body ? JSON.parse(o.body) : null])
      if (u.startsWith('/api/kids-cartoon/story')) { if (segura) await segura; return { ok: true, status: 200, json: async () => historia } }
      const corpo = u.startsWith('/api/kids-venda/status') ? { cartoon_plan: plano, free_film: filmeGratis } : u.startsWith('/api/me/credits') ? { credits: 200 } : {}
      return { ok: true, status: 200, json: async () => corpo }
    }
    await t.montar(React.createElement(t.m('components/create/KidsCartoonNaCaixa').default, { fluxoA: true, showRecreate: false, showClip: false, visitante, accountId: visitante ? null : 'conta-de-teste', ...props }))
    await t.assentar()
    return Object.assign(t, { pedidos, historias: () => pedidos.filter(([u]) => u.startsWith('/api/kids-cartoon/story')).map(([, b]) => b), filmes: () => pedidos.filter(([u]) => u.includes('generate-video')) })
  }
  const escrito = t => t.um(ideia, 'ideia').props.value
  const quem = t => t.texto(t.um(chip('personagem'), 'personagem'))
  const abrirChip = async (t, id) => { t.um(chip(id), id).props.onClick({ currentTarget: { focus() {}, contains: () => true } }); await t.assentar() }

  if (caso('caixa')) {
    const t = await montar()
    checa('as ferramentas ficam dentro da caixa', ['duracao', 'personagem', 'narracao', 'legenda', 'mais'].every(id => dentro(t.um(classe('fa-caixa'), 'caixa'), chip(id)).length === 1))
    checa('sem escolha, estrela o personagem da cena de trás', quem(t) === 'Lumi' && t.um(com('data-cx-exemplo', 'raposinha'), 'cena').props['aria-pressed'] === true)
    checa('o preço do botão é o que o editor cobra', t.texto(t.um(gerar, 'gerar')) === `Generate video${t.m('lib/credits/engineCost').creditCostForDuration('cinematic_ai', true, t.m('lib/kidsCartoon/kidsCartoon').KIDS_CARTOON_DEFAULT_DURATION ?? 35)} credits`)
    await t.clicar(gerar, 'gerar')
    checa('caixa vazia diz o que falta e não pede nada', t.historias().length === 0 && t.achar(classe('fa-falta')).length === 1 && !t.um(gerar, 'gerar').props.disabled)
    await t.escrever(ideia, TEXTO, 'ideia')
    await abrirChip(t, 'duracao'); await t.clicar(com('data-kids-duration', '15'), '15 s')
    checa('trocar o tamanho muda o preço do botão', t.texto(t.um(gerar, 'gerar')).includes(String(t.m('lib/credits/engineCost').creditCostForDuration('cinematic_ai', true, 15)) + ' credits'))
    await t.clicar(gerar, 'gerar')
    const [h] = t.historias()
    checa('um clique escreve a história com o que está na caixa', t.historias().length === 1 && h.character === 'lumi' && h.duration === 15 && h.idea === TEXTO && h.language === 'en')
    checa('a história abre para revisar e nenhum filme começa', escrito(t) === HISTORIA && t.filmes().length === 0 && t.achar(com('data-testid', 'cartoon-caixa-generate')).length === 1)
    checa('não passa pela tela do elenco', t.achar(classe('fa-elenco')).length === 0)
  }
  if (caso('duplo')) {
    let solta; const segura = new Promise(r => { solta = r }), t = await montar({ segura })
    await t.escrever(ideia, TEXTO, 'ideia')
    const b = t.um(gerar, 'gerar').props; b.onClick({}); await t.assentar()
    checa('escrevendo, o botão diz isso e some o preço', /Writing/.test(t.texto(t.um(gerar, 'gerar'))) && !/credits/.test(t.texto(t.um(gerar, 'gerar'))))
    await t.clicar(gerar, 'gerar'); t.um(ideia, 'ideia').props.onKeyDown({ key: 'Enter', ctrlKey: true, preventDefault() {}, currentTarget: { value: TEXTO } }); await t.assentar()
    checa('cliques seguidos pedem uma história só', t.historias().length === 1)
    solta(); await t.assentar(); await t.assentar()
  }
  if (caso('elenco')) {
    const t = await montar()
    await abrirChip(t, 'personagem')
    const rostos = t.achar(com('data-kids-character')), todos = t.m('lib/kidsCartoon/kidsCartoon').KIDS_CHARACTERS
    checa('o painel mostra todos os personagens, com o rosto', rostos.length === todos.length && rostos.every(r => dentro(r, (p, tipo) => tipo === 'img')[0]?.props.src === `/kids-cartoon/rosto/${r.props['data-kids-character']}.webp`))
    await t.clicar(com('data-kids-character', 'miso'), 'Miso')
    const caminho = t.m('lib/create/cartoonWorld').worldFor('miso').paths[0].idea
    checa('escolher fecha o painel e troca quem estrela', quem(t) === 'Miso' && t.achar(classe('fa-painel')).length === 0)
    checa('com a caixa vazia, a história dele entra com o nome', escrito(t) === 'Miso ' + caminho)
    checa('quem não tem cena aparece num cartão, e nenhuma cena fica acesa', t.achar(com('data-lead', 'miso')).length === 1 && t.achar(com('data-cx-exemplo')).filter(c => c.props['aria-pressed']).length === 0)
    await t.clicar(gerar, 'gerar')
    checa('o pedido leva a história como sempre, sem repetir o nome', t.historias()[0].idea === caminho && t.historias()[0].character === 'miso')
    const o = await montar(); await o.escrever(ideia, TEXTO, 'ideia'); await abrirChip(o, 'personagem'); await o.clicar(com('data-kids-character', 'otto'), 'Otto')
    checa('o texto da pessoa fica quando ela troca o personagem', escrito(o) === TEXTO && quem(o) === 'Otto')
    checa('quem tem cena acende a cena dele', o.um(com('data-cx-exemplo', 'robo'), 'cena').props['aria-pressed'] === true && o.achar(com('data-lead')).length === 0)
    await o.clicar(com('data-cx-exemplo', 'fynn'), 'cena do Fynn')
    checa('a cena troca o personagem e não toca no texto da pessoa', quem(o) === 'Fynn' && escrito(o) === TEXTO)
  }
  if (caso('mais')) {
    const t = await montar(); await abrirChip(t, 'mais')
    const painel = t.um(classe('fa-painel'), 'painel')
    checa('More tem os começos de história, o convidado e o personagem próprio', dentro(painel, com('data-cartoon-path')).length === 3 && dentro(painel, com('data-story-guest')).length === 1 && dentro(painel, classe('own-lead')).length === 1)
    await t.clicar(com('data-cartoon-path', 2), 'segundo começo')
    checa('escolher um começo fecha o painel e escreve na caixa', t.achar(classe('fa-painel')).length === 0 && escrito(t) === 'Lumi ' + t.m('lib/create/cartoonWorld').worldFor('lumi').paths[1].idea)
    await abrirChip(t, 'legenda'); t.um((p, tipo) => tipo === 'input' && p.type === 'checkbox', 'legenda').props.onChange({ target: { checked: false } }); await t.assentar()
    checa('a legenda desligada aparece na caixa', t.texto(t.um(chip('legenda'), 'legenda')) === 'No captions')
  }
  if (caso('conta')) {
    const s = await montar({ plano: false }); await s.escrever(ideia, TEXTO, 'ideia')
    checa('conta sem plano não vê preço em créditos', s.texto(s.um(gerar, 'gerar')) === 'Generate video')
    await s.clicar(gerar, 'gerar')
    checa('conta sem plano abre os planos com a ideia, e nada começa', s.historias().length === 0 && s.achar(com('data-janela-dos-planos', TEXTO)).length === 1 && s.log.events.some(([n]) => n === 'kids_cartoon_plans_clicked'))
    const v = await montar({ visitante: true }); await v.escrever(ideia, TEXTO, 'ideia')
    checa('visitante não vê preço em créditos', v.texto(v.um(gerar, 'gerar')) === 'Generate video')
    checa('visitante vê que o desenho é dos planos pagos', v.achar(classe('fa-suave')).some(n => v.texto(n).startsWith('Included in paid plans')))
    await v.clicar(gerar, 'gerar')
    checa('visitante não gasta nada: nenhuma história é escrita', v.historias().length === 0)
  }
  if (caso('gratis')) {
    // DESENHO-GRATIS-2512 — quem ainda tem o filme grátis faz o desenho dele de graça: a ideia vai para Films, com estilo de desenho e 15 s.
    const guardado = t => [...t.log.sessao.values(), ...t.log.local.values()].map(v => { try { return JSON.parse(v).draft } catch { return null } }).find(Boolean)
    const g = await montar({ plano: false, filmeGratis: true })
    checa('conta com filme grátis: o botão diz que é grátis e a caixa abre em 15 s', g.texto(g.um(gerar, 'gerar')) === 'First film free' && g.texto(g.um(chip('duracao'), 'duração')) === '15 s')
    checa('a linha diz o que o plano dá, com o nome de quem estrela', g.achar(com('data-desenho-gratis', 'sim')).map(g.texto).join('').startsWith('Your first 15 s cartoon is free. With a plan, Lumi looks the same in every episode.'))
    await g.escrever(ideia, TEXTO, 'ideia'); await g.clicar(gerar, 'gerar')
    checa('um clique leva a ideia para Films, com estilo de desenho, sem escrever história nem abrir planos', g.log.pushes.length === 1 && g.log.pushes[0].startsWith('/create/film?') && g.historias().length === 0 && g.achar(com('data-janela-dos-planos')).length === 0 && guardado(g)?.text === TEXTO && guardado(g)?.look === 'animated3d' && guardado(g)?.duration === 15)
    const p = await montar({ plano: false, filmeGratis: true }); await p.escrever(ideia, TEXTO, 'ideia')
    await abrirChip(p, 'duracao'); await p.clicar(com('data-kids-duration', '35'), '35 s')
    checa('tamanho maior é dos planos, e o grátis continua a um toque', p.texto(p.um(gerar, 'gerar')) === 'Generate video' && p.achar(com('data-desenho-gratis', 'plano')).length === 1)
    await p.clicar(gerar, 'gerar'); checa('com tamanho maior o botão abre os planos', p.achar(com('data-janela-dos-planos', TEXTO)).length === 1 && p.log.pushes.length === 0)
    const m = await montar({ plano: false, filmeGratis: true }); await abrirChip(m, 'personagem'); await m.clicar(com('data-kids-character', 'miso'), 'Miso'); await m.clicar(gerar, 'gerar')
    checa('a história pronta viaja com quem a vive', guardado(m)?.text === 'Miso (Baker kitten) ' + m.m('lib/create/cartoonWorld').worldFor('miso').paths[0].idea && guardado(m)?.language === 'en')
    const v = await montar({ visitante: true, props: { gratisNoPais: true } }); await v.escrever(ideia, TEXTO, 'ideia')
    checa('visitante do país grátis vê o grátis no botão', v.texto(v.um(gerar, 'gerar')) === 'First film free' && v.texto(v.um(chip('duracao'), 'duração')) === '15 s')
    checa('o texto da pessoa decide a língua da voz', guardado(g)?.language === 'auto')
    await v.clicar(gerar, 'gerar')
    checa('e vai direto ao cadastro, com volta para Films', v.log.pushes.length === 1 && v.log.pushes[0].startsWith('/signup') && decodeURIComponent(v.log.pushes[0]).includes('/create/film?draft=') && guardado(v)?.text === TEXTO && guardado(v)?.look === 'animated3d')
    const vazio = await montar({ visitante: true, props: { gratisNoPais: true } }); await vazio.clicar(gerar, 'gerar')
    checa('sem ideia, o grátis também diz o que falta', vazio.log.pushes.length === 0 && vazio.achar(classe('fa-falta')).length === 1)
    const casa = await montar({ plano: false, filmeGratis: true, props: { ideiaInicial: TEXTO } })
    checa('ideia que chega da home também abre no tamanho grátis', casa.texto(casa.um(chip('duracao'), 'duração')) === '15 s' && casa.texto(casa.um(gerar, 'gerar')) === 'First film free')
    const l = await montar({ visitante: true, props: { gratisNoPais: true } }); await l.escrever(ideia, TEXTO, 'ideia'); await abrirChip(l, 'narracao')
    l.um((p, tipo) => tipo === 'select' && p.id === 'cx-lingua-desenho', 'língua').props.onChange({ target: { value: 'es' } }); await l.assentar(); await l.clicar(gerar, 'gerar')
    checa('outra língua segue grátis e viaja para Films', guardado(l)?.language === 'es' && l.log.pushes[0]?.startsWith('/signup'))
    const a = await montar({ props: { gratisNoPais: true } })
    checa('assinante nunca vê o grátis', a.achar(com('data-desenho-gratis')).length === 0 && /credits/.test(a.texto(a.um(gerar, 'gerar'))))
  }
  if (caso('chegada')) {
    const t = await montar({ props: { ideiaInicial: TEXTO, personagemInicial: 'otto' } })
    checa('ideia que chega de fora abre na caixa, com as ferramentas', escrito(t) === TEXTO && quem(t) === 'Otto' && t.achar(chip('duracao')).length === 1 && t.achar(classe('fa-elenco')).length === 0)
    const c = await montar({ props: { coraAllowed: true } })
    checa('a conta do dono abre com o mesmo personagem do cliente', quem(c) === 'Lumi')
    const campo = { value: TEXTO, focus() {}, style: {}, scrollHeight: 60 }, cedo = await montar({ campo })
    checa('texto digitado antes de a página acordar entra na caixa', escrito(cedo) === TEXTO)
  }
  if (caso('arquivos')) {
    const t = await montar(), { rostoPequeno } = t.m('components/fluxoA/ideiasProntas'), { cartoonCharacters } = t.m('lib/kidsCartoon/kidsCartoon')
    checa('cada personagem tem o arquivo do rosto', cartoonCharacters(false).every(c => existsSync('public' + rostoPequeno(c))))
    checa('a personagem privada segue no retrato dela', rostoPequeno({ id: 'cora', portrait: '/api/kids-cartoon/cora-portrait' }) === '/api/kids-cartoon/cora-portrait')
  }
  return erros
}

const certo = await rodar(), antiga = await (async () => { const e = await rodar(COM_ELENCO, 'caixa').catch(() => ['quebrou']); return e.length > 0 })()
if (certo.length) { console.error('FALHOU', certo); process.exit(1) }
if (!antiga) { console.error("com a chave em 'off' a tela deveria voltar ao elenco"); process.exit(1) }

const troca = (f, de, para) => { const t = ler(f); if (!t.includes(de)) throw new Error('sem alvo: ' + f + ' ' + de.slice(0, 70)); return { [f]: t.replace(de, () => para) } }
const MUTANTES = [
  ['ferramentas fora da caixa', 'caixa', troca(TELA, '{escrita}{UMA_TELA && <Ajustes', '{escrita}{false && <Ajustes')],
  ['volta o Leo como padrão', 'caixa', troca(CAIXA, "? 'lumi' : undefined", '? undefined : undefined')],
  ['preço fixo', 'caixa', troca(TELA, '&& !k.busy ? precoDaFala ?? k.cost : precoDaFala', '&& !k.busy ? 21 : null')],
  ['volta a passar pelo elenco', 'caixa', troca(TELA, 'if (UMA_TELA) comecar(); else aoElenco(); return', 'aoElenco(); return')],
  ['dois pedidos em dois cliques', 'duplo', troca(TELA, '    if (k.busy) return\n    setFalta(false)\n', '    setFalta(false)\n')],
  ['nome repetido no pedido', 'elenco', troca(TELA, 'const naCaixa = UMA_TELA && caminho ? `${k.char.name} ${k.idea}` : ideia', 'const naCaixa = ideia')],
  ['trocar personagem apaga o texto', 'elenco', troca(TELA, 'if (!k.ideaId && (caminho || !k.idea.trim()))', 'if (!k.ideaId)')],
  ['painel fica aberto depois da escolha', 'elenco', troca(TELA, 'escolherPersonagem(c.id); f() }}', 'escolherPersonagem(c.id) }}')],
  ['quem não tem cena some', 'elenco', troca(TELA, '{UMA_TELA && !cenaDele && <span', '{false && <span')],
  ['começo de história não fecha o painel', 'mais', troca(TELA, 'escolherCaminho(idea); fechar() }}', 'escolherCaminho(idea) }}')],
  ['conta sem plano escreve história', 'conta', troca(EDITOR, 'if (!visitante && semPlano) { irAosPlanos(); return }\n    if (visitante) {', 'if (visitante) {')],
  ['preço para quem não tem plano', 'conta', troca(TELA, 'custo={UMA_TELA && signedIn && !k.semPlano && !k.busy ?', 'custo={UMA_TELA && !k.busy ?')],
  ['grátis para quem não tem', 'conta', troca(TELA, 'k.semPlano && k.filmeGratis)\n  const gratis', 'k.semPlano)\n  const gratis')],
  ['grátis em 35 s', 'gratis', troca(TELA, 'podeGratis && k.duration === TRIAL_FREE_FILM_SECONDS && k.captions', 'podeGratis && k.captions')],
  ['ideia da home abre em 35 s', 'gratis', troca(TELA, 'if (podeGratis && !k.duracaoRestaurada &&', 'if (podeGratis && !k.duracaoRestaurada && !ideia.trim() &&')],
  ['o tamanho escolhido volta sozinho para 15 s', 'gratis', troca(TELA, 'k.setDuration(d);', 'k.setDuration(d, false);')],
  ['a língua escolhida se perde', 'gratis', troca(EDITOR, 'cartoonFreeFilmSignupHref(freeFilmIdea, freeFilmLanguage)', 'cartoonFreeFilmSignupHref(freeFilmIdea)')],
  ['grátis abre os planos', 'gratis', troca(TELA, '    if (gratis) { irGratis(); return }\n', '')],
  ['história pronta sem sujeito', 'gratis', troca(EDITOR, 'const freeFilmIdea = pronta ?', 'const freeFilmIdea = false ?')],
  ['visitante passa por Films antes do cadastro', 'gratis', troca(EDITOR, 'visitante ? cartoonFreeFilmSignupHref(freeFilmIdea, freeFilmLanguage) : ', '')],
  ['grátis sem o estilo de desenho', 'gratis', troca('lib/kidsCartoon/cartoonFreeFilm.ts', "engine: 'seedance', look: 'animated3d', dialogue: null,", "engine: 'seedance', dialogue: null,")],
  ['ideia de fora volta ao elenco', 'chegada', troca(TELA, "useState<'idea' | 'cast'>(!UMA_TELA && ", "useState<'idea' | 'cast'>(")],
  ['dono vê outro personagem', 'chegada', troca(EDITOR, '!personagemInicial && !personagemPadrao && ', '!personagemInicial && ')],
  ['texto digitado cedo se perde', 'chegada', troca(TELA, 'if (UMA_TELA && !ideia && noCampo.trim()) escrever(noCampo)', 'void noCampo')],
  ['rosto que não existe', 'arquivos', troca(PRONTAS, '/kids-cartoon/rosto/', '/kids-cartoon/rostos/')],
]
const vivos = []
for (const [nome, caso, fontes] of MUTANTES) { const e = await rodar(fontes, caso).catch(x => ['quebrou: ' + x.message]); if (!e.length) vivos.push(nome) }
if (vivos.length) { console.error('defeitos que passaram:', vivos); process.exit(1) }
void PALCO
console.log(`DESENHO-NUMA-TELA-2512: tela real certa · ${MUTANTES.length}/${MUTANTES.length} defeitos pegos`)
