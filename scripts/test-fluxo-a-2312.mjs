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
  'components/create/StoryGuests.tsx', 'components/create/StoryGuests.module.css', 'components/create/CartoonPaths.tsx', 'components/create/cartoon-paths.css',
  'components/create/StudioNaMoldura.tsx', 'components/create/KidsCartoonNaCaixa.tsx', 'components/create/CaixaNovaDoFilme.tsx', 'components/create/CaixaNovaDoCartoon.tsx',
  'lib/produtosVisiveis.ts', 'components/create/CreateTabs.tsx', 'lib/home/homeZeroCenas.ts', 'lib/home/homeZeroParede.ts', 'lib/kidsCartoon/kidsCartoon.ts',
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

// Mídia das ideias: tamanho, trilhas e ordem dos blocos lidos do próprio arquivo.
const publico = url => new URL('../public' + url, import.meta.url)
const existe = url => existsSync(publico(url))
function medeWebp(url) {
  const b = readFileSync(publico(url)), tipo = b.toString('latin1', 12, 16)
  if (tipo === 'VP8 ') return b.readUInt16LE(26) & 0x3fff
  if (tipo === 'VP8L') return (b.readUInt32LE(21) & 0x3fff) + 1
  return b.readUIntLE(24, 3) + 1
}
function medeMp4(url) {
  const b = readFileSync(publico(url)), dentro = new Set(['moov', 'trak', 'mdia']), r = { trilhas: [], ordem: [], largura: 0, segundos: 0, peso: b.length }
  const anda = (i, fim, topo) => {
    while (i + 8 <= fim) {
      const n = b.readUInt32BE(i), tipo = b.toString('latin1', i + 4, i + 8), v1 = b[i + 8] === 1
      if (n < 8) break
      if (topo) r.ordem.push(tipo)
      if (tipo === 'mvhd') r.segundos = v1 ? Number(b.readBigUInt64BE(i + 32)) / b.readUInt32BE(i + 28) : b.readUInt32BE(i + 24) / b.readUInt32BE(i + 20)
      if (tipo === 'tkhd') r.largura = Math.max(r.largura, b.readUInt32BE(i + n - 8) / 65536)
      if (tipo === 'hdlr') r.trilhas.push(b.toString('latin1', i + 16, i + 20))
      if (dentro.has(tipo)) anda(i + 8, i + n)
      i += n
    }
  }
  anda(0, b.length, true)
  return r
}
const ideiasDe = a => executar(a[PASTA + 'ideiasProntas.ts'], { cartoonWorld: { worldFor: id => ({ paths: [{ idea: 'historia ' + id }] }) } })
const retratoDe = (a, id) => a['lib/kidsCartoon/kidsCartoon.ts'].match(new RegExp(`id: '${id}'[^\\n]*portrait: '([^']+)'`))?.[1]
// Trechos olhados quadro a quadro: sem letra gravada. Trecho novo entra aqui depois de olhado.
const SEM_LETRA = ['leao', 'trem', 'clarao', 'cavalo', 'gigantes', 'observatorio', 'surfe', 'deriva', 'farol', 'aguia', 'vulcao', 'carta', 'manta', 'cratera', 'aviao', 'navio', 'neve', 'mergulho', 'penhasco', 'antena', 'raposinha', 'robo', 'menina', 'lumi', 'fynn', 'tico']

/** Roda uma tela do fluxo sem navegador: estado e efeitos de verdade, vizinhos de mentira. `cartas()` devolve o baralho desenhado. */
function telaViva(a, arquivo, exporta, props) {
  const memo = [], vazio = () => null
  let n = 0, efeitos = []
  const mudou = (x, y) => !x || !y || x.some((v, i) => !Object.is(v, y[i]))
  const React = { createElement: (type, p, ...filhos) => ({ type, props: { ...p, filhos } }), Fragment: 'f' }
  const hooks = {
    useState: inicio => { const i = n++; memo[i] ??= [typeof inicio === 'function' ? inicio() : inicio]; return [memo[i][0], v => { memo[i][0] = typeof v === 'function' ? v(memo[i][0]) : v }] },
    useRef: v => memo[n++] ??= { current: v },
    useEffect: (f, deps) => { const i = n++; if (!memo[i] || mudou(memo[i], deps)) { memo[i] = deps; efeitos.push(f) } },
    isValidElement: () => false,
  }
  const dic = JSON.parse(a['lib/ui/fluxoACopy.json'])
  const zero = executar(a['lib/home/homeZeroCenas.ts'], {})
  const copia = executar(a[PASTA + 'useFluxoCopy.ts'], { InterfaceLanguage: { useInterfaceLanguage: () => 'en', useUiCopy: () => en => en }, 'useTextosCriacao': { useTextosCriacao: idioma => ({ fluxo: dic[idioma] }) }, 'ideias.json': { default: JSON.parse(readFileSync('lib/ui/criacao/ideias.json', 'utf8')) } })
  const palco = new Proxy({ frasesDoTexto: t => t.split(/(?<=[.!?])\s+/), tamanhoDoTexto: () => 'g', useAlturaDoCampo() {} }, { get: (o, k) => o[k] ?? k })
  const cenas = executar(a[PASTA + 'cenas.ts'], { homeZeroCenas: zero, './Palco': { LUZ_PADRAO: '#fff' } })
  const nada = new Proxy({}, { get: (_, k) => k === '__esModule' ? true : k === 'default' ? 'X' : k === 'worldFor' ? () => undefined : k === 'isKidsCharacterId' ? () => true : /^[A-Z_0-9]+$/.test(String(k)) ? [] : vazio })
  const especiais = {
    react: hooks, useTextoPublico: { useCampoDaAba: (_, initial) => hooks.useState(initial) }, useFluxoCopy: copia, homeZeroCenas: zero, './cenas': cenas, './Palco': palco, './DepoisDoToque': { Ideias: 'Ideias' }, './ideiasProntas': ideiasDe(a), './useCelular': { useCelular: () => false },
    'tabs': { CREATE_EVENTS: {}, FILM_IDEA_MAX_CHARS: 900, CARTOON_IDEA_MAX_CHARS: 900 }, FilmAdvancedSettings: { useFilmAdvanced: () => ({ blocked: false, surcharge: 0, open: vazio, generate: vazio }) },
    CaixaNovaDoFilme: { chipsDoFilme: () => ['duracao', 'narracao', 'formato', 'motor'].map(id => ({ id })) }, FilmReadyNotice1112: { useFilmReadyPermission: () => ({}) },
    reviewBeats: { cartoonBeats: s => s.split('|') },
  }
  const vizinhos = new Proxy({}, { ownKeys: () => [...Object.keys(especiais), ''], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }), get: (_, k) => especiais[k] ?? nada })
  const w = globalThis.window, d = globalThis.document
  globalThis.React = React; globalThis.window = { scrollTo() {}, requestAnimationFrame() {} }; globalThis.document = { querySelector: () => null }
  try {
    const Tela = executar(a[PASTA + arquivo], vizinhos)[exporta]
    let arvore
    const acha = (no, nome) => { if (!no || typeof no !== 'object') return; if (Array.isArray(no)) { for (const x of no) { const r = acha(x, nome); if (r) return r } return } return no.type === nome ? no : acha(Object.values(no.props ?? {}).filter(v => v && typeof v === 'object'), nome) }
    const desenha = () => { for (let i = 0; i < 6; i++) { n = 0; efeitos = []; arvore = Tela(props); const agora = efeitos; agora.forEach(f => f()) } }
    desenha()
    return { props, desenha, frente: () => acha(arvore, 'Cartas')?.props.cartas[0], fundo: () => acha(arvore, 'Cartas')?.props.cartas.slice(1), abre: () => { acha(arvore, 'button').props.onClick(); desenha(); return acha(arvore, 'Ideias')?.props.cartas }, cena: nome => { const b = (function f(no) { if (!no || typeof no !== 'object') return; if (Array.isArray(no)) { for (const x of no) { const r = f(x); if (r) return r } return } return no.props?.['data-cx-exemplo'] === nome && no.type === 'button' ? no : f(Object.values(no.props ?? {}).filter(v => v && typeof v === 'object')) })(arvore); b.props.onClick(); desenha() }, volta: () => { acha(arvore, 'Topo').props.voltar.Idea(); desenha() } }
  } finally { globalThis.window = w ?? globalThis.window; globalThis.document = d ?? globalThis.document }
}
function filme(a, texto, reference) {
  const c = { texto, caixa: { current: null }, limiteMax: 900, visitor: true, duracao: 15, motor: 'x', escrever: v => { c.texto = v } }
  return telaViva(a, 'FilmeNoFluxo.tsx', 'default', { c, preco: null, reference })
}
function desenho(a, character, idea) {
  const k = { reviewing: true, idea, ideaId: null, ideaLang: 'en', character, char: { name: 'N', portrait: '/retrato/' + character + '.webp', kind: {} }, characters: [], t: {}, script: 'um|dois', duration: 15, costLine: {}, visitante: true, stage: 'review', cost: 1 }
  return telaViva(a, 'CartoonNoFluxo.tsx', 'default', { k })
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
    const cartoon = '<KidsCartoonNaCaixa espera3112={!!user && esperaAtiva3112(contaDaCasaExata(user.email))} fluxoA={fluxoAVisivel(user?.email)}'
    return (p.match(/<StudioNaMoldura caixaNova(?! fluxoA=)/g) ?? []).length === 0 && (p.match(/<StudioNaMoldura caixaNova fluxoA=/g) ?? []).length === 2
      && (p.match(/<KidsCartoonNaCaixa/g) ?? []).length === 1 && p.includes(cartoon)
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
    const t = en => en === 'Usually ready in {n}–{n} minutes.' ? 'Suele estar en {n}–{n} minutos.' : en
    return comNumeros(t, 'Usually ready in 3–14 minutes.') === 'Suele estar en 3–14 minutos.' && comNumeros(t, 'Take 3') === 'Take 3'
  },
  'o desenho vira para o hebraico (nada preso à esquerda ou à direita)'(a) {
    return Object.entries(a).filter(([n]) => n.endsWith('.css')).every(([, s]) => !/(^|[\s;{])((margin|padding|border)-(left|right)|left|right)\s*:(?!\s*auto)|text-align:\s*(left|right)|float:(?!\s*inline)/m.test(s.replace(/\/\*[\s\S]*?\*\//g, '')))
  },
  'os planos usam o botão e o destino de sempre'(a) {
    const g = a['app/(dashboard)/generate/GenerateClient.tsx'], p = a['app/pricing/PricingClient.tsx'], d = a['components/kidsCartoon/CartoonPlanDialog.tsx']
    return !/<UpgradeModal|onUpgrade\(tier\)/.test(g) && g.includes("withIntentCampaign('/pricing')") && /data-fluxo-a=\{FLUXO_A_RELEASE === 'public' \? '' : undefined\}/.test(p) && /onBuy=\{\(\) => handleBuy\(tier\)\}/.test(p) && d.includes('aria-labelledby="cartoon-plan-heading"') && d.includes('data-cartoon-checkout')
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
    const vidro = c.match(/\.fa \.fa-caixa::before \{ background:linear-gradient\(rgba\(8,11,14,(\.\d+)\),rgba\(6,9,11,(\.\d+)\)\);[^}]* backdrop-filter:blur\((\d+)px\) saturate\(2\) brightness\(([\d.]+)\)/)
    // Medido sobre cena toda branca em 1280 e 390: com estes limites o texto passa de 4,5:1.
    return !!vidro && Number(vidro[1]) >= .34 && Number(vidro[2]) >= .5 && Number(vidro[3]) >= 16 && Number(vidro[4]) <= 1.2 && /@supports not \(\(backdrop-filter[^{]*\{ \.fa \.fa-caixa::before \{ background:rgba\(9,12,14,\.82\)/.test(c)
      && Number(c.match(/\.fa-caixa \.fa-texto::placeholder \{ opacity:(\.\d+)/)?.[1]) >= .8 && /\.fa-caixa::after \{ padding:1\.5px; background:linear-gradient\(115deg,var\(--luz\)/.test(c) && /\.fa-caixa:focus-within::after \{ padding:2\.5px/.test(c)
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
    const d = JSON.parse(a['lib/ui/fluxoACopy.json']), { IDEIAS_DE_FILME, HISTORIAS_PRONTAS, capaDaIdeia, trechoDaIdeia } = ideiasDe(a)
    const unicos = l => new Set(l).size === l.length
    return IDEIAS_DE_FILME.length === 20 && HISTORIAS_PRONTAS.length === 10 && unicos(IDEIAS_DE_FILME.map(i => i.id)) && unicos(HISTORIAS_PRONTAS.map(h => h.chave)) && unicos([...IDEIAS_DE_FILME, ...HISTORIAS_PRONTAS].map(i => i.frase))
      && IDEIAS_DE_FILME.every(i => SEM_LETRA.includes(i.id) && existe(capaDaIdeia(i.id)) && existe(trechoDaIdeia(i.id)))
      && HISTORIAS_PRONTAS.every(h => !h.midia || (SEM_LETRA.includes(h.midia) && existe(capaDaIdeia(h.midia)) && (h.parada || existe(trechoDaIdeia(h.midia)))))
      && [...IDEIAS_DE_FILME, ...HISTORIAS_PRONTAS].every(i => Object.values(d).every(l => l[i.frase]))
      && HISTORIAS_PRONTAS.every(h => h.ideia === (h.daAbertura ? h.frase : 'historia ' + h.id))
  },
  'toda ideia tem 720 de largura ou mais, em trecho leve e sem som'(a) {
    const { IDEIAS_DE_FILME, HISTORIAS_PRONTAS, capaDaIdeia, trechoDaIdeia } = ideiasDe(a)
    const capas = [...IDEIAS_DE_FILME.map(i => capaDaIdeia(i.id)), ...HISTORIAS_PRONTAS.map(h => h.midia ? capaDaIdeia(h.midia) : retratoDe(a, h.id))]
    const trechos = [...IDEIAS_DE_FILME.map(i => i.id), ...HISTORIAS_PRONTAS.filter(h => h.midia && !h.parada).map(h => h.midia)].map(trechoDaIdeia).map(medeMp4)
    return capas.length === 30 && capas.every(c => medeWebp(c) >= 720)
      && trechos.every(m => m.largura >= 720 && m.trilhas.join() === 'vide' && m.ordem.indexOf('moov') < m.ordem.indexOf('mdat') && m.segundos >= 2.8 && m.segundos <= 4.1 && m.peso <= 1_000_000)
  },
  'em Films só tem filme: nenhum personagem de desenho'(a) {
    const { IDEIAS_DE_FILME, HISTORIAS_PRONTAS } = ideiasDe(a), { CENAS_ZERO } = executar(a['lib/home/homeZeroCenas.ts'], {}), { PAREDE_ZERO } = executar(a['lib/home/homeZeroParede.ts'], {})
    const elenco = [...a['lib/kidsCartoon/kidsCartoon.ts'].matchAll(/\{ id: '(\w+)', name: '(\w+)'/g)]
    const desenhos = new Set([...elenco.map(m => m[1]), ...HISTORIAS_PRONTAS.map(h => h.chave), ...CENAS_ZERO.filter(c => c.tipo === 'cartoon').map(c => c.nome), ...Object.values(PAREDE_ZERO).filter(p => p.kind === 'cartoon').map(p => p.id), 'mago', 'kungfu'])
    const nomes = new RegExp('\\b(' + elenco.map(m => m[2]).join('|') + ')\\b')
    return elenco.length > 20 && IDEIAS_DE_FILME.every(i => !desenhos.has(i.id) && !nomes.test(i.frase) && !/\b(cat|kitten|puppy|cartoon|wizard)\b/i.test(i.frase))
  },
  'os quatro personagens da abertura levam a etiqueta Kineo Originals'(a) {
    const { HISTORIAS_PRONTAS } = ideiasDe(a), { CENAS_ZERO } = executar(a['lib/home/homeZeroCenas.ts'], {})
    return HISTORIAS_PRONTAS.filter(h => h.original).map(h => h.midia).join() === CENAS_ZERO.filter(c => c.tipo === 'cartoon').map(c => c.nome).join() && HISTORIAS_PRONTAS.slice(0, 4).every(h => h.original)
      && a[PASTA + 'CartoonNoFluxo.tsx'].includes("selo: h.original ? 'Kineo Originals' : undefined") && a[PASTA + 'Ideias.tsx'].includes('{c.selo && <small>{c.selo}</small>}') && /\.fa-ideias-grade small \{[^}]*inset-inline-start/.test(a[PASTA + 'fluxoA.css'])
  },
  'a carta da frente do roteiro é a cena da ideia escolhida'(a) {
    const d = JSON.parse(a['lib/ui/fluxoACopy.json']), velho = 'An old fisherman sees a light where no boat should be.', leao = 'A lion walks out of the tall grass and stops one step away.', raposa = 'A little fox crosses the night sky on a paper bird.'
    const primeira = { id: 'rancho', title: '', src: '/b.mp4', poster: '/b.webp' }, e = (t, id) => t.frente()?.imagem.includes('/' + id) ?? false
    const depois = filme(a, ''); depois.props.c.texto = velho; depois.desenha()
    const chegaLeao = filme(a, ''); chegaLeao.props.c.texto = leao; chegaLeao.desenha()
    const editou = filme(a, velho); editou.props.c.texto = velho + ' It is snowing.'; editou.desenha()
    const escolheu = filme(a, ''), cartas = escolheu.abre(); cartas[0].usar(); escolheu.desenha(); const escolhida = e(escolheu, 'ideias/leao'); escolheu.volta(); escolheu.cena('capitao')
    const doOutro = filme(a, leao); doOutro.props.c.texto = velho; doOutro.desenha()
    const daPessoa = filme(a, 'My dog sings. He is loud.'), alheio = filme(a, 'My dog sings.', { ...primeira, id: 'radio' })
    return cartas.length === 20 && escolhida && escolheu.props.c.texto === velho && e(depois, 'capitao-p') && e(editou, 'capitao-p') && depois.fundo().every(c => !c.imagem.includes('capitao')) && e(chegaLeao, 'ideias/leao') && e(filme(a, velho, primeira), 'capitao-p') && Object.values(d).every(l => e(filme(a, l[velho]), 'capitao-p')) && e(doOutro, 'capitao-p')
      && e(daPessoa, 'rancho-p') && !daPessoa.frente().video && e(alheio, 'b.webp')
      && e(desenho(a, 'lumi', raposa), 'ideias/raposinha') && e(desenho(a, 'lumi', d.fr[raposa]), 'ideias/raposinha') && e(desenho(a, 'lumi', 'historia lumi'), 'ideias/lumi') && e(desenho(a, 'otto', 'historia otto'), 'ideias/robo') && e(desenho(a, 'nina', 'historia nina'), 'retrato/nina') && e(desenho(a, 'otto', 'My robot sings.'), 'retrato/otto')
  },
  'são quatro cartas em Films e quatro em Cartoons'(a) {
    const { CENAS_ZERO } = executar(a['lib/home/homeZeroCenas.ts'], {})
    return ['film', 'cartoon'].every(k => CENAS_ZERO.filter(c => c.tipo === k).length === 4)
  },
  'More ideas tem um botão de voltar sempre à vista'(a) {
    return a[PASTA + 'Ideias.tsx'].includes('<button type="button" className="fa-ideias-volta" onClick={() => caixa.current?.close()}>') && a[PASTA + 'Ideias.tsx'].includes("</svg>{t('Back')}</button>")
      && /\.fa-ideias header \{ position:sticky; top:0;/.test(a[PASTA + 'fluxoA.css'])
  },
  'a lista de convidados abre em janela, sem corte no meio da tela'(a) {
    const g = a['components/create/StoryGuests.tsx']
    return g.includes('className="toon-gallery"') && g.includes('galeria.current?.showModal()') && g.includes('apply(text); galeria.current?.close()') && !/max-height/.test(a['components/create/StoryGuests.module.css'])
      && /\.fa \.toon-gallery \{[^}]*margin:auto/.test(a[PASTA + 'fluxoA.css'])
  },
  'o Cartoon usa a letra do site e traduz o botão de restaurar'(a) {
    return !/Georgia|serif/.test(a['components/create/cartoon-paths.css'].replace(/sans-serif/g, '')) && a['components/create/CartoonPaths.tsx'].includes("{t('Restore my idea')}")
  },
  'sem figurinha na falha nem na janela sem saldo, só com o fluxo ligado'(a) {
    const g = a['app/(dashboard)/generate/GenerateClient.tsx']
    return !/<UpgradeModal|You're out of credits|<ConversionUpgrade/.test(g)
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
  ['visitante e conta recebem o mesmo fluxo em Film e Cartoon', troca('app/create/[tab]/page.tsx', 'fluxoA={fluxoAVisivel(user?.email)} showRecreate=', 'fluxoA={false} showRecreate=')],
  ['a casca não pede nada ao servidor nem guarda dinheiro', troca(PASTA + 'Palco.tsx', "'use client'", "'use client'\nfetch('/api/clips')")],
  ['preço e crédito vêm de quem calcula, nunca escritos', troca('lib/ui/fluxoACopy.json', 'Generar video', 'Generar video $9')],
  ['os marcadores e eventos da caixa anterior continuam', troca(PASTA + 'FilmeNoFluxo.tsx', '<Vai data-testid="studio-simple-generate" onClick={gerar}', '<Vai data-testid="gerar" onClick={gerar}')],
  ['o aviso de cookies tem lugar próprio nas três telas', troca('components/ConsentManager.tsx', "|| pathname === '/create/cartoon'", '')],
  ['um saldo só na tela do filme', troca(PASTA + 'FilmeReal.tsx', ' semConta', '')],
  ['textos novos num arquivo só, sem português', a => { const d = JSON.parse(a['lib/ui/fluxoACopy.json']); return { ...a, 'lib/ui/fluxoACopy.json': JSON.stringify({ ...d, pt: d.es }) } }],
  ['textos novos num arquivo só, sem português', a => { const d = JSON.parse(a['lib/ui/fluxoACopy.json']); delete d.fr.Ready; return { ...a, 'lib/ui/fluxoACopy.json': JSON.stringify(d) } }],
  ['frases com números traduzem sem perder o número', troca(PASTA + 'useFluxoCopy.ts', "numeros[i++] ?? ''", "''")],
  ['o desenho vira para o hebraico (nada preso à esquerda ou à direita)', troca(PASTA + 'planos.css', 'text-align:start', 'text-align:left')],
  ['os planos usam o botão e o destino de sempre', troca('app/pricing/PricingClient.tsx', 'onBuy={() => handleBuy(tier)}', 'onBuy={() => {}}')],
  ['a luz da cena escolhida segue até o filme pronto', troca(PASTA + 'FilmeNoFluxo.tsx', 'guardarCena(cena.nome)', 'void 0')],
  ['a luz da cena escolhida segue até o filme pronto', troca(PASTA + 'luz.ts', '* 145 + 105', '* 90')],
  ['a ideia tem uma caixa que se vê sobre qualquer filme', troca(PASTA + 'fluxoA.css', 'rgba(8,11,14,.34)', 'rgba(8,11,14,.05)')],
  ['o botão da ideia nunca fica apagado e diz o que falta', troca(PASTA + 'CartoonNoFluxo.tsx', '<Vai data-testid="fluxo-ideia-segue"', '<Vai data-testid="fluxo-ideia-segue" disabled={semTexto}')],
  ['o botão da ideia nunca fica apagado e diz o que falta', troca(PASTA + 'FilmeNoFluxo.tsx', 'setFalta(true)', 'void 0')],
  ['o menu do topo é o mesmo em todas as telas: Films, Cartoons e, com conta, Library', troca(PASTA + 'Palco.tsx', '{!visitante && <Link href="/library"', '{<Link href="/library"')],
  ['o menu do topo é o mesmo em todas as telas: Films, Cartoons e, com conta, Library', troca('lib/produtosVisiveis.ts', 'IMAGEM_VISIVEL = false', 'IMAGEM_VISIVEL = true')],
  ['o passo só aparece depois da ideia e não parece menu', troca(PASTA + 'Palco.tsx', "passo !== 'Idea' && ", '')],
  ['cada ideia pronta tem filme sem letra gravada, frase traduzida e história própria', troca(PASTA + 'ideiasProntas.ts', "id: 'trem'", "id: 'mary'")],
  ['toda ideia tem 720 de largura ou mais, em trecho leve e sem som', troca(PASTA + 'ideiasProntas.ts', "'/home-zero/ideias/'", "'/home-zero/parede/'")],
  ['toda ideia tem 720 de largura ou mais, em trecho leve e sem som', troca(PASTA + 'ideiasProntas.ts', "id: 'nina'", "id: 'nori'")],
  ['em Films só tem filme: nenhum personagem de desenho', troca(PASTA + 'ideiasProntas.ts', "id: 'leao'", "id: 'raposinha'")],
  ['em Films só tem filme: nenhum personagem de desenho', troca(PASTA + 'ideiasProntas.ts', 'A surfer waits all winter', 'A cat waits all winter')],
  ['os quatro personagens da abertura levam a etiqueta Kineo Originals', troca(PASTA + 'ideiasProntas.ts', "midia: 'robo', original: true", "midia: 'robo'")],
  ['a carta da frente do roteiro é a cena da ideia escolhida', troca(PASTA + 'FilmeNoFluxo.tsx', 'if (nossa) setCenaId(nossa.nome)', '')],
  ['a carta da frente do roteiro é a cena da ideia escolhida', troca(PASTA + 'FilmeNoFluxo.tsx', 'daCena && temTexto ? cenaNaCarta(cena) : ', '')],
  ['a carta da frente do roteiro é a cena da ideia escolhida', troca(PASTA + 'CartoonNoFluxo.tsx', '...(i ? { imagem: rosto } : daFrente)', 'imagem: rosto')],
  ['cada ideia pronta tem filme sem letra gravada, frase traduzida e história própria', troca(PASTA + 'ideiasProntas.ts', 'Is afraid of his own fire.', 'Fears fire.')],
  ['são quatro cartas em Films e quatro em Cartoons', troca('lib/home/homeZeroCenas.ts', "nome: 'cao', tipo: 'film'", "nome: 'cao', tipo: 'cartoon'")],
  ['More ideas tem um botão de voltar sempre à vista', troca(PASTA + 'fluxoA.css', '.fa-ideias header { position:sticky;', '.fa-ideias header { position:static;')],
  ['a lista de convidados abre em janela, sem corte no meio da tela', troca(PASTA + 'fluxoA.css', 'max-height:90dvh; margin:auto', 'max-height:90dvh; margin:0')],
  ['o Cartoon usa a letra do site e traduz o botão de restaurar', troca('components/create/CartoonPaths.tsx', "{t('Restore my idea')}", 'Restore my idea')],
  ['sem figurinha na falha nem na janela sem saldo, só com o fluxo ligado', troca('app/(dashboard)/generate/GenerateClient.tsx', 'function openOutOfCreditsModal(', '<UpgradeModal />; function openOutOfCreditsModal(')],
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
