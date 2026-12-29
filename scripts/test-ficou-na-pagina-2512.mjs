// KINEO-FICOU-NA-PAGINA-2512 — o medidor de permanência conta só segundo desenhado na tela, no máximo 4 registros por aba, só na página de chegada.
// Página carregada escondida (o celular adianta a página do anúncio antes do toque) não vira visita que "ficou". Roda o componente real com janela de mentira.
import { siteClient } from './test-support/site-client.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const F = 'components/VisitStaySignal.tsx'
const fonte = readFileSync(F, 'utf8').replace(/\r\n/g, '\n')

/** Monta o componente numa janela de mentira. `segundos(n)` anda o relógio; `desenha` diz se a tela é desenhada. */
function monta({ path = '/', visivel = 'visible', desenha = true, guardado = {}, semArmazenamento = false, muda = null } = {}) {
  const eventos = [], ouvintes = {}, quadros = []
  let efeito = null, relogio = null, limpou = 0
  const doc = { visibilityState: visivel, scrollingElement: { scrollTop: 0, scrollHeight: 2000 } }
  const janela = {
    location: { pathname: path }, innerHeight: 500,
    addEventListener: (n, f) => { (ouvintes[n] ??= new Set()).add(f) }, removeEventListener: (n, f) => ouvintes[n]?.delete(f),
    setInterval: (f) => { relogio = f; return 7 }, clearInterval: () => { limpou++; relogio = null },
    requestAnimationFrame: (f) => { quadros.push(f); return quadros.length },
  }
  const armazem = { getItem: (k) => { if (semArmazenamento) throw new Error('bloqueado'); return guardado[k] ?? null }, setItem: (k, v) => { if (semArmazenamento) throw new Error('bloqueado'); guardado[k] = v } }
  const load = createOfflineLoader({
    globals: { window: janela, document: doc, sessionStorage: armazem },
    mocks: { react: { useEffect: (f) => { efeito = f } }, '@/lib/analytics': { trackClosedEvent: async (nome, dados, caminho) => { eventos.push({ nome, ...dados, caminho }); return 'stored' } } },
    source: (rel, src) => (muda && rel === F ? src.replace(/\r\n/g, '\n').split(muda[0]).join(muda[1]) : src),
  })
  assert.equal(load('@/' + F).default(), null)
  const desfaz = efeito()
  const estado = { desenha }
  return {
    eventos, ouvintes, doc, janela, quadros, guardado, estado, desfaz, limpou: () => limpou, ligado: () => relogio !== null,
    segundos: (n) => { for (let i = 0; i < n; i++) { relogio?.(); if (estado.desenha) while (quadros.length) quadros.shift()() } },
    gesto: (n) => { for (const f of ouvintes[n] ?? []) f({}) },
  }
}
const quais = (m) => m.eventos.map((e) => e.seconds)

function suite(muda = null) {
  const p = (a = {}) => monta({ ...a, muda })
  // 1. fica 90 segundos: 4 registros, e o relógio para
  const fica = p(); fica.segundos(90)
  assert.deepEqual(quais(fica), [1, 5, 20, 60]); assert.equal(fica.ligado(), false); assert.ok(fica.eventos.every((e) => e.nome === 'visit_stay' && e.caminho === '/' && !e.scrolled && !e.clicked && e.depth === 30))
  assert.deepEqual(Object.keys(fica.eventos[0]).sort(), ['caminho', 'clicked', 'depth', 'nome', 'scrolled', 'seconds']) // nada de texto, nada da pessoa
  assert.ok(Object.values(fica.ouvintes).every((s) => s.size === 0))
  // 2. sai em 3 segundos: só o primeiro
  const sai = p(); sai.segundos(3); assert.deepEqual(quais(sai), [1])
  // 3. aba escondida não conta; página carregada e nunca desenhada também não, nem quando aparece de repente
  const escondida = p({ visivel: 'hidden' }); escondida.segundos(100); assert.deepEqual(quais(escondida), [])
  const adiantada = p({ desenha: false }); adiantada.segundos(100); assert.deepEqual(quais(adiantada), []); assert.equal(adiantada.quadros.length, 1)
  adiantada.estado.desenha = true; adiantada.segundos(1); assert.deepEqual(quais(adiantada), [1])
  // 4. rolagem sozinha da página não é gesto; dedo, roda e clique são; a maior descida fica
  const sozinha = p(); sozinha.gesto('scroll'); sozinha.segundos(5); assert.equal(sozinha.eventos.at(-1).scrolled, false)
  for (const g of ['touchmove', 'wheel']) { const m = p(); m.gesto(g); m.doc.scrollingElement.scrollTop = 1500; m.segundos(3); m.doc.scrollingElement.scrollTop = 0; m.segundos(2); assert.equal(m.eventos.at(-1).scrolled, true); assert.equal(m.eventos.at(-1).depth, 100) }
  const montando = p(); montando.doc.scrollingElement.scrollHeight = 500; montando.segundos(1); montando.doc.scrollingElement.scrollHeight = 5000; montando.segundos(4); assert.deepEqual(montando.eventos.map((e) => e.depth), [100, 10]) // a página ainda curta não vira "viu tudo"
  const clicou = p(); clicou.gesto('click'); clicou.segundos(1); assert.equal(clicou.eventos[0].clicked, true)
  // 5. uma vez por aba; fora do painel, da biblioteca e do quadro de afiliado; sem armazenamento, nada
  const guardado = {}; const uma = p({ guardado }); uma.segundos(2); uma.desfaz(); assert.equal(uma.ligado(), false); const outra = p({ guardado, path: '/pricing' }); outra.segundos(90); assert.deepEqual(quais(outra), [])
  for (const path of ['/admin', '/library', '/widget/embed']) { const m = p({ path }); m.segundos(90); assert.deepEqual(quais(m), []) }
  const bloqueado = p({ semArmazenamento: true }); bloqueado.segundos(90); assert.deepEqual(quais(bloqueado), [])
  // 6. saiu antes do primeiro segundo (montagem dupla do React): a próxima montagem ainda conta
  const g2 = {}; const antes = p({ guardado: g2 }); antes.desfaz(); const depois = p({ guardado: g2 }); depois.segundos(5); assert.deepEqual(quais(depois), [1, 5])
}
suite()
const MUTANTES = [
  ["if (waiting || document.visibilityState !== 'visible') return", 'if (waiting) return'],
  ["if (waiting || document.visibilityState !== 'visible') return", "if (document.visibilityState !== 'visible') return"],
  ['window.requestAnimationFrame(() => {', '((f: () => void) => f())(() => {'],
  ["if (!shouldRecordLandingSession(path) || sessionStorage.getItem(MARKER)) return", 'if (sessionStorage.getItem(MARKER)) return'],
  ["if (!shouldRecordLandingSession(path) || sessionStorage.getItem(MARKER)) return", 'if (!shouldRecordLandingSession(path)) return'],
  ["window.addEventListener('touchmove', onScroll, { passive: true })", "window.addEventListener('scroll', onScroll, { passive: true })"],
  ["window.addEventListener('wheel', onScroll, { passive: true })\n", ''],
  ["      if (step >= VISIT_STAY_SECONDS.length) stop()\n", ''],
  ["        try { sessionStorage.setItem(MARKER, '1') } catch { /* o registro segue */ }\n", ''],
  ['deepest = Math.max(deepest, (document.scrollingElement?.scrollTop ?? 0) + window.innerHeight)', 'deepest = (document.scrollingElement?.scrollTop ?? 0) + window.innerHeight'],
  ['depth: depth(deepest) }', 'depth: 100 }'],
  ["      return // sem armazenamento não há como garantir uma vez por aba\n", ''],
  ['[1, 5, 20, 60]', '[1, 5, 20, 60, 120]'],
]
for (const m of MUTANTES) {
  assert.equal(fonte.split(m[0]).length, 2, 'contraprova sem alvo único: ' + m[0].slice(0, 80))
  assert.throws(() => suite(m), 'contraprova sobreviveu: ' + m[0].slice(0, 80))
}
const layout = siteClient()
assert.equal(layout.split('<VisitStaySignal />').length, 2); assert.match(layout, /import VisitStaySignal from '@\/components\/VisitStaySignal'/)
console.log(`ok: tempo na página (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
