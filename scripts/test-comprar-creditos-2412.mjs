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
const cc = r('components/billing/CompraConfirmada.tsx')
const puro = cc.slice(cc.indexOf('export type CompraEstado'), cc.indexOf('const LEITURAS'))
const C = await import('data:text/javascript;base64,' + Buffer.from(ts.transpileModule(puro, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64'))
ok(C.semVoltaPaga('https://x.test/library?tab=clips&recarga=paid&session_id=cs_1') === '/library?tab=clips', 'volta paga: tira só os parâmetros da volta')
ok(C.semVoltaPaga('https://x.test/library?recarga=paid') === null && C.semVoltaPaga('https://x.test/library?recarga=qa&session_id=a') === null, 'sem sessão ou em conferência: nenhum aviso')
ok(C.compraTexto({ fase: 'pronto', entrou: 350, saldo: 1353 }) === '350 credits added. You now have 1,353.', 'o aviso diz o que entrou de verdade')
ok(r('components/billing/SubscriberUpgradeNudge.tsx').includes("querySelector?.('[data-create-nav-account]')) return") && r('components/create/CreateNavConta.tsx').includes('data-create-nav-account'), 'com o cabeçalho novo na tela, o aviso antigo fica quieto')
const css = r('components/create/studio-panel.css')
ok(/\.ct-buy-credits \{[^}]*color: var\(--rc-on-primary, var\(--on-accent, #0a0d0f\)\) !important/.test(css) && css.includes('.ct-buy-credits .kineo-bolt.kineo-bolt { color: currentColor !important; }'), 'letra e raio com o par de cor oficial, nos dois temas')
ok(cc.includes('= saldoAntes()') && m.indexOf("setItem('kineo:saldo-antes-da-compra'") > m.indexOf('if (recarga?.qa) { setQaAviso(true); return }'), 'crédito que entra antes da volta também é contado')
ok(!cc.includes('RECARGA_ASSINANTE_1111'), 'nenhuma quantidade fixa no aviso')
ok(r('components/create/CreateNavConta.tsx').includes('<CompraConfirmada />'), 'o cabeçalho de todas as telas novas confirma a compra')
const topo = r('components/fluxoA/Palco.tsx')
ok(/compra && passo === 'Idea' && compra\.ideia\.length <= 1200 && <BuyCreditsLink/.test(topo) && r('components/fluxoA/FilmeNoFluxo.tsx').includes('compra={{ ideia: c.texto }}') && r('components/fluxoA/CartoonNoFluxo.tsx').includes('compra={{ ideia: k.idea, antes: k.guardarRascunho }}'), 'criar filme e cartoon: comprar no topo, só na etapa da ideia, e a ideia volta junto')
const faixa = r('lib/kling4TrialNotice.ts').match(/KLING4_TRIAL_NOTICE_COPY = '([^']+)'/)?.[1] ?? ''
ok(faixa && !/kling|gemini|seedance|omni/i.test(faixa), 'a faixa do filme grátis não cita motor')
for (const l of ['he', 'mais/de', 'mais/es', 'mais/fr', 'mais/it', 'mais/nl', 'mais/pl', 'mais/ru']) ok(r(`lib/ui/interface/${l}.ts`).includes(`'${faixa}':`), `a faixa tem tradução em ${l}`)
console.log(ruins ? `${ruins} falha(s)` : 'tudo certo'); process.exit(ruins ? 1 : 0)
