// A tela de entrada: "Last used" no botão certo, um fluxo só para entrar e criar conta, e a oferta só para quem não tem conta.
// O defeito: a data da identidade não anda quando a pessoa entra de novo. Conta com e-mail e Google ficava sem resposta no
// callback, e a marca era apagada a cada entrada com o Google. A prova agora vem do registro da própria sessão.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const AGORA = Date.parse('2026-12-23T19:00:00Z')
const token = amr => 'x.' + Buffer.from(JSON.stringify({ sub: 'á', ...(amr ? { amr } : {}) })).toString('base64url') + '.y'
const conta = (provedores, principal = provedores[0]) => ({
  app_metadata: { provider: principal, providers: provedores },
  identities: provedores.map((provider, i) => ({ provider, last_sign_in_at: new Date(AGORA - (i + 1) * 2e10).toISOString() })),
  last_sign_in_at: new Date(AGORA).toISOString(),
})
const amr = (method, at = AGORA) => ({ method, timestamp: Math.round(at / 1000) })

function provas(source) {
  const L = createOfflineLoader({ globals: { atob }, ...(source ? { source } : {}) })('lib/auth/lastSignIn.ts')
  const dono = conta(['email', 'google'])
  assert.equal(L.callbackMethod(dono), null, 'o defeito: o callback não sabe dizer numa conta com e-mail e Google')
  const de = (user, metodos, tentou) => L.sessionMethod({ user, access_token: token(metodos) }, tentou)
  assert.equal(de(dono, [amr('oauth')]), 'google', 'conta com e-mail e Google que entrou pelo Google')
  assert.equal(de(dono, [amr('password')]), 'email', 'a mesma conta que entrou com senha')
  assert.equal(de(dono, [amr('password', AGORA - 9e6), amr('oauth')]), 'google', 'vale a entrada mais recente')
  assert.equal(de(conta(['google']), null), 'google', 'sessão sem registro e um provedor só')
  assert.equal(de(dono, null), null, 'sem registro e com dois provedores: não chuta')
  assert.equal(de(dono, [amr('anonymous')]), null, 'visita anônima não é entrada')
  const duas = conta(['google', 'apple'])
  assert.equal(de(duas, [amr('oauth')]), null, 'dois provedores e nenhum botão: não chuta')
  assert.equal(de(duas, [amr('oauth')], { method: 'apple', at: AGORA - 20_000 }), 'apple', 'o botão apertado logo antes desempata')
  assert.equal(de(duas, [amr('oauth')], { method: 'azure', at: AGORA - 20_000 }), null, 'botão de uma conta que não é dela não vale')
  assert.equal(de(duas, [amr('oauth')], { method: 'apple', at: AGORA - 3_600_000 }), null, 'botão apertado muito antes não vale')
  assert.equal(L.sessionMethod(null), null)
  assert.equal(L.sessionMethod({ user: dono, access_token: 'lixo' }), null)
}
provas()

const mutantes = [
  ['volta a ler só as identidades', "  const entry = sessionEntry(session.access_token)\n", '  const entry = null as ReturnType<typeof sessionEntry>\n'],
  ['chuta o primeiro provedor', 'if (accounts.length === 1)', 'if (accounts.length)'],
  ['aceita o botão de horas atrás', 'wait < 15 * 60_000', 'wait < Infinity'],
  ['pega a entrada mais antiga', 'b.timestamp - a.timestamp', 'a.timestamp - b.timestamp'],
]
for (const [nome, de, para] of mutantes) {
  let trocou = false
  assert.throws(() => provas((rel, texto) => {
    const t = texto.replace(/\r\n/g, '\n')
    if (rel !== 'lib/auth/lastSignIn.ts') return texto
    trocou = t.includes(de)
    return t.replace(de, para)
  }), undefined, 'mutante sobreviveu: ' + nome)
  assert.ok(trocou, 'mutante sem alvo: ' + nome)
}

const ler = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
// A sessão chega pronta ao ouvinte do menu: nada aqui lê, renova nem espera a sessão.
const escopo = ler('components/AccountMenuScope.tsx')
assert.match(escopo, /onAuthStateChange\(\(event, session\) => \{[\s\S]*?rememberSessionLogin\(session\)[\s\S]*?\}\)\n/)
const dica = ler('lib/auth/lastSignIn.ts')
assert.ok(!/supabase\.|getSession|getUser|createClient|sb-/.test(dica), 'a dica não toca na sessão nem nos cookies dela')
for (const [botao, metodo] of [['Google', 'google'], ['Apple', 'apple'], ['Microsoft', 'azure']]) {
  const t = ler(`components/${botao}SignInButton.tsx`)
  assert.ok(t.includes(`rememberLoginTry('${metodo}')`) && t.includes(`<LastUsed method="${metodo}" />`), botao)
}

const login = ler('app/(auth)/login/page.tsx'), cadastro = ler('app/(auth)/signup/page.tsx'), geral = ler('components/AuthModal.tsx')
assert.ok(!login.includes('Kling4TrialNotice'), 'quem entra não vê a oferta do primeiro filme')
assert.ok(cadastro.includes('{!jaEntrou && <Kling4TrialNotice surface="signup" />}'), 'nem quem já entrou por este navegador')
for (const [nome, t] of [['login', login], ['geral', geral]]) {
  assert.ok(t.includes("words(jaEntrou ? 'title' : 'enter')"), nome + ': "Welcome back" só para quem já entrou aqui')
  assert.ok(!t.includes("words('new')"), nome + ': sem "New to Kineo?"')
}
for (const [nome, t, ida] of [['login', login, 'href={`/signup${authSearch}`}'], ['cadastro', cadastro, "words('already')"], ['geral', geral, 'className="ap-troca"']]) {
  const dentro = t.slice(t.indexOf('<AuthEmail mantem='), t.indexOf('</AuthEmail>'))
  assert.ok(dentro.includes(ida), nome + ': a troca entre entrar e criar por e-mail mora dentro de "Use email"')
}
const palavras = createOfflineLoader()('lib/auth/accountWords.ts')
for (const chave of ['withEmail', 'enter', 'enterHint', 'firstEmail']) {
  const textos = ['en', 'es', 'de', 'fr', 'it'].map(l => palavras.accountWords(l)(chave))
  assert.equal(new Set(textos).size, 5, chave + ' em todas as línguas da tela')
}
const troca = createOfflineLoader()('components/auth/trocaPorEmail.ts')
assert.equal(troca.trouxeEmail(), null)
troca.levaEmail('pat@example.com')
assert.equal(troca.trouxeEmail(), 'pat@example.com')
console.log('test-conta-entrada-2312: verde, ' + mutantes.length + ' mutantes mortos')
