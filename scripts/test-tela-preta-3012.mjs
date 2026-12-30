// TELA-PRETA-3012 — quem abre a página de criar não pode ver a tela sumir enquanto o editor baixa.
// O que muda em volta (conta, idioma) entra como transição nessas páginas, e a mesma conta de novo não atualiza nada.
// Sem rede. A tela de verdade foi medida num navegador, na cópia privada: 0 s de tela preta em seis casos (antes, até 4,6 s).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

/** Um React de mentira que só anota: cada troca de estado e se ela veio dentro de uma transição. */
function mundo(pathname, source = (_f, s) => s) {
  const trocas = [], efeitos = [], ouvintes = {}
  let transicao = 0, avisar, guardado = null
  const react = {
    createContext: v => ({ Provider: 'p', v }), useContext: c => c.v, useMemo: f => f(), useCallback: f => f, useRef: v => ({ current: v }),
    useEffect: f => { efeitos.push(f) }, startTransition: f => { transicao++; try { f() } finally { transicao-- } },
    useState: v => { const nome = 'estado' + mundo.n++; return [typeof v === 'function' ? v() : v, x => trocas.push({ nome, valor: typeof x === 'function' ? 'conta' : x, transicao: transicao > 0 })] },
  }
  react.default = react
  mundo.n = 0
  const nada = new Proxy(function () {}, { get: (_t, k) => (k === '__esModule' ? true : nada), apply: () => nada })
  const load = createOfflineLoader({
    source,
    globals: {
      window: { location: { pathname }, addEventListener: (n, f) => { ouvintes[n] = f }, removeEventListener() {} },
      localStorage: { getItem: () => guardado }, document: { documentElement: {} }, AbortController,
    },
    mocks: {
      react, 'react/jsx-runtime': { jsx: () => null, jsxs: () => null }, 'next/navigation': { usePathname: () => pathname },
      '@/lib/supabase/client': { createClient: () => ({ auth: { onAuthStateChange: f => { avisar = f; return { data: { subscription: { unsubscribe() {} } } } } } }) },
      '@/lib/auth/lastLogin': { rememberSessionLogin() {} }, '@/components/CargaLocal': { AvisoIdioma: nada, tabelaLocal: () => new Promise(() => {}) },
      '@/components/KineoBolt': { KineoBoltText: nada }, '@/lib/ui/interfaceDictionaries': { loadInterfaceDictionary: () => null },
    },
  })
  return { load, trocas, efeitos, ouvintes, evento: (nome, id) => avisar(nome, id ? { user: { id } } : null), guardar: v => { guardado = v } }
}
const roda = (w, arquivo, peca) => { w.load(arquivo)[peca]({ children: null }); for (const f of w.efeitos.splice(0)) f(); return w }

function conta(source) {
  for (const p of ['/create/film', '/create/film/', '/create/cartoon']) {
    const w = roda(mundo(p, source), '@/components/AccountMenuScope', 'AccountMenuScopeProvider')
    w.evento('INITIAL_SESSION', 'A')
    assert.deepEqual(w.trocas.map(t => [t.valor, t.transicao]), [['A', true]], p + ': a primeira resposta não derruba a tela')
    w.evento('TOKEN_REFRESHED', 'A'); w.evento('SIGNED_IN', 'A')
    assert.equal(w.trocas.length, 1, p + ': a mesma conta de novo não atualiza nada')
    w.evento('SIGNED_IN', 'B')
    assert.deepEqual(w.trocas.at(-1), { ...w.trocas.at(-1), valor: 'B', transicao: false }, p + ': trocar de conta é urgente')
    w.evento('SIGNED_OUT', null); assert.equal(w.trocas.at(-1).valor, null); assert.equal(w.trocas.at(-1).transicao, false)
  }
  const visita = roda(mundo('/create/film', source), '@/components/AccountMenuScope', 'AccountMenuScopeProvider')
  visita.evento('INITIAL_SESSION', null); assert.deepEqual(visita.trocas.map(t => [t.valor, t.transicao]), [[null, true]], 'quem visita também')
  for (const p of ['/', '/pricing', '/library', '/create/film/extra', '/create/ads']) {
    const w = roda(mundo(p, source), '@/components/AccountMenuScope', 'AccountMenuScopeProvider')
    w.evento('INITIAL_SESSION', 'A'); assert.deepEqual(w.trocas.map(t => [t.valor, t.transicao]), [['A', false]], p + ': nas outras páginas nada muda')
  }
}
function idioma(source) {
  for (const [p, calma] of [['/create/film', true], ['/create/cartoon', true], ['/', false], ['/pricing', false]]) {
    const w = mundo(p, source); w.guardar('de'); roda(w, '@/components/InterfaceLanguage', 'InterfaceLanguageProvider')
    const da = () => w.trocas.filter(t => ['de', 'he'].includes(t.valor))
    assert.deepEqual(da().map(t => [t.valor, t.transicao]), [['de', calma]], p + ': idioma salvo')
    w.guardar('he'); w.ouvintes.storage({ key: null })
    assert.deepEqual(da().map(t => [t.valor, t.transicao]), [['de', calma], ['he', calma]], p + ': idioma trocado em outra aba')
    w.ouvintes.storage({ key: 'outra-coisa' }); assert.equal(da().length, 2, 'outra chave não mexe no idioma')
  }
}
conta(); idioma()
const maestro = readFileSync('components/Maestro2912.tsx', 'utf8')
assert.match(maestro, /const adiado = useDeferredValue\(html\)\s+const inicial = rota === '\/create\/film' \|\| rota === '\/create\/cartoon' \? adiado : html/)

const troca = (arquivo, de, para) => (f, s) => { if (!f.replace(/\\/g, '/').endsWith(arquivo)) return s; const t = s.replace(/\r\n/g, '\n'); assert.equal(t.split(de).length, 2, 'âncora: ' + de); return t.replace(de, () => para) }
const defeitos = [
  [conta, troca('AccountMenuScope.tsx', 'startTransition(() => setActor(id))', 'setActor(id)')],
  [conta, troca('AccountMenuScope.tsx', 'else if (id !== last) setActor(id)', 'else setActor(id)')],
  [conta, troca('AccountMenuScope.tsx', 'if (last === undefined && semPressa())', 'if (semPressa())')],
  [conta, troca('AccountMenuScope.tsx', 'if (last === undefined && semPressa())', 'if (last === undefined)')],
  [conta, troca('semPressa3012.ts', '|cartoon', '')],
  [idioma, troca('InterfaceLanguage.tsx', 'if (semPressa()) startTransition(() => sync(event)); else sync(event)', 'sync(event)')],
  [idioma, troca('InterfaceLanguage.tsx', "addEventListener('storage', aplicar)", "addEventListener('storage', sync)")],
  [idioma, troca('semPressa3012.ts', 'return /', 'return true || /')],
]
for (const [i, [caso, source]] of defeitos.entries()) assert.throws(() => caso(source), assert.AssertionError, 'defeito ' + i + ' não foi pego')
console.log('PASS tela preta: conta e idioma sem pressa na página de criar · ' + defeitos.length + ' defeitos pegos')
