// Dentro do Instagram, TikTok e outros aplicativos o Google recusa a entrada (disallowed_useragent). Lá, toda porta de
// conta tem de levar ao e-mail, com a ideia guardada, e nenhuma pode mandar a pessoa para a recusa do Google.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'

const ler = f => fs.readFileSync(f, 'utf8').replaceAll('\r\n', '\n')
const F = {
  regra: 'lib/auth/inAppBrowser.ts', topo: 'components/create/GoogleNoTopo.tsx', google: 'components/GoogleSignInButton.tsx',
  email: 'components/auth/AuthEmail.tsx', css: 'components/auth/entry.css', palavras: 'lib/auth/accountWords.ts',
  cadastro: 'app/(auth)/signup/page.tsx', login: 'app/(auth)/login/page.tsx', janela: 'components/AuthModal.tsx',
}
const REAL = Object.fromEntries(Object.entries(F).map(([k, f]) => [k, ler(f)]))
const js = t => ts.transpileModule(t, { compilerOptions: { module: 'commonjs', target: 'es2022', jsx: ts.JsxEmit.React } }).outputText
const rodar = (t, globais = {}) => { const m = { exports: {} }; new Function('module', 'exports', ...Object.keys(globais), js(t))(m, m.exports, ...Object.values(globais)); return m.exports }

const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)'
const DENTRO = {
  'Instagram no iPhone': IOS + ' Mobile/22B83 Instagram 361.0.0.35.82 (iPhone17,1; iOS 18_1; en_US; en; scale=3.00; 1206x2622)',
  'Instagram no Android': 'Mozilla/5.0 (Linux; Android 14; SM-S921U; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36 Instagram 361.0.0.46.88 Android',
  'Instagram no iPad': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 361.0.0.35.82',
  'Facebook no iPhone': IOS + ' Mobile/22B83 [FBAN/FBIOS;FBAV/489.0.0.44.110]',
  'TikTok no iPhone': IOS + ' Mobile/22B83 musical_ly_37.1.0 BytedanceWebview/d8a21c6',
  'aplicativo sem nome no Android': 'Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36',
  'aplicativo sem nome no iPhone': IOS + ' Mobile/22B83',
}
const FORA = {
  'Safari no iPhone': IOS + ' Version/18.1 Mobile/15E148 Safari/604.1',
  'Chrome no iPhone': IOS + ' CriOS/130.0.6723.90 Mobile/15E148 Safari/604.1',
  'Chrome no Android': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
  'Chrome no Windows': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  'Safari no Mac': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  'sem navegador (servidor)': '',
}

function provas(A) {
  const { isInAppBrowser } = rodar(A.regra)
  for (const [nome, ua] of Object.entries(DENTRO)) assert.equal(isInAppBrowser(ua), true, nome + ' é navegador de aplicativo')
  for (const [nome, ua] of Object.entries(FORA)) assert.equal(isInAppBrowser(ua), false, nome + ' é navegador comum')

  // O endereço do cadastro por e-mail: o rascunho e a origem do anúncio chegam inteiros.
  const funcao = /export function cadastroPorEmail[\s\S]*?\n}\n/.exec(A.topo)?.[0]
  assert.ok(funcao, 'existe o caminho do e-mail')
  const origem = new URLSearchParams({ utm_source: 'instagram', utm_campaign: 'campanha-x' })
  const destino = '/create/film?draft=abc&resume=1&utm_source=instagram'
  const url = new URL(rodar(funcao, { editorSignupAttribution: () => origem }).cadastroPorEmail(destino), 'https://x.test')
  assert.equal(url.pathname, '/signup')
  assert.equal(url.searchParams.get('redirect'), destino, 'a ideia guardada volta depois do cadastro')
  assert.equal(url.searchParams.get('utm_source'), 'instagram')
  assert.equal(url.searchParams.get('utm_campaign'), 'campanha-x')

  // Tela de criar: a decisão vem antes de qualquer chamada ao Google e encerra ali.
  const clique = A.topo.slice(A.topo.indexOf('if (isInAppBrowser()) {'))
  assert.ok(A.topo.includes('if (isInAppBrowser()) {') && clique.indexOf('window.location.assign(cadastroPorEmail(destino))') > 0)
  assert.match(clique, /^if \(isInAppBrowser\(\)\) \{[^}]*\}\)[^}]*window\.location\.assign\(cadastroPorEmail\(destino\)\)\n\s*return\n/, 'sai para o e-mail e para')
  assert.ok(clique.indexOf('signInWithOAuth') > 0, 'o Google só é chamado depois dessa decisão')
  assert.match(A.topo, /noApp \? 'Continue with email' : /, 'o botão diz para onde vai')

  // Botão do Google das telas de conta: também não sai do site.
  const g = A.google
  assert.ok(g.includes('const isEmbedded = isInAppBrowser()') && g.indexOf('if (isEmbedded) {') < g.indexOf('signInWithOAuth'), 'o botão do Google confere antes')

  // As três portas usam o mesmo bloco de e-mail, e é ele quem decide.
  for (const porta of ['cadastro', 'login', 'janela']) assert.ok(A[porta].includes('<AuthEmail mantem='), porta + ' usa o bloco comum')
  assert.ok(A.email.includes('setNoApp(isInAppBrowser())') && A.email.includes('const mantem = segura || noApp'), 'os campos nascem abertos')
  assert.ok(A.email.includes("data-primeiro={noApp ? '' : undefined}"), 'a marca só existe no navegador de aplicativo')
  assert.ok(A.email.includes("{noApp && <p className=\"ap-no-app\">{words('embedded')}</p>}"), 'a saída está escrita')
  assert.match(A.css, /has\(>\.ap-email\[data-primeiro\]\)>\.ap-social\{order:1\}/, 'e-mail antes das outras contas')
  assert.match(A.css, /has\(>\.ap-email\[data-primeiro\]\)>\.ap-social>button\{display:none\}/, 'sem o botão do Google')
  for (const linha of A.css.split('\n')) if (linha.includes('data-primeiro') && !linha.startsWith('/*')) {
    for (const seletor of linha.slice(0, linha.indexOf('{')).split(',')) assert.ok(seletor.includes('[data-primeiro]'), 'regra solta mudaria o navegador comum: ' + seletor)
  }
  for (const porta of ['cadastro', 'login', 'janela']) {
    const social = A[porta].slice(A[porta].indexOf('<div className="ap-social">'), A[porta].indexOf('<AuthEmail mantem='))
    assert.ok(social.includes('<GoogleSignInButton'), porta + ': o Google é o botão direto do bloco')
  }
  const textos = JSON.parse(/ {2}embedded: (\[.*\]),/.exec(A.palavras)[1])
  assert.equal(textos.length, 6)
  for (const t of textos) assert.ok(t.includes('•••') && t.includes('usekineo.com') && t.includes('Google'), 'as duas saídas em todas as línguas')
  assert.equal(textos[1], textos[0], 'sem português na tela')
}
provas(REAL)

const MUTANTES = [
  ['esquece o Instagram', 'regra', 'Instagram|', ''],
  ['esquece o Android sem nome', 'regra', '/\\bwv\\b/.test(ua)', 'false'],
  ['trata o Chrome do iPhone como aplicativo', 'regra', '!/Safari/i.test(ua)', 'true'],
  ['volta a mandar ao Google na tela de criar', 'topo', 'if (isInAppBrowser()) {', 'if (false) {'],
  ['vai ao e-mail e ao Google', 'topo', 'window.location.assign(cadastroPorEmail(destino))\n      return\n', 'window.location.assign(cadastroPorEmail(destino))\n'],
  ['perde a ideia guardada', 'topo', '{ redirect: destino }', "{ redirect: '/create/film' }"],
  ['perde a origem do anúncio', 'topo', "query.set(key, value)\n  return '/signup?'", "void value\n  return '/signup?'"],
  ['botão continua dizendo Google', 'topo', "noApp ? 'Continue with email' : ", ''],
  ['botão do Google sem conferência', 'google', 'isInAppBrowser()', 'false'],
  ['campos nascem fechados', 'email', 'segura || noApp', 'segura'],
  ['marca em todo navegador', 'email', "data-primeiro={noApp ? '' : undefined}", 'data-primeiro=""'],
  ['some a saída escrita', 'email', "{noApp && <p className=\"ap-no-app\">", '{false && <p className="ap-no-app">'],
  ['Google volta para cima', 'css', '>.ap-social{order:1}', '>.ap-social{order:0}'],
  ['Google aparece onde não entra', 'css', '>.ap-social>button{display:none}', '>.ap-social>button{display:flex}'],
  ['login fica de fora', 'login', '<AuthEmail mantem=', '<div data-x='],
  ['uma língua perde a saída', 'palavras', 'Lieber Google? Öffne diese Seite im Browser deines Handys: über das Menü •••', 'Lieber Google? Öffne diese Seite'],
]
let vivos = 0
for (const [nome, arq, de, para] of MUTANTES) {
  const trocado = REAL[arq].replace(de, () => para)
  assert.notEqual(trocado, REAL[arq], 'defeito plantado não encontrou o lugar: ' + nome)
  let pegou = false
  try { provas({ ...REAL, [arq]: trocado }) } catch { pegou = true }
  if (!pegou) { vivos++; console.error('FALHA defeito plantado passou: ' + nome) }
}
console.log(`test-navegador-de-app-2412: ${MUTANTES.length - vivos}/${MUTANTES.length} defeitos plantados pegos`)
process.exit(vivos ? 1 : 0)
