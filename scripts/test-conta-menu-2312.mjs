// O menu curto e a tela Account: nada de função some, instalar só no celular em que funciona, e tudo traduzido.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ler = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const F = { conta: 'app/(dashboard)/account/AccountClient.tsx', ganhe: 'components/conta/GanheNaConta.tsx', painel: 'components/AccountPanel.tsx', convite: 'components/ReferralCard.tsx',
  css: 'components/conta/conta.css', instalar: 'lib/ui/instalar.ts', copia: 'lib/ui/contaCopy.json', menu: 'lib/ui/accountMenu.ts', estilo: 'components/siteNovo/authAccountStyle.ts' }

function provas(troca = {}) {
  const src = k => troca[k] ?? ler(F[k])
  const conta = src('conta'), ganhe = src('ganhe'), css = src('css')
  const carregar = createOfflineLoader({ source: (rel, texto) => { const k = Object.keys(F).find(k => F[k] === rel); return k && troca[k] ? troca[k] : texto } })

  // O que saiu do menu tem lugar na conta.
  const { ACCOUNT_MENU_LINKS, ACCOUNT_PAGE_LINKS } = carregar(F.menu)
  assert.equal(ACCOUNT_MENU_LINKS.map(l => l.href).join(), '/account,/account?tab=billing,/account?tab=earn,/support')
  assert.equal(ACCOUNT_PAGE_LINKS.library.href + ACCOUNT_PAGE_LINKS.affiliate.href, '/library/affiliate')
  assert.ok(conta.includes('href={ACCOUNT_PAGE_LINKS.library.href}') && ganhe.includes('href={ACCOUNT_PAGE_LINKS.affiliate.href}'), 'biblioteca e afiliados')
  assert.ok(conta.includes('<InterfaceLanguageSelect />') && conta.includes('<LinhaInstalar className="account-linha" />'), 'língua e instalar')
  assert.ok(conta.includes("{ key: 'usage', label: 'Usage' }") && conta.includes("{activeTab === 'earn' && <GanheNaConta />}"), 'uso e Refer and earn')
  assert.ok(ganhe.includes('<ReferralCard />') && ganhe.includes('linhasDaCaixa(leituras, Date.now())') && ganhe.includes('trackClosedEvent(CAIXA_CLIQUE_EVENTO, { entry, visitor: false })'), 'convite, presentes e a mesma medição')

  // As funções antigas da conta.
  for (const [nome, pedaço] of Object.entries({
    'nome': 'supabase.auth.updateUser({ data: { full_name: fullName.trim() } })', 'portal': "fetch('/api/stripe/portal', { method: 'POST' })", 'troca de plano': 'href="/pricing#plans"',
    'cancelar': '<CancelSaveFlow onClose', 'anual do 2º mês': '<Month2AnnualOffer variant="card"', 'conferir a compra': "searchParams.get('checkout') === 'verify'",
    'apagar a conta': 'mailto:support@usekineo.com', 'endereços antigos': "rawTab === 'members' || rawTab === 'manage' ? 'billing'", 'medição': "trackEvent('account_plan_capacity_viewed'",
    'preço da tabela': "formatCheckoutMoney('usd', TIER_PRICES.starter.usd)",
  })) assert.ok(conta.includes(pedaço), 'sumiu da conta: ' + nome)

  // O desenho: sem serifa, sem azul antigo, sem emoji.
  for (const k of ['conta', 'ganhe', 'convite', 'css', 'estilo']) {
    const t = k === 'estilo' ? src(k).slice(src(k).indexOf('ACCOUNT_EDITION_CSS')) : src(k)
    assert.ok(!/Georgia|--font-cinema|#2997ff|41,151,255|\p{Extended_Pictographic}/u.test(t.replace(/\/\*[^]*?\*\/|^\s*\/\/.*$/gm, '')), 'desenho antigo em ' + F[k])
  }
  assert.match(css, /\.account-workspace, \.edition-palette\.account-workspace \{\n\s*--bg: #050607;/)
  assert.ok([...css.matchAll(/font-size: (\d+)px/g)].every(m => +m[1] >= 16), 'nenhuma letra miúda')

  // Instalar.
  const { podeInstalar } = carregar(F.instalar)
  const android = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36'
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1'
  const a = (ua, x = {}) => podeInstalar({ celular: true, instalado: false, nativo: false, ua, ...x })
  assert.ok(a(android) && a(iphone), 'celular que instala')
  assert.ok(!a('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0 Safari/537.36', { celular: false }) && !a(android, { celular: false }), 'computador')
  assert.ok(!a(android, { instalado: true }) && !a(android, { nativo: true }), 'já instalado, ou dentro do app da loja')
  assert.ok(!a(iphone.replace('Version/19.0', 'CriOS/140.0')), 'Chrome do iPhone')

  // Cada frase da conta existe nas oito línguas, com os mesmos campos.
  const copia = JSON.parse(src('copia')), linguas = ['es', 'de', 'fr', 'it', 'ru', 'he', 'nl', 'pl']
  assert.equal(Object.keys(copia).join(), linguas.join())
  const usadas = new Set(['Usage', 'Plans and billing', 'Refer and earn'])
  for (const t of [conta, ganhe, src('convite')]) for (const m of t.matchAll(/\bc\((?:\w+(?: === '\w+')? \? )?'([^'\n]+)'(?: : (?:\w+ \? '([^'\n]+)' : )?'([^'\n]+)')?/g)) for (const s of m.slice(1)) if (s) usadas.add(s)
  const doSite = new Set(['Account', 'Language', 'Sign out', 'Signing out…', 'Loading…', 'Gifts and offers', 'Before paying again, check for a subscription confirmation email. Your plan may take a few minutes to appear.', 'Refresh plan details', 'Contact Kineo support', 'Invite & Earn'])
  assert.ok(usadas.size > 45, 'a varredura das frases achou ' + usadas.size)
  for (const l of linguas) for (const frase of usadas) {
    if (doSite.has(frase)) continue
    assert.ok(copia[l][frase], `sem tradução em ${l}: ${frase}`)
    assert.equal((copia[l][frase].match(/\{\w+\}/g) ?? []).sort().join(), (frase.match(/\{\w+\}/g) ?? []).sort().join(), `campos em ${l}: ${frase}`)
  }
}
provas()

const mutantes = {
  'instalar no computador': ['instalar', 'if (!celular || instalado || nativo) return false', 'if (instalado || nativo) return false'],
  'presentes somem': ['conta', "{activeTab === 'earn' && <GanheNaConta />}", ''],
  'língua some': ['conta', '<InterfaceLanguageSelect />', ''],
  'cancelar some': ['conta', '<CancelSaveFlow onClose', '<X onClose'],
  'serifa volta': ['css', 'font-family: inherit;', 'font-family: Georgia, serif;'],
  'frase sem tradução': ['copia', '"Your plan":', '"Your plan x":'],
  'clique sem medição': ['ganhe', 'trackClosedEvent(CAIXA_CLIQUE_EVENTO, { entry, visitor: false })', '0'],
}
for (const [nome, [k, de, para]] of Object.entries(mutantes)) {
  const t = ler(F[k])
  assert.ok(t.includes(de), 'mutante sem alvo: ' + nome)
  assert.throws(() => provas({ [k]: t.replace(de, para) }), undefined, 'mutante sobreviveu: ' + nome)
}
console.log(`test-conta-menu-2312: verde, ${Object.keys(mutantes).length} mutantes mortos`)
