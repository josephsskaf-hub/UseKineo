#!/usr/bin/env node
// O cartão "Continue from ChatGPT" não aparece na tela que escreve e faz o filme: o texto da pessoa já chegou.
// Executa o componente real, com os hooks do React em miniatura; sem rede.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const requireRepo = createRequire(new URL('../package.json', import.meta.url))
const ts = requireRepo('typescript')
const ler = rel => readFileSync(new URL('../' + rel, import.meta.url), 'utf8')
let provas = 0
const prova = (ok, nome) => { assert.ok(ok, nome); provas++; console.log('ok', nome) }

function carregar(rel, imports, fonte = ler(rel)) {
  const js = ts.transpileModule(fonte, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX }, fileName: rel }).outputText
  const m = { exports: {} }
  new Function('require', 'module', 'exports', js)(id => { if (id in imports) return imports[id]; throw new Error(`${rel}: import inesperado ${id}`) }, m, m.exports)
  return m.exports
}

function abrir({ telas, fonte, regra }) {
  const guardado = new Map(), eventos = [], estados = [], deps = []
  let i, pendentes, tela
  const loja = { getItem: k => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, String(v)) }
  globalThis.sessionStorage = loja
  globalThis.localStorage = { getItem: k => k === 'kineo_src' ? JSON.stringify({ utm_source: 'chatgpt.com' }) : null }
  const react = {
    useState: v => { const k = i++; if (!(k in estados)) estados[k] = typeof v === 'function' ? v() : v; return [estados[k], x => { estados[k] = x }] },
    useRef: v => { const k = i++; return estados[k] ??= { current: v } },
    useMemo: f => { i++; return f() },
    useEffect: (f, d) => { const k = i++; if (!deps[k] || d.some((x, j) => x !== deps[k][j])) { deps[k] = d; pendentes.push(f) } },
  }
  const jsx = (type, props) => ({ type, props })
  const arbitragem = regra ?? carregar('lib/growth/chatgptWelcomeArbitration.ts', { '@/lib/growth/trialBalanceBridge': { TRIAL_FIRST_DELIVERY_VERSION: 'primeira_entrega' } })
  const mod = carregar('components/ChatGptWelcomeBanner.tsx', {
    react, 'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'f' },
    'next/navigation': { usePathname: () => tela, useRouter: () => ({ push() {} }), useSearchParams: () => new URLSearchParams() },
    './ChatGptWelcomeBanner.module.css': {}, '@/lib/analytics': { trackEvent: nome => eventos.push(nome) },
    '@/lib/growth/chatgptQuickstart': { CHATGPT_QUICKSTART_INPUT_LIMIT: 5000, CHATGPT_QUICKSTART_VARIANT: 'v', buildChatGptQuickstartHref: () => '/studio' },
    '@/lib/growth/chatgptWelcomeArbitration': arbitragem,
    '@/lib/studioPromptLimit': {}, '@/lib/scriptInput': { ORIGINAL_IDEA_SESSION_KEY: 'i', originalIdeaFromArrival: () => null, usableOriginalIdea: v => v, isStandaloneHttpUrl: () => false },
  }, fonte)
  const passo = () => { i = 0; pendentes = []; const no = mod.default(); pendentes.forEach(f => f()); return no }
  // Cada tela: o primeiro desenho (antes dos efeitos) e o assentado.
  return { eventos, guardado, telas: telas.map(t => { tela = t; const primeiro = passo(); passo(); return { primeiro: Boolean(primeiro), assentado: Boolean(passo()) } }) }
}

const criar = abrir({ telas: ['/studio/create'] })
prova(!criar.telas[0].assentado, 'na tela que escreve o filme o cartão não aparece')
prova(criar.eventos.length === 0, 'sem cartão, nenhuma exibição é contada')

const previa = abrir({ telas: ['/studio/previa'] })
prova(!previa.telas[0].primeiro && !previa.telas[0].assentado && previa.eventos.length === 0, 'na prévia das cenas o cartão também não aparece')

const volta = abrir({ telas: ['/library', '/studio/create', '/library'] })
prova(volta.telas[0].assentado, 'na Library o cartão continua para quem veio do ChatGPT')
prova(!volta.telas[1].primeiro && !volta.telas[1].assentado, 'ao entrar na criação ele some já no primeiro desenho')
prova(volta.telas[2].assentado, 'a criação não dispensa o cartão: ele volta na Library')
prova(volta.eventos.filter(e => e === 'chatgpt_welcome_banner_shown').length === 1, 'a exibição é contada uma vez só')

// Contraprova: com a regra desligada, o defeito volta e este teste o enxerga.
const semRegra = carregar('lib/growth/chatgptWelcomeArbitration.ts', { '@/lib/growth/trialBalanceBridge': { TRIAL_FIRST_DELIVERY_VERSION: 'primeira_entrega' } }, ler('lib/growth/chatgptWelcomeArbitration.ts').replace("return pathname === '/studio/create'", 'return false'))
prova(abrir({ telas: ['/studio/create'], regra: semRegra }).telas[0].assentado, 'contraprova: sem a regra o cartão aparece sobre o filme')
const semPrevia = carregar('lib/growth/chatgptWelcomeArbitration.ts', { '@/lib/growth/trialBalanceBridge': { TRIAL_FIRST_DELIVERY_VERSION: 'primeira_entrega' } }, ler('lib/growth/chatgptWelcomeArbitration.ts').replace(" || pathname === '/studio/previa'", ''))
prova(abrir({ telas: ['/studio/previa'], regra: semPrevia }).telas[0].assentado, 'contraprova: sem a prévia na regra o cartão volta a ela')

// Quem quer trocar o texto tem a porta do próprio plano, que leva o texto junto.
const criacao = ler('app/(dashboard)/generate/GenerateClient.tsx')
prova(/rotaDeMudarIdeia\(searchParams, ideiaDoPlanoRef\.current \?\? prompt\)/.test(criacao), 'o plano mantém "Change my idea" com o texto da pessoa')
console.log(`\n${provas} provas verdes`)
