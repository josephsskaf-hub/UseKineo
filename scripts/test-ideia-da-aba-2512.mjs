// IDEIA-DA-ABA-2512 — recarregar, abrir os planos ou trocar de tela não some com a ideia. Monta as telas REAIS (home, Films e Cartoons) uma depois da outra na mesma aba,
// sem navegador e sem rede, e quebra cada regra de propósito. LETRA-NO-CELULAR-2512 — o texto da caixa da home tem o tamanho da frase de exemplo.
// Uso: node scripts/test-ideia-da-aba-2512.mjs
import React from 'react'
import { readFileSync } from 'node:fs'
import { abrir } from './test-support/tela-viva-2312.mjs'

const ler = f => readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const ABA = 'lib/create/ideiaDaAba2512.ts', FILMS = 'components/studio/StudioSimples.tsx', DESENHO = 'components/kidsCartoon/KidsCartoonTemplate.tsx', HOME = 'components/home/HomeIdeaBox.tsx', GERADOR = 'app/(dashboard)/generate/GenerateClient.tsx', CSS = 'components/homeZero/homeZero.css'
const IDEIA = 'A keeper lights the lamp and a ship answers from a sea with nobody on board.', OUTRA = 'Two owls open a bakery on the moon.'
const caixa = p => p.id === 'cx-ideia', chip = id => p => p['data-cx-chip'] === id
const PRONTAS_LONGE = { 'components/kidsCartoon/CartoonPlanDialog.tsx': "export default function P() { return null }" }

async function rodar(fontes = {}, so = null) {
  const erros = [], checa = (nome, certo) => { if (!certo) erros.push(nome) }, caso = n => !so || so === n
  const preparar = t => {
    globalThis.window.requestIdleCallback = f => { f(); return 1 }; globalThis.window.cancelIdleCallback = () => {}; globalThis.window.location.assign = u => t.log.pushes.push(u)
    Object.assign(globalThis.document, { body: { style: {}, dataset: {} }, documentElement: { dataset: {}, style: { setProperty() {}, removeProperty() {} }, classList: { add() {}, remove() {}, contains: () => false } }, visibilityState: 'visible', hidden: false })
  }
  const films = async (sessao, { conta = 'conta-de-teste', q = {} } = {}) => {
    const t = abrir({ fontes, sessao, conta: () => conta }); preparar(t)
    const entry = t.m('lib/create/publicEditor').filmEntry(q, conta === null, true)
    await t.montar(React.createElement(t.m('components/create/StudioNaMoldura').default, { showFilmStyle: true, caixaNova: true, fluxoA: true, entry, motor: 'seedance', campanha: 'create_film', ideiaInicial: entry.text })); await t.assentar()
    return t
  }
  const desenho = async (sessao, { conta = 'conta-de-teste', props = {} } = {}) => {
    const t = abrir({ fontes: { ...PRONTAS_LONGE, ...fontes }, sessao, conta: () => conta, caminho: '/create/cartoon' }); preparar(t)
    globalThis.window.location.pathname = '/create/cartoon'; globalThis.window.location.href = 'https://x.test/create/cartoon'; globalThis.location = globalThis.window.location
    globalThis.fetch = async url => ({ ok: true, status: 200, json: async () => String(url).startsWith('/api/kids-venda/status') ? { cartoon_plan: true, free_film: false } : { credits: 200 } })
    await t.montar(React.createElement(t.m('components/create/KidsCartoonNaCaixa').default, { fluxoA: true, showRecreate: false, showClip: false, visitante: conta === null, accountId: conta, ...props })); await t.assentar()
    return t
  }
  const home = async (sessao, conta = null) => {
    const t = abrir({ fontes, sessao, conta: () => conta, caminho: '/' }); preparar(t)
    let campo
    await t.montar(React.createElement(t.m(HOME.replace('.tsx', '')).default, { signedIn: conta !== null, openingOwner: conta, exampleIdea: OUTRA, opening: c => { campo = c; return null } })); await t.assentar()
    return { t, idea: () => campo.idea, async escrever(v) { campo.changeIdea(v); await t.assentar() } }
  }
  const escrito = t => t.um(caixa, 'ideia').props.value

  if (caso('films')) {
    const aba = new Map(), a = await films(aba)
    await a.escrever(caixa, IDEIA, 'ideia'); await a.clicar(chip('duracao'), 'duração'); await a.clicar(p => p.children && a.texto({ props: { children: p.children } }).startsWith('45 s') && p.onClick, '45 s')
    const b = await films(aba)
    checa('recarregar devolve a ideia', escrito(b) === IDEIA)
    checa('e o tamanho que a pessoa escolheu', b.texto(b.um(chip('duracao'), 'duração')).startsWith('45 s'))
    checa('o texto não vai ao endereço', !b.log.pushes.some(u => String(u).includes('lamp')))
    checa('outra conta na mesma aba não vê a ideia', escrito(await films(aba, { conta: 'outra-conta' })) === '')
    checa('visitante também não', escrito(await films(aba, { conta: null })) === '')
    const c = await films(aba); await c.escrever(caixa, '', 'ideia')
    checa('apagou, fica apagada', escrito(await films(aba)) === '')
  }
  if (caso('visitante')) {
    const aba = new Map(), a = await films(aba, { conta: null })
    await a.escrever(caixa, IDEIA, 'ideia')
    checa('visitante que recarrega acha a ideia', escrito(await films(aba, { conta: null })) === IDEIA)
  }
  if (caso('link')) {
    const aba = new Map(), a = await films(aba, { q: { prompt: OUTRA } }), chegou = escrito(a)
    checa('a ideia do link abre como sempre', chegou === OUTRA)
    await a.escrever(caixa, IDEIA, 'ideia')
    checa('o mesmo link devolve o texto editado', escrito(await films(aba, { q: { prompt: OUTRA } })) === IDEIA)
    const nova = 'A painter finds a door behind the canvas.'
    checa('outro link traz a ideia nova', escrito(await films(aba, { q: { prompt: nova } })) === nova)
  }
  if (caso('telas')) {
    const aba = new Map(), h = await home(aba)
    checa('a home vazia mostra só o exemplo', h.idea() === '')
    await h.escrever(IDEIA)
    checa('quem recarrega a home acha a ideia', (await home(aba)).idea() === IDEIA)
    checa('da home para Films a ideia vai junto', escrito(await films(aba, { conta: null })) === IDEIA)
    const d = await desenho(aba, { conta: null })
    checa('de Films para Cartoons também', escrito(d) === IDEIA)
    await d.clicar(chip('personagem'), 'personagem'); await d.clicar(p => p['data-kids-character'] === 'otto', 'Otto'); await d.escrever(caixa, OUTRA, 'ideia')
    const e = await desenho(aba, { conta: null })
    checa('Cartoons devolve a ideia e quem estrela', escrito(e) === OUTRA && e.texto(e.um(chip('personagem'), 'personagem')) === 'Otto')
    checa('e a volta para Films e para a home leva a última', escrito(await films(aba, { conta: null })) === OUTRA && (await home(aba)).idea() === OUTRA)
    checa('o link que já escolhe o personagem abre com a história dele', escrito(await desenho(aba, { conta: null, props: { personagemInicial: 'miso' } })).startsWith('Miso ') && escrito(await desenho(aba, { conta: null, props: { personagemInicial: 'leo' } })) === '')
    const f = await desenho(aba, { conta: null }); await f.escrever(caixa, '', 'ideia'); await f.clicar(chip('personagem'), 'personagem'); await f.clicar(p => p['data-kids-character'] === 'fynn', 'Fynn')
    checa('a história pronta de um personagem não entra em Films', !escrito(await films(aba, { conta: null })).trim())
  }
  if (caso('prazo')) {
    const aba = new Map(), a = await films(aba); await a.escrever(caixa, IDEIA, 'ideia')
    const [chave, valor] = [...aba.entries()].find(([k]) => k.startsWith('kineo:ideia')) ?? []
    aba.set(chave, JSON.stringify({ ...JSON.parse(valor), em: Date.now() - 25 * 3600_000 }))
    checa('depois de um dia a caixa abre limpa', escrito(await films(aba)) === '')
    aba.set(chave, '{quebrado')
    checa('registro quebrado não derruba a tela', escrito(await films(aba)) === '')
    const b = await films(aba); await b.escrever(caixa, IDEIA, 'ideia'); b.m('lib/create/ideiaDaAba2512').esquecerIdeiaDaAba()
    checa('filme aceito limpa a caixa seguinte', escrito(await films(aba)) === '')
  }
  if (caso('fonte')) {
    const g = fontes[GERADOR] ?? ler(GERADOR), d = fontes[DESENHO] ?? ler(DESENHO), css = fontes[CSS] ?? ler(CSS)
    checa('o gerador esquece a ideia quando o pedido é aceito', /const ids = Array\.isArray\(data\.fal_request_ids\)[^\n]+\n\s+esquecerIdeiaDaAba\(\)/.test(g))
    checa('o desenho também', d.indexOf('esquecerIdeiaDaAba()\n') > d.indexOf("'generation_id_mismatch'") && d.indexOf('esquecerIdeiaDaAba()\n') < d.indexOf('const r: KidsRender'))
    checa('no celular o texto da pessoa tem o tamanho da frase de exemplo', css.includes('.hz .hz-campo :is(textarea,.hz-exemplo) { font-size:max(16px,1em);') && css.includes('.hz .hz-campo textarea { font:inherit; font-size:max(16px,1em)!important;'))
  }
  return erros
}

const certo = await rodar()
if (certo.length) { console.error('FALHOU', certo); process.exit(1) }
const troca = (f, de, para) => { const t = ler(f); if (!t.includes(de)) throw new Error('sem alvo: ' + f + ' ' + de.slice(0, 70)); return { [f]: t.replace(de, () => para) } }
const MUTANTES = [
  ['nada é guardado', 'films', troca(ABA, "sessionStorage.setItem(CHAVE, JSON.stringify", "void (JSON.stringify")],
  ['qualquer conta lê', 'films', troca(ABA, 'v.dono !== dono || ', '')],
  ['volta sem os ajustes', 'films', troca(FILMS, "daAba?.tela === 'film' && validEditorFilmDraft", "daAba?.tela === 'nunca' && validEditorFilmDraft")],
  ['apagar não apaga', 'films', troca(ABA, "if (!ideia.texto.trim()) { if (minha(dono)) sessionStorage.removeItem(CHAVE); return }", "if (!ideia.texto.trim()) return")],
  ['o link novo perde para o texto velho', 'link', troca(ABA, "if (base.trim() && (v.base ?? '').trim() !== base.trim()) return null\n", '\n')],
  ['o texto editado se perde no mesmo link', 'link', troca(FILMS, "texto, base: ideiaInicial, ajustes", "texto, ajustes")],
  ['a home não guarda', 'telas', troca(HOME, "if (openingOwner !== undefined) guardarIdeiaDaAba(", "if (false) guardarIdeiaDaAba(")],
  ['a home não devolve', 'telas', troca(HOME, "if (daAba) setIdea(", "if (false && daAba) setIdea(")],
  ['Cartoons não devolve', 'telas', troca(DESENHO, '      } else voltaDaAba()\n', '      }\n')],
  ['Cartoons perde quem estrela', 'telas', troca(DESENHO, "daAba.tela === 'cartoon' ? daAba.ajustes as object : {}", '{}')],
  ['o link do personagem abre com texto velho', 'telas', troca(DESENHO, 'const daAba = moldura && !personagemInicial &&', 'const daAba = moldura &&')],
  ['história pronta vaza para Films', 'telas', troca(DESENHO, '!teveIdeia.current || pronta) return', '!teveIdeia.current) return')],
  ['dura para sempre', 'prazo', troca(ABA, ' || Date.now() - v.em > PRAZO', '')],
  ['o filme aceito não limpa', 'fonte', troca(GERADOR, '        esquecerIdeiaDaAba() // o filme foi aceito', '        // o filme foi aceito')],
  ['a letra encolhe de novo', 'fonte', troca(CSS, 'font:inherit; font-size:max(16px,1em)!important;', 'font:inherit;')],
]
let pegos = 0
for (const [nome, caso, fontes] of MUTANTES) { const e = await rodar(fontes, caso).catch(x => ['quebrou: ' + x.message]); if (e.length) pegos++; else console.error('NÃO PEGO: ' + nome) }
console.log(`IDEIA-DA-ABA-2512: ${certo.length ? 'errado' : 'certo'} · ${pegos}/${MUTANTES.length} defeitos pegos`)
if (pegos !== MUTANTES.length) process.exit(1)
