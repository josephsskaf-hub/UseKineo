// Compra de créditos: volta para a tela de origem e conta da casa sem recarregar a página.
import { readFileSync } from 'node:fs'
import ts from 'typescript'
const r = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8')
let ruins = 0
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALHA ') + m); if (!c) ruins++ }
const src = r('lib/billing/recargaAssinante.ts')
const ini = src.indexOf('export const RECARGA_ASSINANTE_BACK_PREFIXES')
const corpo = src.slice(ini, src.indexOf('\n}', src.indexOf('export function recargaAssinanteBack')) + 2)
const js = ts.transpileModule(corpo + '\nfunction withIdea(p: string) { return p }\nexport const volta = recargaAssinanteBack', { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
const { volta } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'))
for (const p of ['/library', '/account', '/recreate', '/studio', '/create/film', '/create/cartoon']) ok(volta(p) === p, `${p} volta para ${p}`)
for (const p of ['//evil.test', 'https://evil.test/library', '/libraryx', '/admin', '/api/x', '/library\\x']) ok(volta(p) === '/studio', `${p} não passa`)
const m = r('components/CreditsTopupModal.tsx')
ok(m.indexOf('if (recarga?.qa) { setQaAviso(true); return }') > 0 && m.indexOf('if (recarga?.qa) { setQaAviso(true); return }') < m.indexOf('window.location.href = `${recarga.go}'), 'conta da casa: aviso antes de qualquer navegação')
ok(m.includes('recarga?.qa && qaAviso'), 'o aviso só aparece depois do toque')
ok(m.includes('sliderPriceUsdMinor(n)'), 'preço dos atalhos vem da fonte única')
ok(!r('components/create/CreateMolduraTopo.tsx').includes("'inline'"), 'o botão do topo é o mesmo nas telas da moldura')
console.log(ruins ? `${ruins} falha(s)` : 'tudo certo'); process.exit(ruins ? 1 : 0)
