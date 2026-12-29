// KINEO-IDIOMA-SO-O-SEU-2512 — quem usa inglês não baixa os outros idiomas. As tabelas de espanhol, hindi, séries e refinos (840 KB abertos, até 16 línguas) iam
// em toda página para todo visitante; agora só chegam quando a pessoa escolhe outra língua. Em 25/12 comparei velha e nova em 2.119 frases e 17 línguas: 36.023
// comparações, nenhuma diferença. Aqui fica a guarda: nenhum caminho direto leva as tabelas ao navegador, e o pedido só sai fora do inglês.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url), React = require('react'), { renderToStaticMarkup } = require('react-dom/server'), { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const R = process.cwd().replace(/\\/g, '/'), lf = (f) => fs.readFileSync(R + '/' + f, 'utf8').replace(/\r\n/g, '\n'), rel = (f) => path.relative(R, f).replace(/\\/g, '/')
const TELA = 'components/InterfaceLanguage.tsx', RESERVA = 'lib/ui/interfaceReserva.ts'
const TABELAS = new Set(['lib/ui/refinementCopy.json', 'lib/ui/seriesCopy.json', 'lib/ui/interfaceHindi.ts', 'lib/ui/interfaceLabels.ts', 'lib/ui/interface/mais/es.ts', 'lib/ui/canonicalCopySpanish.ts', 'lib/ui/interfaceReservaEs.ts', RESERVA])
/** As páginas de efeito são escritas em 16 línguas e leem a tabela delas. Ficam para outra entrega; nada mais entra nesta lista. */
const DEVEM = new Set(['lib/clips/clipEffectPages.ts'])

/** Por onde uma tabela de idioma chega ao navegador por import direto (o `import()` sob demanda não conta). */
function caminhos(troca = {}) {
  const anda = (d, o = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) { if (!/^(node_modules|\..*)$/.test(e.name)) anda(p, o) } else if (/\.tsx?$/.test(e.name) && !/\.d\.ts$/.test(e.name)) o.push(p) } return o }
  const existe = (p) => { for (const e of ['', '.ts', '.tsx', '/index.ts', '/index.tsx']) { const q = p + e; if (fs.existsSync(q) && fs.statSync(q).isFile()) return q.replace(/\\/g, '/') } return null }
  const memo = new Map(), le = (f) => {
    if (memo.has(f)) return memo.get(f)
    if (f.endsWith('.json')) { memo.set(f, { im: [] }); return memo.get(f) }
    const t = (troca[rel(f)] ?? fs.readFileSync(f, 'utf8')).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' '), im = []
    for (const m of t.matchAll(/(?:^|[\n;])\s*(?:import|export)\s+(type\s+)?([^'";]*?)\s*from\s*['"]([^'"]+)['"]/g)) {
      const n = m[2].trim(); if (m[1] || (/^\{/.test(n) && n.replace(/[{}\n]/g, '').split(',').map((x) => x.trim()).filter(Boolean).every((x) => /^type\s/.test(x)))) continue
      im.push(m[3])
    }
    const r = { cliente: /^\s*(['"])use client\1/.test(t), servidor: /^\s*(['"])use server\1/.test(t), im }; memo.set(f, r); return r
  }
  const raizes = [...anda(R + '/app'), ...anda(R + '/components')].filter((f) => le(f).cliente), pai = new Map(raizes.map((f) => [f, null])), fila = [...raizes], achou = []
  while (fila.length) {
    const f = fila.shift(), no = le(f); if (no.servidor) continue
    for (const s of no.im) {
      const r = s.startsWith('@/') ? existe(R + '/' + s.slice(2)) : s.startsWith('.') ? existe(path.resolve(path.dirname(f), s)) : null; if (!r) continue
      if (TABELAS.has(rel(r)) && !DEVEM.has(rel(f)) && !TABELAS.has(rel(f))) achou.push(rel(r) + ' ← ' + rel(f))
      if (!pai.has(r)) { pai.set(r, f); fila.push(r) }
    }
  }
  assert.ok(raizes.length > 300, 'a varredura não achou as telas'); return achou
}

/** Monta o provedor com a língua dada e conta quantas vezes ele pede as tabelas. */
async function pedidos(lingua, muda) {
  let pediu = 0, recebeu = null; const estados = [], efeitos = []
  const React2 = { ...React, useState: (v) => { const i = estados.push(v) - 1; return [i === 0 ? lingua : i === 2 ? { language: 'anterior', valor: T } : v, (n) => { if (i === 2) recebeu = n }] }, useEffect: (f) => efeitos.push(f), useCallback: (f) => f, useMemo: (f) => f() }
  const mocks = { react: React2, 'next/navigation': { usePathname: () => '/' }, '@/components/KineoBolt': { KineoBoltText: ({ children }) => children } }
  Object.defineProperty(mocks, '@/lib/ui/interfaceReservaIdioma', { enumerable: true, get() {
    pediu++
    return { __esModule: true, carregarReserva: (codigo, signal, receber) => receber({ marca: codigo }) }
  } })
  const C = loader(mocks, muda ? { [TELA]: muda } : {})(TELA.replace('.tsx', '')), antes = pediu
  globalThis.localStorage = { getItem: () => lingua, setItem() {} }; globalThis.document = { documentElement: {} }; globalThis.window = { addEventListener() {}, removeEventListener() {} }
  try {
    const provedor = C.InterfaceLanguageProvider({ children: null })
    assert.equal(provedor.props.value.reserva, null, 'tradução anterior vazou na troca para ' + lingua)
    for (const f of efeitos) f()
    await new Promise(r => setImmediate(r))
  } finally { delete globalThis.localStorage; delete globalThis.document; delete globalThis.window }
  return { aoCarregar: antes, depois: pediu - antes, recebeu }
}

/** Traduz com e sem as tabelas. */
function traduz(ctx, frase, muda) {
  const C = loader({ react: { ...React, useContext: () => ({ choose() {}, dict: null, reserva: null, ...ctx }) }, 'next/navigation': { usePathname: () => '/' }, '@/components/KineoBolt': { KineoBoltText: ({ children }) => children } }, muda ? { [TELA]: muda } : {})(TELA.replace('.tsx', ''))
  return [C.useUiCopy()(frase), renderToStaticMarkup(React.createElement(C.UiLabel, null, frase)).replace(/<[^>]+>/g, '').replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&')]
}

const { RESERVA: T } = loader({}, {})(RESERVA.replace('.ts', '')), primeira = (o) => Object.keys(o).find((k) => /^[A-Z][a-z]+( [a-z]+)*$/.test(k) && o[k] !== k)

/** Faz a viagem completa do carregador à rota real, sem sair do processo. */
async function porIdioma() {
  const real = loader(), rota = real('app/api/interface-reserva/[language]/route')
  const idiomas = Object.keys(T.refino).filter(c => c !== 'en')
  assert.deepEqual(rota.generateStaticParams().map(p => p.language).sort(), [...idiomas].sort())
  assert.equal(rota.dynamic, 'force-static')
  assert.equal(rota.dynamicParams, false)
  const get = language => rota.GET(null, { params: { language } })
  for (const code of ['en', 'he', 'zz', '__proto__', 'constructor']) assert.equal(get(code).status, 404)
  const antes = globalThis.fetch
  try {
    for (const language of [...idiomas, 'en', 'he']) {
      const chamou = [], pacotes = [], modulos = [], mocks = {}
      for (const nome of ['interfaceReserva', 'seriesCopy.json', 'refinementCopy.json', 'interfaceReservaEs', 'interfaceHindi']) {
        Object.defineProperty(mocks, '@/lib/ui/' + nome, { get() { modulos.push(nome); return real('lib/ui/' + nome) } })
      }
      const { carregarReserva } = loader(mocks)('lib/ui/interfaceReservaIdioma')
      assert.deepEqual(modulos, [], 'o carregador não embute tabelas')
      globalThis.fetch = async (url, opcoes) => {
        chamou.push([url, opcoes.credentials])
        const resposta = get(url.split('?')[0].split('/').pop())
        pacotes.push(await resposta.json())
        return Response.json(pacotes[0])
      }
      let valor
      await carregarReserva(language, new AbortController().signal, v => { valor = v })
      if (!idiomas.includes(language)) {
        assert.deepEqual([chamou, modulos, valor], [[], [], undefined], language)
        continue
      }
      assert.deepEqual(chamou, [[`/api/interface-reserva/${language}?v=${process.env.KINEO_MONTADA_EM_MS || 'dev'}`, 'omit']])
      assert.deepEqual(modulos, language === 'es' ? ['interfaceReservaEs'] : language === 'hi' ? ['interfaceHindi'] : [], language)
      const series = T.series[language] ?? {}, refino = T.refino[language]
      assert.deepEqual(pacotes, [{ language, series, refino }], language + ' pacote exclusivo')
      assert.deepEqual(valor.series, { [language]: series })
      assert.deepEqual(valor.refino, { [language]: refino })
      assert.deepEqual(valor.es, language === 'es' ? T.es : {})
      assert.deepEqual(valor.maisEs, language === 'es' ? T.maisEs : {})
      assert.deepEqual(valor.hi, language === 'hi' ? T.hi : {})
      for (const texto of ['Need 12 more credits', primeira(series), primeira(refino)].filter(Boolean)) {
        assert.deepEqual(traduz({ language, reserva: valor }, texto), traduz({ language, reserva: T }, texto), language + ': ' + texto)
      }
    }
    const { carregarReserva } = real('lib/ui/interfaceReservaIdioma')
    for (const resposta of [() => get('fr'), () => new Response(null, { status: 503 }), () => Promise.reject(Error('offline')), () => Response.json({ language: 'de', series: [], refino: { Bad: {} } })]) {
      globalThis.fetch = async () => resposta()
      const vistos = []
      await carregarReserva('de', new AbortController().signal, v => vistos.push(v))
      assert.deepEqual(vistos, [], 'falha ou idioma errado não altera a tela')
    }
    // A ligação ainda não respondeu. O espanhol continua disponível e, depois da
    // troca de língua, a resposta anterior não pode mais alterar a tela.
    let solta
    const vistos = [], controle = new AbortController()
    globalThis.fetch = () => new Promise(resolve => { solta = resolve })
    const pendente = carregarReserva('es', controle.signal, v => vistos.push(v))
    await new Promise(r => setImmediate(r))
    assert.deepEqual(vistos[0].es, T.es)
    assert.deepEqual(vistos[0].refino, {})
    controle.abort()
    solta(get('es'))
    await pendente
    assert.equal(vistos.length, 1, 'resposta depois de trocar a língua')
  } finally { globalThis.fetch = antes }
}
await porIdioma()

async function suite(muda = null) {
  // 1. nenhum caminho direto
  assert.deepEqual(caminhos(muda ? { [TELA]: muda } : {}), [])
  // 2. O inglês e o hebraico não têm complementos. Os demais recebem apenas o próprio idioma.
  for (const lingua of ['en', 'es', 'hi', 'de', 'he']) {
    const p = await pedidos(lingua, muda), precisa = lingua !== 'en' && lingua !== 'he'
    assert.equal(p.aoCarregar, 0, 'pediu ao abrir a página')
    assert.equal(p.depois, precisa ? 1 : 0, lingua + ': pedidos ' + p.depois)
    assert.equal(p.recebeu?.valor.marca, precisa ? lingua : undefined, lingua + ': não chegou ao contexto')
    assert.equal(p.recebeu?.language, precisa ? lingua : undefined, lingua + ': contexto sem idioma')
  }
  // 3. sem as tabelas a tela fica em inglês, nunca em branco; com elas, traduz por todas as portas
  const casos = [['es', primeira(T.es), T.es], ['es', primeira(T.maisEs), T.maisEs], ['hi', primeira(T.hi), T.hi], ['fr', primeira(T.series.fr), T.series.fr], ['de', primeira(T.refino.de), T.refino.de], ['ru', primeira(T.refino.ru), T.refino.ru]]
  for (const [language, frase, tabela] of casos) {
    assert.ok(frase, language); assert.deepEqual(traduz({ language }, frase, muda), [frase, frase], 'sem tabela: ' + language)
    const [a, b] = traduz({ language, reserva: T }, frase, muda); assert.notEqual(a, frase, `${language}: ${frase}`); assert.equal(a, b); if (language !== 'es') assert.equal(a, tabela[frase])
  }
  assert.equal(traduz({ language: 'es', reserva: T }, 'Need 12 more credits', muda)[0], 'Necesitas 12 créditos más'); assert.match(traduz({ language: 'hi', reserva: T }, 'Need 12 more credits', muda)[0], /12/)
  assert.deepEqual(traduz({ language: 'en', reserva: T }, casos[0][1], muda), [casos[0][1], casos[0][1]])
}
await suite()
const fonte = lf(TELA), MUTANTES = [
  ["import type { InterfaceReserva } from '@/lib/ui/interfaceReserva'", "import { RESERVA as _R, type InterfaceReserva } from '@/lib/ui/interfaceReserva'\nvoid _R\nimport type {} from 'react'"],
  ["import { loadInterfaceDictionary, type InterfaceDictionary }", "import refino from '@/lib/ui/refinementCopy.json'\nvoid refino\nimport { loadInterfaceDictionary, type InterfaceDictionary }"],
  ["if (language === 'en' || language === 'he') return", "if (language === 'he') return"],
  ["if (language === 'en' || language === 'he') return", "if (language !== 'es') return"],
  ['valor => setComplemento({ language, valor })', '() => {}'],
  ['complemento?.language === language ? complemento.valor : null', 'complemento?.valor'],
  ["reserva?.series[language]?.[normalized] ?? (language", '(language'],
  ["reserva?.frasesEs(normalized))\n", 'undefined)\n'],
  ["?? refinedCopy(reserva, language, normalized)\n", '\n'],
]
for (const [de, para] of MUTANTES) { assert.equal(fonte.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); await assert.rejects(suite(fonte.replace(de, () => para)), 'contraprova sobreviveu: ' + de.slice(0, 80)) }
console.log(`ok: cada um baixa só o seu idioma (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
