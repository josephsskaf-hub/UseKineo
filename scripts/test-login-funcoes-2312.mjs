// O desenho do login mudou em 23/12; as funções não. Esta é a lista delas, porta por porta: página /login, página /signup, janela
// da home (que carrega as duas páginas) e janela geral (AuthModal). Sumiu uma, fica vermelho.
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ler = rel => fs.readFileSync(path.join(RAIZ, rel), 'utf8').replace(/\r\n/g, '\n')
const ARQUIVOS = {
  login: 'app/(auth)/login/page.tsx', cadastro: 'app/(auth)/signup/page.tsx', geral: 'components/AuthModal.tsx', home: 'components/auth/HomeAuthModal.tsx',
  quadro: 'components/auth/AuthQuadro.tsx', email: 'components/auth/AuthEmail.tsx', vitrine: 'components/auth/AuthVitrine.tsx', janela: 'components/auth/janela.ts',
  palavras: 'lib/auth/accountWords.ts', css: 'components/auth/entry.css',
}
const REAL = Object.fromEntries(Object.entries(ARQUIVOS).map(([k, rel]) => [k, ler(rel)]))

// Cada função e o texto do código que a prova.
const FUNCOES = {
  login: {
    'entrar com e-mail e senha': ['<form onSubmit={handleLogin}', 'signInWithPassword({ email, password })'],
    'Google': ['<GoogleSignInButton redirectTo={getRedirect()}'],
    'Apple, só quando useAppleLogin deixa': ['useAppleLogin()', '{APPLE_LOGIN_LIVE && ('],
    'Microsoft': ['{MICROSOFT_LOGIN_LIVE && ('],
    'esqueci a senha': ['href={forgotPasswordHref}'],
    'mostrar a senha': ["type={showPassword ? 'text' : 'password'}"],
    'preenchimento automático': ['autoComplete="email"', 'autoComplete="current-password"'],
    'última forma usada': ['<LastUsed method="email" />', 'rememberEmailLogin('],
    'frase do filme grátis, do código': ['<Kling4TrialNotice surface="login" />'],
    'compra em andamento': ['checkoutResume'],
    'criação guardada volta': ['<AuthSavedCreationCard'],
    'erro do provedor e erro do formulário': ['oauth_failed', 'role="alert"'],
    'ir para criar conta': ['href={`/signup${authSearch}`}'],
    'medição': ['trackSignupSource()', 'trackCheckoutAuthStep('],
    'quem já entrou vai direto': ['checkingSession'],
  },
  cadastro: {
    'criar conta com e-mail e senha': ['<form onSubmit={handleSignup}', 'supabase.auth.signUp({'],
    'Google': ['<GoogleSignInButton', 'redirectTo={activationRedirect}'],
    'Apple, só quando useAppleLogin deixa': ['useAppleLogin()', '{APPLE_LOGIN_LIVE && ('],
    'Microsoft': ['{MICROSOFT_LOGIN_LIVE && ('],
    'preenchimento automático': ['autoComplete="email"', 'autoComplete="new-password"'],
    'e-mail descartável e erro de digitação': ['isDisposableEmail(email)', 'suggestEmailDomainCorrection('],
    'última forma usada': ['<LastUsed method="email" />'],
    'frase do filme grátis, do código': ['<Kling4TrialNotice surface="signup"'],
    'compra em andamento': ['{checkoutChoice.summary}', 'trialPromise.chip'],
    'criação guardada e destino voltam': ['<AuthSavedCreationCard preview={savedCreation} />', '{savedProductDestination && ('],
    'aviso do navegador de aplicativo': ['isEmbedded'],
    'conta que já existe': ['loginHref'],
    'confirmação por e-mail': ['{success ? ('],
    'ida automática ao Google': ['{autoOauthInFlight && ('],
    'medição': ["trackOrganicMethod('microsoft')", 'GOOGLE_ADS_SIGNUP_CONVERSION', 'KineoBoltText'],
  },
  geral: {
    'entrar e criar conta com e-mail': ["onSubmit={tab === 'login' ? handleLogin : handleSignup}", 'signInWithPassword(', 'signUp('],
    'Google, Apple e Microsoft': ['<GoogleSignInButton', '{APPLE_LOGIN_LIVE && <', '{MICROSOFT_LOGIN_LIVE && <', 'useAppleLogin()'],
    'esqueci a senha': ['href={forgotPasswordHref}'],
    'preenchimento automático': ['autoComplete="email"', "'new-password' : 'current-password'"],
    'conta que já existe e correção do e-mail': ['{emailAlreadyExists && (', '{emailCorrection && ('],
    'compra em andamento': ["words('purchase')"],
    'troca entre entrar e criar conta': ["switchTab(tab === 'signup' ? 'login' : 'signup')"],
    'confirmação por e-mail': ['{emailSent ? ('],
    'erro': ['accountError(error, words)'],
  },
  home: {
    'as duas páginas dentro da janela': ["import('@/app/(auth)/login/page')", "import('@/app/(auth)/signup/page')"],
    'X, Esc e foco': ['onClick={close}', 'useJanela(dialogRef, mode, close)'],
  },
}

function regras(F) {
  const r = []
  for (const [porta, lista] of Object.entries(FUNCOES)) for (const [nome, provas] of Object.entries(lista)) for (const p of provas) r.push([`${porta}: ${nome} (${p})`, F[porta].includes(p)])
  // Um desenho só: as três telas passam pelo mesmo quadro, e as contas pelo mesmo bloco.
  for (const porta of ['login', 'cadastro', 'geral']) {
    const f = F[porta], social = f.indexOf('<div className="ap-social">'), google = f.indexOf('<GoogleSignInButton'), email = f.indexOf('<AuthEmail mantem='), form = f.indexOf('<form onSubmit')
    r.push([porta + ': mesmo quadro', f.includes('<AuthQuadro inModal')])
    r.push([porta + ': Google primeiro, e-mail depois, formulário dentro dele', social > 0 && social < google && google < email && email < form && form < f.indexOf('</AuthEmail>')])
    r.push([porta + ': erro segura os campos abertos', /<AuthEmail mantem=\{!!error/.test(f)])
  }
  r.push(['navegador de aplicativo já abre o e-mail', F.cadastro.includes('mantem={!!error || isEmbedded}')])
  r.push(['a ida ao Google cobre a tela, fora dos campos recolhidos', F.cadastro.indexOf('{autoOauthInFlight && (') < F.cadastro.indexOf('<AuthEmail mantem=')])
  r.push(['recolhidos, os campos continuam na página', F.email.includes('<details') && F.email.includes('{children}') && !/aberto &&\s*children|\{aberto \?/.test(F.email)])
  r.push(['janela geral: X, Esc e foco', F.geral.includes('useJanela(janela, true, onClose)') && F.geral.includes('onClick={onClose} aria-label={words("close")}')])
  r.push(['Esc fecha e Tab não sai', F.janela.includes("e.key === 'Escape'") && F.janela.includes("e.key !== 'Tab'")])
  r.push(['o filme tem pausa, barras clicáveis e nome para leitor de tela', ["t('Pause the films')", "t('Play the films')", "t('Choose a scene')", 'onClick={() => setVez(i)}'].every(p => F.vitrine.includes(p))])
  r.push(['o quadro e o filme não mexem com conta', !/supabase|signIn|signUp|trackEvent/i.test((F.quadro + F.vitrine + F.email).replace(/^\s*\/\/.*$/gm, '').replace(/'\/signup'|\(login\|signup\)/g, ''))])
  r.push(['Manrope, sem serifa', /\.ap\{[^}]*Manrope/.test(F.css) && !/Georgia|Times/.test(F.css)])
  const linha = F.palavras.match(/withEmail: (\[.*\]),/)?.[1]
  const textos = linha ? JSON.parse(linha) : []
  r.push(['"Continue with email" em todas as línguas do login, sem português', textos.length === 6 && textos.every(Boolean) && textos[1] === textos[0] && new Set(textos).size === 5])
  return r
}

let ok = 0, falhas = 0
for (const [nome, c] of regras(REAL)) if (c) ok++; else { falhas++; console.error('FALHA ' + nome) }
const MUTANTES = [
  ['o login perde o "Forgot password?"', 'login', 'href={forgotPasswordHref}', 'href="#"'],
  ['o cadastro perde a Microsoft', 'cadastro', '{MICROSOFT_LOGIN_LIVE && (', '{false && ('],
  ['a Apple aparece sem passar pelo useAppleLogin', 'geral', '{APPLE_LOGIN_LIVE && <', '{true && <'],
  ['recolher apaga os campos da página', 'email', '{children}', '{aberto ? children : null}'],
  ['o erro fica escondido', 'login', 'mantem={!!error}', 'mantem={false}'],
  ['o navegador de aplicativo esconde o e-mail', 'cadastro', ' || isEmbedded}', '}'],
  ['a janela geral sai do desenho único', 'geral', '<AuthQuadro inModal', '<div'],
]
for (const [nome, arq, de, para] of MUTANTES) {
  const F = { ...REAL, [arq]: REAL[arq].replace(de, () => para) }
  if (F[arq] !== REAL[arq] && regras(F).some(([, c]) => !c)) ok++
  else { falhas++; console.error('FALHA mutante sobreviveu: ' + nome) }
}
console.log(`test-login-funcoes-2312: ${ok} ok, ${falhas} falha(s) (${MUTANTES.length} mutantes)`)
process.exit(falhas ? 1 : 0)
