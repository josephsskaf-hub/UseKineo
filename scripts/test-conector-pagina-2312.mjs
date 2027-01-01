// A página Claude & ChatGPT (/claude-connector): o que ela promete, o que continua no HTML e o que não pode voltar.
// node scripts/test-conector-pagina-2312.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { loader } from '../docs/recreate-0911/test-recreate.cjs'

const ler = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')
const PAGINA = 'app/claude-connector/page.tsx', PEDIDOS = 'components/conector/pedidos.ts', CSS = ler('components/conector/conector.css')

function pagina({ assistente = 'claude', trocas = {} } = {}) {
  const carrega = loader({
    react: { ...React, useState: (v) => [v === 'claude' ? assistente : typeof v === 'function' ? v() : v, () => {}] },
    'next/link': { __esModule: true, default: (p) => React.createElement('a', p) },
    'next/navigation': { usePathname: () => '/claude-connector', useRouter: () => ({}), useSearchParams: () => new URLSearchParams() },
    '@/lib/analytics': { trackEvent: () => {} },
    '@/components/conector/Topo': { __esModule: true, default: () => null },
    '@/components/Footer': { __esModule: true, default: () => null },
  }, trocas)
  const { default: Pagina, metadata } = carrega('app/claude-connector/page')
  const html = renderToStaticMarkup(React.createElement(Pagina)).replaceAll('&amp;', '&').replaceAll('&#x27;', "'").replaceAll('&quot;', '"')
  return { html, metadata, pedidos: carrega('components/conector/pedidos'), catalogo: carrega('lib/mcp/studioMcp').engineCatalog(carrega('lib/engineLaunch').UNAVAILABLE_ENGINE_KEYS, undefined, carrega('lib/credits/vitrine2701').REGRA_DA_VITRINE) } // a página fala com quem chega: a regra do dia em que o teste roda
}
const texto = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const abertas = (html) => html.slice(0, html.indexOf('<details'))

const REGRAS = {
  'o que o ChatGPT cita e o diretório pede segue no HTML': ({ html, metadata }) => {
    assert.equal(metadata.alternates.canonical, 'https://www.usekineo.com/claude-connector')
    assert.equal(metadata.title, 'Kineo MCP — connect Kineo to Claude, Claude Code and Cursor | Kineo')
    for (const t of ['Kineo MCP for any AI', 'https://www.usekineo.com/api/mcp', 'https://www.usekineo.com/api/mcp/studio', 'Connect in three steps', 'The tools', 'kineo_facts', 'create_video_handoff', 'What happens after the link', 'Data handling', 'one-way hash of the calling IP address', 'support@usekineo.com', 'privacy policy']) assert.ok(html.includes(t), t)
    for (const id of ['connect', 'studio', 'presets', 'connect-mcp']) assert.equal(html.split(`id="${id}"`).length, 2, `âncora ${id} existe uma vez`)
  },
  'os dois botões levam ao lugar certo': ({ html, pedidos }) => {
    const u = new URL(pedidos.ADICIONA_NO_CLAUDE)
    assert.equal(u.origin + u.pathname, 'https://claude.ai/customize/connectors')
    assert.equal(u.searchParams.get('modal'), 'add-custom-connector')
    assert.equal(u.searchParams.get('connectorName'), 'Kineo Studio')
    assert.equal(u.searchParams.get('connectorUrl'), 'https://www.usekineo.com/api/mcp/studio')
    const alto = abertas(html)
    assert.ok(alto.includes(`href="${pedidos.ADICIONA_NO_CLAUDE}"`) && alto.includes(`href="${pedidos.ADICIONA.chatgpt}"`))
    assert.match(pedidos.ADICIONA.chatgpt, /^https:\/\/chatgpt\.com\/plugins\/plugin_/)
  },
  'a frase do cartão é o começo do que vai para o assistente': ({ html, pedidos }) => {
    assert.equal(pedidos.PAREDE.length, 6)
    for (const a of ['claude', 'chatgpt']) for (const p of pedidos.PAREDE) {
      const q = new URL(pedidos.abreConversa(pedidos.frase(p, a), a)).searchParams.get('q')
      assert.ok(q.startsWith(pedidos.frase(p, a)))
      if (a === 'claude') assert.match(q, /credits it costs before you start/)
      else assert.match(q, /^Make a \d+-second film about .*Use AI Video Generator by Kineo and show me the review before you start\./)
    }
    assert.ok(texto(html).replace(/ (?=\d+-second)|(?<=-second) /g, ' ').includes('film about how an ocean liner hides a whole city'))
  },
  'as durações pedidas existem no conector': ({ pedidos, catalogo }) => {
    const tem = new Set(catalogo.flatMap((c) => c.durations.map((d) => d.seconds)))
    for (const p of [...pedidos.PAREDE, ...pedidos.ROTINAS]) assert.ok(tem.has(p.segundos), String(p.segundos))
  },
  'o custo mostrado é o menor do catálogo, e a semana é a conta certa': ({ html, pedidos, catalogo }) => {
    const menor = (s) => Math.min(...catalogo.flatMap((c) => c.durations).filter((d) => d.seconds === s).map((d) => d.credits))
    for (const s of [15, 30, 60]) assert.match(html, new RegExp(`${s}-second film</dt><dd><small>from</small> <b>${menor(s)}</b>`))
    for (const r of pedidos.ROTINAS) assert.ok(html.replace(/<!-- -->/g, '').includes(`From ${r.vezes * menor(r.segundos)} credits a week`), r.id)
  },
  'distingue reprodução no ChatGPT e link no Claude sem publicação': ({ html }) => {
    const t = texto(html)
    assert.ok(t.includes('Play the film in supported ChatGPT conversations. Claude gives you a link.') && t.includes('Posting stays with you.') && t.includes('Claude waits for your yes before each film'))
    assert.doesNotMatch(t, /plays? (right )?(in|inside) (the|your) chat(?!\.)|posts? (it )?(automatically|for you)|auto-?post|publishes? (it )?for you/i)
  },
  'nenhum motor fora de oferta, nenhum português, nada do Tico': ({ html }) => {
    assert.doesNotMatch(html, /seedance|minimax/i)
    assert.doesNotMatch(texto(html), /\bH3\b/)
    assert.doesNotMatch(texto(html), /[ãõç]|\b(você|vídeo|crédito|conecte|filme|grátis)\b/i)
    assert.doesNotMatch(html, /home-zero\/[^"]*tico/i)
  },
  'mídia só de home-zero, e os arquivos existem': ({ html, pedidos }) => {
    const usados = [...html.matchAll(/(?:src|srcSet|srcset)="(\/[^" ]+\.(?:webp|jpg|png|mp4))/g)].map((m) => m[1])
    assert.ok(usados.length >= 8)
    for (const f of [...usados, ...pedidos.ABERTURA.flatMap((c) => [`/home-zero/${c.filme}-d.mp4`, `/home-zero/${c.filme}-p.mp4`])]) {
      assert.match(f, /^\/home-zero\//)
      assert.ok(fs.existsSync(new URL('../public' + f, import.meta.url)), f)
    }
  },
}
const FOLHA = {
  'sempre escura, sem rolagem lateral, com movimento reduzido e o aviso de cookies fora dos botões': (css) => {
    assert.match(css, /html:has\(\.cnx\)[^{]*\{ background:#050607!important/)
    assert.match(css, /overflow-x:clip/)
    assert.match(css, /prefers-reduced-motion:reduce\) \{ \.cnx \*/)
    assert.match(css, /body:has\(\.cnx\) \.kineo-consent/)
    assert.doesNotMatch(css, /serif(?<!sans-serif)|font(?:-size)?:(?:[1-9]|1[0-2])px/)
  },
}

const passa = (regra, dado) => { try { regra(dado); return null } catch (e) { return e } }
let falhas = 0
const diz = (ok, nome, erro) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${nome}`); if (!ok) { falhas++; if (erro) console.log('      ' + String(erro.message).slice(0, 300)) } }

for (const assistente of ['claude', 'chatgpt']) {
  const p = pagina({ assistente })
  for (const [nome, regra] of Object.entries(REGRAS)) { if (assistente === 'chatgpt' && nome.startsWith('a frase')) continue; const e = passa(regra, p); diz(!e, `${assistente}: ${nome}`, e) }
}
for (const [nome, regra] of Object.entries(FOLHA)) { const e = passa(regra, CSS); diz(!e, nome, e) }

// Contraprova: cada regra tem de ficar vermelha quando o defeito dela entra.
const troca = (arquivo, de, para) => { const s = ler(arquivo); assert.equal(s.split(de).length, 2, `trecho da contraprova: ${de}`); return { [arquivo]: s.replace(de, () => para) } }
const DEFEITOS = [
  ['o que o ChatGPT cita e o diretório pede segue no HTML', troca(PAGINA, '<h2 style={h2}>Data handling</h2>', '')],
  ['os dois botões levam ao lugar certo', troca(PEDIDOS, 'encodeURIComponent(CLAUDE_STUDIO_MCP_SERVER_URL)', "encodeURIComponent('https://www.usekineo.com/api/mcp')")],
  ['a frase do cartão é o começo do que vai para o assistente', troca(PEDIDOS, ', and tell me the credits it costs before you start', '')],
  ['as durações pedidas existem no conector', troca(PEDIDOS, "id: 'navio', segundos: 60", "id: 'navio', segundos: 45")],
  ['o custo mostrado é o menor do catálogo, e a semana é a conta certa', troca(PAGINA, 'creditos: custo(s)', 'creditos: 12')],
  ['distingue reprodução no ChatGPT e link no Claude sem publicação', troca(PAGINA, 'Play the film in supported ChatGPT conversations. Claude gives you a link.', 'It does not play inside the chat.')],
  ['nenhum motor fora de oferta, nenhum português, nada do Tico', troca(PAGINA, 'semMotorAposentado(t.description)', 't.description')],
  ['mídia só de home-zero, e os arquivos existem', troca(PEDIDOS, "filme: 'estacao'", "filme: 'estacao-que-nao-existe'")],
]
for (const [nome, trocas] of DEFEITOS) { const e = passa(REGRAS[nome], pagina({ trocas })); diz(e?.code === 'ERR_ASSERTION', `contraprova: ${nome}`, e) }
diz(Boolean(passa(Object.values(FOLHA)[0], CSS.replace('overflow-x:clip', ''))), 'contraprova: folha')

console.log(falhas ? `${falhas} FAIL` : 'tudo certo')
process.exit(falhas ? 1 : 0)
