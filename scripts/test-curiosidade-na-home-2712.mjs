// CURIOSIDADE-NA-HOME-2712 — duas das quatro ideias de filme da abertura da home viram perguntas, com filmes que já são nossos. Telas de verdade, sem navegador e sem rede.
//   1. desligada, a home é a de sempre; ligada, mudam só a imagem, a cor e a frase: mesmas peças, mesmo lugar, uma imagem com prioridade e nenhum vídeo antes da página;
//   2. a tela só pergunta, na língua da pessoa, e as páginas de busca seguem com as cenas e as séries delas;
//   3. quem aperta o botão sem escrever leva a pergunta que está na tela, e o criar abre com o filme dela.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { arquivoDaHome, frasesDaHome } from './test-support/frases-da-home.mjs'
import { createRequire } from 'node:module'
import { abrir } from './test-support/tela-viva-2312.mjs'
const require = createRequire(import.meta.url), React = require('react'), { loader } = require('../docs/recreate-0911/test-recreate.cjs'), { renderToStaticMarkup } = require('react-dom/server')

const CENAS = 'lib/home/homeZeroCenas.ts', PALCO = 'components/homeZero/Palco.tsx', ABERTURA = 'components/homeZero/Abertura.tsx', DO_CRIAR = 'components/fluxoA/cenas.ts', FILME = 'components/fluxoA/FilmeNoFluxo.tsx', CURSOR = 'components/homeZero/homeZero.css', TEXTO = arquivoDaHome('de')
const le = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), CHAVE = /= '(off|meio|abre)' as Curiosidade2712/, LINGUAS = ['es', 'de', 'fr', 'it', 'ru', 'he', 'nl', 'pl']
const A = 'How does a whale jump out of the water?', B = 'Does it rain on Saturn’s biggest moon?', DE_SEMPRE = ['rancho', 'capitao', 'carro', 'cao', 'raposinha', 'robo', 'menina', 'fynn'], DESENHOS = DE_SEMPRE.slice(4)
const ORDEM = { off: DE_SEMPRE, abre: ['baleia', 'rancho', 'astronauta', 'capitao', ...DESENHOS], meio: ['rancho', 'baleia', 'capitao', 'astronauta', ...DESENHOS] }
/** O código com a chave em `modo`, e com uma linha quebrada de propósito, se for uma contraprova. */
const fontes = (modo, troca) => { const f = { [CENAS]: le(CENAS) }; if (troca) { const t = f[troca[1]] ?? le(troca[1]); assert.equal(t.split(troca[2]).length, 2, `contraprova "${troca[0]}" sem âncora única`); f[troca[1]] = t.replace(troca[2], () => troca[3]) } assert.match(f[CENAS], CHAVE); f[CENAS] = f[CENAS].replace(CHAVE, `= '${modo}' as Curiosidade2712`); return f }
const desenha = (modo, troca, peca = 'components/home/HomeTwoFormatShowcase', props = { signedIn: false }) => { const m = loader({ '@/components/LiveStatsBadge': { __esModule: true, default: () => null }, 'next/link': { __esModule: true, default: ({ prefetch, ...p }) => React.createElement('a', p) }, '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children, useUiCopy: () => (en) => en, useInterfaceLanguage: () => 'en' }, '@/lib/siteNovoContext': { useSiteNovoActive: () => true }, '@/lib/analytics': { trackEvent() {}, trackClosedEvent() {} } }, fontes(modo, troca)); return renderToStaticMarkup(React.createElement(m(peca).default, props)) }
const abertura = (html) => html.slice(html.indexOf('<section class="hz-abre"'), html.indexOf('</section>', html.indexOf('<section class="hz-abre"'))), solto = (t) => t.replace(/&#x27;/g, "'").replace(/&amp;/g, '&')

const cenas = {
  lista: (troca) => {
    for (const modo of Object.keys(ORDEM)) {
      const m = loader({}, fontes(modo, troca))('lib/home/homeZeroCenas'), lista = m.cenasDaHome(), nomes = lista.map((c) => c.nome); assert.deepEqual([...nomes], ORDEM[modo], modo); assert.deepEqual([...m.CENAS_ZERO.map((c) => c.nome)], DE_SEMPRE, 'as páginas de busca'); if (modo === 'off') assert.equal(lista, m.CENAS_ZERO)
      for (const c of lista) { for (const f of [m.capaZero(c.nome), m.capaZero(c.nome, true), m.miniZero(c.nome), m.videoZero(c.nome), m.videoZero(c.nome, true)]) assert.ok(fs.statSync('public' + f, { throwIfNoEntry: false })?.size > 0, f); assert.equal(c.pronto, true) }
      assert.deepEqual([...lista.filter((c) => c.frase.includes('?')).map((c) => c.frase)], modo === 'off' ? [] : [A, B], modo + ': as perguntas'); for (const c of m.PERGUNTAS_ZERO) { assert.match(c.frase, /^[^.!?]+\?$/, 'só pergunta'); assert.ok(c.frase.length <= 56, 'cabe na letra grande, como as de hoje') }
      // o mesmo filme, noutro lugar do site, segue com a frase de sempre
      assert.deepEqual([m.cenaZero('baleia').frase, m.cenaZero('astronauta').frase], ['A whale rises beside a sailor who stopped believing.', 'The last astronaut walks toward a planet that should not be there.']); for (const c of m.PERGUNTAS_ZERO) { const { frase: _a, ...igual } = c, { frase: _b, ...antes } = m.cenaZero(c.nome); assert.deepEqual(igual, antes) }
    }
  },
  tela: (troca) => {
    // tira da tela o que é da cena; o que sobra tem de ser a mesma página
    const casca = (html, m) => { let h = solto(html); for (const c of [...m.cenasDaHome('off'), ...m.PERGUNTAS_ZERO]) h = h.split(c.frase).join('FRASE').replace(new RegExp(`/home-zero/${c.nome}-`, 'g'), '/home-zero/CENA-').replace(new RegExp(`(data-id|data-showcase-play)="${c.nome}"`, 'g'), '$1="CENA"').split(`--foco:${c.foco};--foco-p:${c.focoCelular}`).join('FOCO'); return h }
    const m = loader({}, fontes('off'))('lib/home/homeZeroCenas'), hoje = desenha('off', troca), base = casca(hoje, m); assert.ok(solto(abertura(hoje)).includes('After eleven years, a truck turns up her road.') && !solto(hoje).includes(A))
    for (const modo of ['abre', 'meio']) {
      const html = desenha(modo, troca), a = abertura(html), [primeira] = ORDEM[modo]; assert.equal(casca(html, m), base, modo + ': fora a cena, nada muda na página')
      assert.deepEqual([(a.match(/<img[^>]*fetchPriority="high"[^>]*>/gi) ?? []).map((x) => /src="([^"]+)"/.exec(x)[1]), (a.match(/<link[^>]*rel="preload"[^>]*>/gi) ?? []).map((x) => /href="([^"]+)"/.exec(x)[1])], [[`/home-zero/${primeira}-d.webp`], [`/home-zero/${primeira}-p.webp`, `/home-zero/${primeira}-d.webp`]], modo + ': uma imagem com prioridade, a que abre'); assert.doesNotMatch(html, /<video/i)
      assert.deepEqual((a.match(/\/home-zero\/(\w+)-t\.webp/g) ?? []).map((x) => x.split('/')[2].replace('-t.webp', '')), ORDEM[modo].slice(0, 4), modo + ': as miniaturas na ordem'); assert.ok(solto(a).includes(`aria-label="${A}"`) && solto(a).includes(`aria-label="${B}"`))
    }
    // o cursor depois da frase soma largura zero: numa frase que enche a linha, ele não abre outra só para ele
    { const css = troca?.[1] === CURSOR ? le(CURSOR).replace(troca[2], () => troca[3]) : le(CURSOR), [, regra] = /\.hz-exemplo:not\(\.apagada\)::after \{([^}]*)\}/.exec(css), [, larga] = /width:(\d+)px/.exec(regra), [, antes, px, em] = /margin-inline:(\.\d+)em calc\(-(\d+)px - (\.\d+)em\)/.exec(regra) ?? []; assert.deepEqual([px, em], [larga, antes], 'o cursor não ocupa largura') }
    // uma página de busca, igual com a chave ligada
    const props = { topo: React.createElement('h1', { id: 't' }, 'x'), tituloId: 't', abre: 'cao', caixa: () => ({ texto: '', muda() {}, aoEnviar() {}, campoId: 'c', rotulo: 'r' }) }; assert.equal(desenha('abre', troca, 'components/seo/AberturaDaPagina', props), desenha('off', troca, 'components/seo/AberturaDaPagina', props)); assert.deepEqual((desenha('abre', troca, 'components/seo/AberturaDaPagina', props).match(/\/home-zero\/(\w+)-t\.webp/g) ?? []).map((x) => x.split('/')[2].replace('-t.webp', '')), ['cao', 'rancho', 'capitao', 'carro'], 'a página de busca abre com a cena dela')
    const series = loader({}, fontes('abre', troca))('lib/seo/serieDaAbertura').SERIES_DA_ABERTURA; for (const [nome, s] of Object.entries(series)) for (const e of s) assert.ok(e.cena?.nome, nome)
  },
  linguas: (troca) => {
    const f = fontes('abre', troca), zero = frasesDaHome(loader({}, f)), criar = JSON.parse(le('lib/ui/fluxoACopy.json')), menu = (l) => { const o = {}; new Function('exports', le(l === 'he' ? 'lib/ui/interface/he.ts' : `lib/ui/interface/mais/${l}.ts`).replace(/^import .*$/gm, '').replace(/^export const (\w+)[^=]*=/gm, 'exports.$1 ='))(o); return Object.values(o)[0] }
    for (const frase of [A, B]) for (const [i, l] of LINGUAS.entries()) { const naHome = i < 4 ? zero[frase]?.[i] : menu(l)[frase]; assert.ok(naHome && naHome !== frase, l + ': ' + frase); assert.match(naHome, /^[¿]?[^.!?¿]+\s?\?$/, l + ': só pergunta'); assert.ok(naHome.length <= 56, l + ': cabe na letra grande'); assert.equal(criar[l][frase], naHome, l + ': a home e o criar dizem o mesmo') }
  },
  caminho: async (troca) => {
    // a home, ligada, com a pergunta na tela: o botão sem texto leva a pergunta
    for (const [modo, frase] of [['abre', A], ['meio', 'After eleven years, a truck turns up her road.']]) {
      const t = abrir({ fontes: fontes(modo, troca), caminho: '/', conta: () => null }), idas = []; globalThis.window.location.assign = (u) => idas.push(u); Object.assign(globalThis.document, { readyState: 'complete' }); globalThis.Image = class {}; t.m('lib/siteNovoContext').useSiteNovoActive = () => true
      await t.montar(React.createElement(t.m('components/homeZero/Abertura').default, { signedIn: false, openingOwner: null, play() {} })); t.um((_, tipo) => tipo === 'form', 'a caixa').props.onSubmit({ preventDefault() {} }); await t.assentar(); assert.equal(idas.length, 1, modo); assert.ok(idas[0].startsWith('/create/film?'), idas[0]); assert.ok([...t.log.sessao.values()].some((v) => v.includes(frase)), modo + ': vai a frase que está na tela')
    }
    // o criar, com a pergunta na caixa: abre com o filme dela, e tocar na carta da frente não troca o texto
    for (const [l, frase, filme] of [['en', A, 'baleia'], ['de', 'Regnet es auf dem größten Mond des Saturn?', 'astronauta']]) {
      const t = abrir({ fontes: fontes('abre', troca) }); globalThis.window.requestIdleCallback = (f) => (f(), 1); globalThis.window.cancelIdleCallback = () => {}; const entry = t.m('lib/create/publicEditor').filmEntry({ ideia: frase }, false, true), carta = () => t.achar((p) => String(p.className ?? '').split(' ').includes('fa-carta'))[0], dentro = (no, tipo, fora = []) => { if (Array.isArray(no)) no.forEach((n) => dentro(n, tipo, fora)); else if (no && typeof no === 'object') { if (no.type === tipo) fora.push(no); dentro(no.props?.children ?? null, tipo, fora) } return fora }
      await t.montar(React.createElement(t.m('components/create/StudioNaMoldura').default, { showFilmStyle: true, caixaNova: true, fluxoA: true, entry, motor: t.m('lib/growth/studioSimples').motorDaCaixa(undefined), campanha: 'create_film', ideiaInicial: entry.text })); await t.assentar()
      assert.equal(t.um((p) => p.id === 'cx-ideia', 'a caixa').props.value, frase, l); assert.ok(dentro(carta(), 'img')[0]?.props.src.startsWith(`/home-zero/${filme}-`), l + ': a carta da frente é o filme da pergunta')
      const toca = [carta(), ...dentro(carta(), 'button')].find((n) => n?.props.onClick); if (toca) { toca.props.onClick({ preventDefault() {}, currentTarget: {}, target: {} }); await t.assentar(); assert.ok([frase, A, B].includes(t.um((p) => p.id === 'cx-ideia', 'a caixa').props.value), l + ': continua a pergunta') }
    }
  },
}
const contraprovas = [
  ['desligada, a baleia já abre', CENAS, "if (modo === 'off') return CENAS_ZERO", "if ((modo as string) === 'x') return CENAS_ZERO", 'lista'],
  ['uma pergunta vira afirmação', CENAS, "'How does a whale jump out of the water?'", "'A whale jumps out of the water with its tail.'", 'lista'],
  ['a baleia perde a frase de sempre no resto do site', CENAS, '[...CENAS_ZERO, ...FORA_DA_ABERTURA].find(c => c.nome === nome)\n\n', "[...CENAS_ZERO, ...FORA_DA_ABERTURA].map(c => (c.nome === 'baleia' ? { ...c, frase: 'x' } : c)).find(c => c.nome === nome)\n\n", 'lista'],
  ['a home não usa a lista dela', ABERTURA, ', lista: CENAS })', ' })', 'tela'],
  ['as páginas de busca mudam junto', PALCO, 'lista = CENAS_ZERO }: {', "lista = [...CENAS_ZERO].reverse() }: {", 'tela'],
  ['o cursor cai sozinho na linha de baixo', CURSOR, 'margin-inline:.12em calc(-3px - .12em);', 'margin-inline-start:.12em;', 'tela'],
  ['falta a pergunta em alemão', TEXTO, "'Wie springt ein Wal aus dem Wasser?'", "'How does a whale jump out of the water?'", 'linguas'],
  ['o criar abre com outro filme', FILME, '...(desenho ? [] : PERGUNTAS)', '', 'caminho'],
  ['o criar não conhece a pergunta', DO_CRIAR, "CURIOSIDADE_NA_HOME_2712 === 'off' ? [] : PERGUNTAS_ZERO", '[]', 'caminho'],
  ['tocar na carta troca a pergunta pela história', DO_CRIAR, 'PERGUNTAS.find(c => c.nome === nome) ?? cenaZero(nome)', 'cenaZero(nome)', 'caminho'],
]
const calada = console.error; console.error = (...a) => { if (!/fetchPriority|Warning:/.test(String(a[0]))) calada(...a) }
for (const [nome, faz] of Object.entries(cenas)) { try { await faz() } catch (e) { e.message = `${nome}: ${e.message}`; throw e } }
console.error = () => {}; let vivas = 0; for (const c of contraprovas) { try { await cenas[c[4]](c); vivas++; console.log('CONTRAPROVA VIVA: ' + c[0]) } catch (e) { if (/sem âncora única/.test(e.message)) throw e; if (process.env.VER_CONTRAPROVAS) console.log(`· ${c[0]} → ${e.message.replace(/\s+/g, ' ').slice(0, 180)}`) } }
assert.equal(vivas, 0, `${vivas} contraprova(s) sem acusar`); console.log(`perguntas de curiosidade na home: ${Object.keys(cenas).length} cenas certas, ${contraprovas.length} contraprovas acusadas; a chave está em '${CHAVE.exec(le(CENAS))[1]}'`); process.exit(0)
