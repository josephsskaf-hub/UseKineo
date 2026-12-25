// O cabeçalho das páginas públicas reconhece quem já entrou, e para o visitante continua igual, letra por letra.
// Também segura o aviso dos motores que saíram: uma vez na página de comparação, com as datas e os nomes.
import assert from 'node:assert/strict'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const HEADER = 'components/PublicSiteHeader.tsx', COMPARA = 'app/seedance-vs-veo-vs-kling/page.tsx'
const QUEM_USA = ['app/for-creators/CreatorsPage.tsx', 'app/recreate/RecreateCatalogPublic.tsx', 'components/kidsCartoon/KidsCartoonPages.tsx']
const conta = '11111111-1111-4111-8111-111111111111'

function monta(trocas = {}) {
  const load = offlineModules({ replacements: trocas, mocks: {
    'components/SiteSettingsMenu.tsx': { __esModule: true, default: ({ signedIn }) => React.createElement('i', { 'data-conta': String(signedIn) }) },
    'components/NavCreditsBadge.tsx': { __esModule: true, default: () => React.createElement('b', null, 'creditos') },
  } })
  const Header = load(HEADER).default, { AccountActorContext } = load('components/AccountActorContext.ts')
  return (actor, props = {}) => renderToStaticMarkup(React.createElement(AccountActorContext.Provider, { value: actor }, React.createElement(Header, props))).replace(/<style[\s\S]*?<\/style>/g, '')
}
function prova(trocas = {}) {
  const tela = monta(trocas), le = f => trocas[f] ?? source(f)
  for (const props of [{ currentPath: '/ai-kids-cartoon-videos' }, {}, { currentPath: '/recreate', signupLabel: 'Get started' }]) {
    const servidor = tela(undefined, props), visitante = tela(null, props), entrou = tela(conta, props)
    // O primeiro desenho é o do visitante: nada muda na tela dele quando a sessão responde.
    assert.equal(visitante, servidor, 'visitante não pisca')
    assert.equal((servidor.match(/href="\/login"/g) ?? []).length, 2, 'visitante: entrar, na barra e no menu do celular')
    assert.ok(!/creditos|href="\/library"|data-menu-da-conta/.test(servidor), 'visitante sem peça de conta')
    assert.ok(!/href="\/login"|Log in|Get started|\/signup/.test(entrou), 'quem entrou não é chamado a entrar')
    assert.equal((entrou.match(/href="\/library"/g) ?? []).length, 2, 'Library na barra e no celular')
    assert.ok(entrou.includes('creditos') && entrou.includes('data-conta="true"') && entrou.includes('data-menu-da-conta="true"'), 'créditos e conta')
    assert.equal((entrou.match(/>Create</g) ?? []).length, 2, 'Create na barra e no celular')
  }
  // O que a página informa vale mais que o contexto.
  assert.ok(tela(conta, { signedIn: false }).includes('href="/login"') && !tela(null, { signedIn: true }).includes('href="/login"'), 'a página manda')
  assert.ok(!tela(conta, { signedIn: true, comoNaAbertura: true }).includes('data-menu-da-conta'), 'a tela de planos segue com a regra dela')
  for (const f of QUEM_USA) assert.ok(/<PublicSiteHeader(?![^>]*signedIn)/.test(le(f)), `${f}: usa o cabeçalho que reconhece a conta`)
  const pagina = le(COMPARA)
  assert.equal(pagina.split('data-kineo="motores-saem-0511"').length, 2, 'aviso uma vez')
  assert.match(pagina, /const RETIRED_NOTICE = `Veo 3\.1 and Kling 2\.5 left Kineo’s engine list on November 5, 2026/)
  assert.ok(pagina.includes('        RETIRED_NOTICE,\n') || pagina.includes('        RETIRED_NOTICE,\r\n'), 'a resposta da pergunta continua com o fato')
}
prova()
const troca = (f, a, b) => { const s = source(f); assert.ok(s.includes(a), a); return { [f]: s.replace(a, () => b) } }
const defeitos = {
  'não reconhece a conta': troca(HEADER, "typeof conta === 'string' ? true : undefined", 'undefined'),
  'visitante tratado como conta': troca(HEADER, "typeof conta === 'string' ? true", 'conta !== undefined ? true'),
  'Log in para quem entrou': troca(HEADER, 'const login = signedIn ? null :', 'const login = false ? null :'),
  'sem créditos': troca(HEADER, '<NavCreditsBadge opensAccount />', ''),
  'aviso repetido': troca(COMPARA, '<p data-kineo="motores-saem-0511"', '<p data-kineo="motores-saem-0511" /><p data-kineo="motores-saem-0511"'),
  'aviso some': troca(COMPARA, 'data-kineo="motores-saem-0511"', 'data-kineo="outro"'),
}
for (const [nome, t] of Object.entries(defeitos)) assert.throws(() => prova(t), undefined, `defeito passou: ${nome}`)
console.log(`PASS menu da conta: visitante igual, conta reconhecida, aviso único · ${Object.keys(defeitos).length}/${Object.keys(defeitos).length} defeitos pegos`)
process.exit(0)
