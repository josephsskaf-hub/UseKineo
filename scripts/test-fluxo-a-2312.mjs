// O fluxo de criação em tela cheia (Idea, Cast, Script, Filming, Ready e Plans). Leve: lê os arquivos e executa as partes puras.
// Uso: node scripts/test-fluxo-a-2312.mjs   (as contraprovas estragam cada regra na memória e exigem que o teste acuse)
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
const ts = createRequire(import.meta.url)('typescript')

const PASTA = 'components/fluxoA/'
const nomes = [
  ...readdirSync(new URL('../' + PASTA, import.meta.url)).map(n => PASTA + n),
  'lib/ui/fluxoACopy.json', 'lib/create/release.ts', 'lib/create/access.ts', 'app/create/[tab]/page.tsx', 'app/(dashboard)/studio/create/page.tsx',
  'app/(dashboard)/generate/GenerateClient.tsx', 'app/pricing/PricingClient.tsx', 'components/ConsentManager.tsx',
  'components/create/StudioNaMoldura.tsx', 'components/create/KidsCartoonNaCaixa.tsx', 'components/create/CaixaNovaDoFilme.tsx', 'components/create/CaixaNovaDoCartoon.tsx',
  'lib/produtosVisiveis.ts', 'components/create/CreateTabs.tsx',
  'components/kidsCartoon/KidsCartoonTemplate.tsx', 'components/kidsCartoon/CartoonPlanDialog.tsx',
]
const arquivos = Object.fromEntries(nomes.map(n => [n, readFileSync(new URL('../' + n, import.meta.url), 'utf8').replace(/\r\n/g, '\n')]))

/** Roda um módulo puro com os vizinhos trocados por objetos simples. */
function executar(codigo, vizinhos) {
  const js = ts.transpileModule(codigo, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.React } }).outputText
  const modulo = { exports: {} }
  new Function('module', 'exports', 'require', js)(modulo, modulo.exports, id => vizinhos[Object.keys(vizinhos).find(k => id.endsWith(k))] ?? {})
  return modulo.exports
}

const REGRAS = {
  'uma chave só, aberta a todos'(a) {
    const usos = Object.entries(a).filter(([n, s]) => n !== 'lib/create/release.ts' && /FLUXO_A_RELEASE/.test(s.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''))).map(([n]) => n).sort()
    return /export const FLUXO_A_RELEASE: InternalRelease = 'public'/.test(a['lib/create/release.ts']) && usos.join() === 'app/pricing/PricingClient.tsx,lib/create/access.ts'
  },
  'a chave decide certo para visitante, casa e cliente'(a) {
    const casa = 'casa@exemplo.test'
    const { fluxoAVisivel } = executar(a['lib/create/access.ts'], { '/recreate/access': { releaseVisible: (e, r) => r === 'public' || (r === 'internal' && e === casa) }, './release': { FLUXO_A_RELEASE: 'public' } })
    return fluxoAVisivel(null) && fluxoAVisivel('x@exemplo.test') && !fluxoAVisivel(null, 'internal') && !fluxoAVisivel('x@exemplo.test', 'internal') && fluxoAVisivel(casa, 'internal') && !fluxoAVisivel(casa, 'off') && !fluxoAVisivel(null, 'off')
  },
  'desligada, voltam as caixas anteriores'(a) {
    return /const Casca = fluxoA \? FilmeNoFluxo : CaixaNovaDoFilme/.test(a['components/create/StudioNaMoldura.tsx']) && /const Casca = fluxoA \? CartoonNoFluxo : CaixaNovaDoCartoon/.test(a['components/create/KidsCartoonNaCaixa.tsx'])
      && /layout=\{fluxoA \? 'fluxo' : 'palco'\}/.test(a['app/(dashboard)/generate/GenerateClient.tsx']) && /const telaDoFluxo = !fluxoA \? undefined :/.test(a['app/(dashboard)/generate/GenerateClient.tsx'])
      && /fluxoA=\{fluxoAVisivel\(user\.email\)\}/.test(a['app/(dashboard)/studio/create/page.tsx'])
  },
  'visitante e conta recebem o mesmo fluxo em Film e Cartoon'(a) {
    const p = a['app/create/[tab]/page.tsx']
    return (p.match(/<StudioNaMoldura caixaNova(?! fluxoA=)/g) ?? []).length === 0 && (p.match(/<StudioNaMoldura caixaNova fluxoA=/g) ?? []).length === 2 && (p.match(/<KidsCartoonNaCaixa(?! fluxoA=)/g) ?? []).length === 0
  },
  'a casca não pede nada ao servidor nem guarda dinheiro'(a) {
    return Object.entries(a).filter(([n]) => n.startsWith(PASTA) && /\.tsx?$/.test(n)).every(([, s]) => !/\bfetch\(|\/api\/|debitVideoCredits|supabase|stripe/i.test(s))
  },
  'preço e crédito vêm de quem calcula, nunca escritos'(a) {
    return Object.entries(a).filter(([n]) => n.startsWith(PASTA) || n.endsWith('fluxoACopy.json')).every(([n, s]) => n.endsWith('.css') || !/(US\$|R\$|\$\d|€|£|\b\d+ credits)/.test(s.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')))
  },
  'os marcadores e eventos da caixa anterior continuam'(a) {
    const f = a[PASTA + 'FilmeNoFluxo.tsx'], c = a[PASTA + 'CartoonNoFluxo.tsx']
    return ['data-caixa-nova-tela', 'data-testid="caixa-nova-idea"', '<Vai data-testid="studio-simple-generate" onClick={gerar}', 'data-testid="studio-free-film-line"', 'data-cx-avancado', 'data-cx-ideia', 'data-cx-exemplo', 'CREATE_EVENTS.tabViewed', 'CREATE_EVENTS.exampleClicked', 'ATIVACAO_EVENTO_ORIGEM', 'ATIVACAO_EVENTO_CHIP', 'ATIVACAO_EVENTO_AVANCADO', 'advanced.generate()', 'advanced.panel', 'GoogleNoTopo'].every(x => f.includes(x))
      && ['data-testid="caixa-nova-idea"', 'data-testid="cartoon-caixa-generate"', 'CREATE_EVENTS.tabViewed', 'CartoonCast', 'CartoonPaths', 'StoryGuests', 'PreviousCartoon', 'BuyCreditsLink', 'k.renderView'].every(x => c.includes(x))
  },
  'o aviso de cookies tem lugar próprio nas três telas'(a) {
    return ['/create/film', '/create/cartoon', '/studio/create'].every(r => a['components/ConsentManager.tsx'].includes(`pathname === '${r}'`)) && [PASTA + 'FilmeNoFluxo.tsx', PASTA + 'CartoonNoFluxo.tsx', PASTA + 'Espera.tsx', 'app/(dashboard)/generate/GenerateClient.tsx'].every(n => a[n].includes('<LugarDoAviso'))
  },
  'um saldo só na tela do filme'(a) { return /<Topo produto="film" passo=\{passo\} semConta \/>/.test(a[PASTA + 'FilmeReal.tsx']) },
  'textos novos num arquivo só, sem português'(a) {
    const d = JSON.parse(a['lib/ui/fluxoACopy.json']), linguas = Object.keys(d)
    const chaves = Object.keys(d.es ?? {}).sort().join('|')
    return !linguas.some(l => /^pt/i.test(l)) && ['es', 'de', 'fr', 'it'].every(l => d[l]) && chaves.length > 0
      && linguas.every(l => Object.keys(d[l]).sort().join('|') === chaves && Object.entries(d[l]).every(([en, v]) => v.trim() && (en.match(/\{\w+\}/g) ?? []).sort().join() === (v.match(/\{\w+\}/g) ?? []).sort().join()))
  },
  'frases com números traduzem sem perder o número'(a) {
    const { comNumeros } = executar(a[PASTA + 'useFluxoCopy.ts'], { InterfaceLanguage: {}, 'fluxoACopy.json': {} })
    const t = en => en === 'Filming scene {n} of {n}' ? 'Rodando la escena {n} de {n}' : en
    return comNumeros(t, 'Filming scene 2 of 14') === 'Rodando la escena 2 de 14' && comNumeros(t, 'Take 3') === 'Take 3'
  },
  'o desenho vira para o hebraico (nada preso à esquerda ou à direita)'(a) {
    return Object.entries(a).filter(([n]) => n.endsWith('.css')).every(([, s]) => !/(^|[\s;{])((margin|padding|border)-(left|right)|left|right)\s*:(?!\s*auto)|text-align:\s*(left|right)|float:/m.test(s.replace(/\/\*[\s\S]*?\*\//g, '')))
  },
  'os planos usam o botão e o destino de sempre'(a) {
    const g = a['app/(dashboard)/generate/GenerateClient.tsx'], p = a['app/pricing/PricingClient.tsx'], d = a['components/kidsCartoon/CartoonPlanDialog.tsx']
    return /onUpgrade\(tier\)\n\s+\}\}\n\s+data-fa-linha=/.test(g) && ['data-fa-selo', 'data-fa-texto', 'data-fa-acao'].every(x => g.includes(x)) && /data-fluxo-a=\{FLUXO_A_RELEASE === 'public' \? '' : undefined\}/.test(p) && /onBuy=\{handleBuy\}/.test(p) && d.includes('aria-labelledby="cartoon-plan-heading"') && d.includes('data-cartoon-checkout')
  },
  'a luz da cena escolhida segue até o filme pronto'(a) {
    const cenas = { cenasDe: () => [{ nome: 'baleia' }, { nome: 'tigre' }], luzDaCena: n => ({ baleia: '#f3b66a', tigre: '#ffb27a' })[n] ?? '#8fd4dc' }
    const { luzDosPontos, LUZ_DO_FILME } = executar(a[PASTA + 'luz.ts'], { './cenas': cenas, react: { useEffect() {}, useLayoutEffect() {}, useState() {} } })
    const quadro = (r, g, b) => Array.from({ length: 1024 }, () => [r, g, b, 255]).flat()
    const claro = c => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * r + .7152 * g + .0722 * b }
    return LUZ_DO_FILME === '#f3b66a' && luzDosPontos(quadro(90, 90, 92)) === null && [[20, 30, 120], [240, 40, 30], [30, 160, 60]].every(c => (claro(luzDosPontos(quadro(...c))) + .05) / (claro('#0a0d0f') + .05) >= 4.5)
      && /guardarCena\(cena\.nome\)/.test(a[PASTA + 'FilmeNoFluxo.tsx']) && /main\[data-fluxo-a-filme\]\{--luz:\$\{luz\}\}/.test(a[PASTA + 'FilmeReal.tsx']) && !/#8fd4dc/.test(a[PASTA + 'filmeReal.css'])
      && /quadro=\{telaDoFluxo === 'ready' \?/.test(a['app/(dashboard)/generate/GenerateClient.tsx'])
  },
  'a ideia tem uma caixa que se vê sobre qualquer filme'(a) {
    const c = a[PASTA + 'fluxoA.css'], p = a[PASTA + 'Palco.tsx']
    return Number(c.match(/\.fa \.fa-caixa \{[^}]*background:rgba\(9,12,14,(\.\d+)\)/)?.[1]) >= .7 && Number(c.match(/\.fa-caixa \.fa-texto::placeholder \{ opacity:(\.\d+)/)?.[1]) >= .55 && /\.fa-caixa:focus-within \{ box-shadow:inset 0 0 0 2px var\(--luz\)/.test(c)
      && p.includes("matchMedia?.('(pointer: fine)').matches && !campo.current?.value") && ['FilmeNoFluxo.tsx', 'CartoonNoFluxo.tsx'].every(n => a[PASTA + n].includes('<CaixaDaIdeia') && a[PASTA + n].includes("'fa-pergunta'"))
  },
  'o botão da ideia nunca fica apagado e diz o que falta'(a) {
    return ['FilmeNoFluxo.tsx', 'CartoonNoFluxo.tsx'].every(n => { const v = a[PASTA + n].match(/<Vai data-testid="fluxo-ideia-segue"[^\n]*/)?.[0] ?? ''; return v && !/disabled/.test(v) && /pedir\(/.test(v) && /if \(texto\.trim\(\)\)[^\n]*return \}\n\s+setFalta\(true\)/.test(a[PASTA + n]) })
      && /role="alert">\{t\('Write your idea first, or pick an example\.'\)\}/.test(a[PASTA + 'Palco.tsx'])
  },
  'o menu do topo é o mesmo em todas as telas: Films, Cartoons e, com conta, Library'(a) {
    const p = a[PASTA + 'Palco.tsx'], menu = p.slice(p.indexOf('export function Menu('), p.indexOf('export function Topo('))
    return ["'/create/film', 'Films'", "'/create/cartoon', 'Cartoons'", '{!visitante && <Link href="/library"'].every(x => menu.includes(x)) && !/create\/image/.test(menu) && p.includes('<Menu produto={produto} visitante={visitante} />')
      && /export const IMAGEM_VISIVEL = false/.test(a['lib/produtosVisiveis.ts']) && a['components/create/CreateTabs.tsx'].includes("(IMAGEM_VISIVEL || t.id !== 'image')")
      && !/fa-menu[^}]*display:none/.test(a[PASTA + 'fluxoA.css'] + a[PASTA + 'filmeReal.css'])
  },
  'o passo só aparece depois da ideia e não parece menu'(a) {
    const p = a[PASTA + 'Palco.tsx']
    return p.includes("{passo && passo !== 'Idea' && <Regua") && p.includes('volta && <button') && !/PASSOS_DO_FLUXO\.map[^\n]*<(button|a|Link)/.test(p)
  },
  'cada ideia pronta tem filme sem letra gravada, frase traduzida e história própria'(a) {
    const d = JSON.parse(a['lib/ui/fluxoACopy.json']), COM_LETRA = ['mary', 'neve', 'alfabeto', 'vulcao', 'lua', 'aviao']
    const { IDEIAS_DE_FILME, HISTORIAS_PRONTAS } = executar(a[PASTA + 'ideiasProntas.ts'], { cartoonWorld: { worldFor: id => ({ paths: [{ idea: 'historia ' + id }] }) } })
    const tem = id => ['mp4', 'webp'].every(x => existsSync(new URL(`../public/home-zero/parede/${id}.${x}`, import.meta.url)))
    return IDEIAS_DE_FILME.length === 10 && HISTORIAS_PRONTAS.length === 10 && [...IDEIAS_DE_FILME.map(i => i.id), ...HISTORIAS_PRONTAS.flatMap(h => h.filme ?? [])].every(id => tem(id) && !COM_LETRA.includes(id))
      && [...IDEIAS_DE_FILME, ...HISTORIAS_PRONTAS].every(i => Object.values(d).every(l => l[i.frase])) && HISTORIAS_PRONTAS.every(h => h.ideia === 'historia ' + h.id)
  },
  'sem figurinha na falha nem na janela sem saldo, só com o fluxo ligado'(a) {
    const g = a['app/(dashboard)/generate/GenerateClient.tsx'], re = g.match(/semEnfeite \? head\.title\.replace\((\/.+?\/u), ''\) : head\.title/)
    return re && "You're out of credits 🎉".replace(new Function('return ' + re[1])(), '') === "You're out of credits" && /semEnfeite=\{fluxoA\}/.test(g)
      && /fluxoA \? <><ControlIcon name="again" \/> Start over<\/> : <>🔄 Start over<\/>/.test(g) && /\{!fluxoA && <div[^>]*>\n\s+<p[^>]*>\n\s+Kineo v3\.0/.test(g) && /'🔄 Retry'\}/.test(g)
  },
}
const falhas = a => Object.entries(REGRAS).filter(([, r]) => { try { return !r(a) } catch { return true } }).map(([n]) => n)

const troca = (n, de, para) => a => { if (!(de instanceof RegExp ? de.test(a[n]) : a[n].includes(de))) throw new Error(`contraprova sem alvo: ${n} ${de}`); return { ...a, [n]: a[n].replace(de, para) } }
const CONTRAPROVAS = [
  ['uma chave só, aberta a todos', troca('lib/create/release.ts', "FLUXO_A_RELEASE: InternalRelease = 'public'", "FLUXO_A_RELEASE: InternalRelease = 'internal'")],
  ['a chave decide certo para visitante, casa e cliente', troca('lib/create/access.ts', "release === 'public' || (!!email && releaseVisible(email, release))", 'true')],
  ['desligada, voltam as caixas anteriores', troca('components/create/StudioNaMoldura.tsx', 'fluxoA ? FilmeNoFluxo : CaixaNovaDoFilme', 'FilmeNoFluxo')],
  ['visitante e conta recebem o mesmo fluxo em Film e Cartoon', troca('app/create/[tab]/page.tsx', '<StudioNaMoldura caixaNova fluxoA=', '<StudioNaMoldura caixaNova x=')],
  ['a casca não pede nada ao servidor nem guarda dinheiro', troca(PASTA + 'Palco.tsx', "'use client'", "'use client'\nfetch('/api/clips')")],
  ['preço e crédito vêm de quem calcula, nunca escritos', troca('lib/ui/fluxoACopy.json', 'Generar video', 'Generar video $9')],
  ['os marcadores e eventos da caixa anterior continuam', troca(PASTA + 'FilmeNoFluxo.tsx', '<Vai data-testid="studio-simple-generate"', '<Vai data-testid="gerar"')],
  ['o aviso de cookies tem lugar próprio nas três telas', troca('components/ConsentManager.tsx', "|| pathname === '/create/cartoon'", '')],
  ['um saldo só na tela do filme', troca(PASTA + 'FilmeReal.tsx', ' semConta', '')],
  ['textos novos num arquivo só, sem português', a => { const d = JSON.parse(a['lib/ui/fluxoACopy.json']); return { ...a, 'lib/ui/fluxoACopy.json': JSON.stringify({ ...d, pt: d.es }) } }],
  ['textos novos num arquivo só, sem português', a => { const d = JSON.parse(a['lib/ui/fluxoACopy.json']); delete d.fr.Ready; return { ...a, 'lib/ui/fluxoACopy.json': JSON.stringify(d) } }],
  ['frases com números traduzem sem perder o número', troca(PASTA + 'useFluxoCopy.ts', "numeros[i++] ?? ''", "''")],
  ['o desenho vira para o hebraico (nada preso à esquerda ou à direita)', troca(PASTA + 'planos.css', 'text-align:start', 'text-align:left')],
  ['os planos usam o botão e o destino de sempre', troca('app/pricing/PricingClient.tsx', 'onBuy={handleBuy}', 'onBuy={() => {}}')],
  ['a luz da cena escolhida segue até o filme pronto', troca(PASTA + 'FilmeNoFluxo.tsx', 'guardarCena(cena.nome)', 'void 0')],
  ['a luz da cena escolhida segue até o filme pronto', troca(PASTA + 'luz.ts', '* 145 + 105', '* 90')],
  ['a ideia tem uma caixa que se vê sobre qualquer filme', troca(PASTA + 'fluxoA.css', 'background:rgba(9,12,14,.82)', 'background:rgba(9,12,14,.1)')],
  ['o botão da ideia nunca fica apagado e diz o que falta', troca(PASTA + 'CartoonNoFluxo.tsx', '<Vai data-testid="fluxo-ideia-segue"', '<Vai data-testid="fluxo-ideia-segue" disabled={semTexto}')],
  ['o botão da ideia nunca fica apagado e diz o que falta', troca(PASTA + 'FilmeNoFluxo.tsx', 'setFalta(true)', 'void 0')],
  ['o menu do topo é o mesmo em todas as telas: Films, Cartoons e, com conta, Library', troca(PASTA + 'Palco.tsx', '{!visitante && <Link href="/library"', '{<Link href="/library"')],
  ['o menu do topo é o mesmo em todas as telas: Films, Cartoons e, com conta, Library', troca('lib/produtosVisiveis.ts', 'IMAGEM_VISIVEL = false', 'IMAGEM_VISIVEL = true')],
  ['o passo só aparece depois da ideia e não parece menu', troca(PASTA + 'Palco.tsx', "passo !== 'Idea' && ", '')],
  ['cada ideia pronta tem filme sem letra gravada, frase traduzida e história própria', troca(PASTA + 'ideiasProntas.ts', "id: 'trem'", "id: 'mary'")],
  ['cada ideia pronta tem filme sem letra gravada, frase traduzida e história própria', troca(PASTA + 'ideiasProntas.ts', 'Is afraid of his own fire.', 'Fears fire.')],
  ['sem figurinha na falha nem na janela sem saldo, só com o fluxo ligado', troca('app/(dashboard)/generate/GenerateClient.tsx', 'semEnfeite={fluxoA}', 'semEnfeite')],
]

let ruins = falhas(arquivos)
for (const n of Object.keys(REGRAS)) console.log(ruins.includes(n) ? 'FALHOU ' : 'ok     ', n)
for (const [regra, estraga] of CONTRAPROVAS) {
  const pegou = falhas(estraga(arquivos)).includes(regra)
  if (!pegou) { ruins.push('contraprova: ' + regra); console.log('FALHOU  contraprova não acusou:', regra) }
}
const semContraprova = Object.keys(REGRAS).filter(r => !CONTRAPROVAS.some(([x]) => x === r))
if (semContraprova.length) ruins.push(...semContraprova)
console.log(`${Object.keys(REGRAS).length} regras, ${CONTRAPROVAS.length} contraprovas, ${ruins.length} falhas`)
process.exit(ruins.length ? 1 : 0)
