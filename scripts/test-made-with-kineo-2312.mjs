// Made with Kineo, 23/12: a página na linguagem da home. Confere a lista de filmes e as mídias, os textos nos idiomas do site,
// a barra do topo igual à da home e o que a busca lê. Cada regra tem a contraprova que a deixa vermelha.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const { loader } = createRequire(import.meta.url)('../docs/recreate-0911/test-recreate.cjs')
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const F = { catalogo: 'lib/home/vitrineKineo.ts', texto: 'lib/home/vitrineTexto.ts', tela: 'components/vitrine/Vitrine.tsx', topo: 'components/homeZero/TopoZero.tsx', pagina: 'app/made-with-kineo/page.tsx', filme: 'components/MadeWithKineo.tsx' }

/** Largura de um .mp4: a maior das caixas "tkhd" (os dois últimos números de 32 bits, em 16.16). */
function larguraMp4(arquivo) {
  const b = fs.readFileSync(arquivo); let maior = 0
  for (let i = b.indexOf('tkhd'); i > 0; i = b.indexOf('tkhd', i + 4)) maior = Math.max(maior, b.readUInt32BE(i - 4 + b.readUInt32BE(i - 4) - 8) / 65536)
  return maior
}
/** Largura de um .webp nos três formatos. */
function larguraWebp(arquivo) {
  const b = fs.readFileSync(arquivo), tipo = b.toString('ascii', 12, 16)
  if (tipo === 'VP8X') return 1 + b.readUIntLE(24, 3)
  if (tipo === 'VP8L') return 1 + (b.readUInt16LE(21) & 0x3fff)
  return b.readUInt16LE(26) & 0x3fff
}
const itens = (fonte, nome) => [...fonte.matchAll(/data-nav-item=(?:"([^"]+)"|\{(\w+)\})/g)].map(m => m[1] ?? m[2]).filter(x => !nome || x === nome)

function confere(troca = {}) {
  const src = Object.fromEntries(Object.entries(F).map(([k, p]) => [k, troca[k] ?? read(p)]))
  const load = loader({}, Object.fromEntries(Object.entries(F).map(([k, p]) => [p, src[k]])))
  const c = load('lib/home/vitrineKineo'), { TEXTO_DA_VITRINE } = load('lib/home/vitrineTexto')
  const todos = [...c.FILMES, ...c.ORIGINAIS, ...c.DESENHOS]

  // 1. A lista: sem repetição, cada mídia existe, no tamanho real e nunca aumentada.
  assert.equal(new Set(todos.map(f => f.id + f.kind)).size, todos.length, 'filme repetido')
  assert.ok(c.FILMES.length >= 30 && c.ORIGINAIS.length === 3 && c.DESENHOS.length >= 11, 'a lista encolheu')
  for (const f of todos) {
    for (const v of [f.src, f.trecho]) assert.ok(fs.existsSync('public' + v) && larguraMp4('public' + v) >= (f.larga ? 1280 : 720), 'vídeo pequeno ou ausente: ' + v)
    assert.ok(larguraWebp('public' + f.poster) >= (f.larga ? 1280 : 720), 'capa pequena: ' + f.poster)
    for (const parte of c.capasDaVitrine(f).split(', ')) {
      const [url, w] = parte.split(' ')
      assert.equal(larguraWebp('public' + url), parseInt(w), 'capa com outra largura: ' + url)
    }
    assert.ok(f.kind === 'cartoon' ? f.character : f.idea, 'sem caminho para o editor: ' + f.id)
  }
  // 2. A parede: três fileiras de dez, sem repetir.
  assert.deepEqual(c.FILEIRAS_DA_VITRINE.map(l => l.length), [10, 10, 10])
  assert.equal(new Set(c.FILEIRAS_DA_VITRINE.flat()).size, 30, 'a parede repete filme')
  for (const id of c.FILEIRAS_DA_VITRINE.flat()) assert.ok(c.PAREDE_DA_VITRINE[id], 'a parede pede filme fora da lista: ' + id)
  // 3. Oito idiomas em cada frase própria, sem português.
  for (const [en, linha] of Object.entries(TEXTO_DA_VITRINE)) {
    assert.equal(linha.length, 8, 'falta idioma: ' + en)
    for (const t of linha) assert.ok(typeof t === 'string' && t.trim(), 'tradução vazia: ' + en)
  }
  // 4. A barra do topo tem os itens da home, na mesma ordem.
  const casa = read('app/KineoLanding.tsx'), barra = casa.slice(casa.indexOf('<nav aria-label="Main"'), casa.indexOf('</nav>', casa.indexOf('<nav aria-label="Main"')))
  const daqui = itens(src.topo)
  assert.ok(daqui.length >= 12, 'a barra perdeu item')
  for (const nome of new Set(daqui)) assert.ok(itens(barra, nome).length, 'item que a home não tem: ' + nome)
  for (const peca of ['NavCreditsBadge opensAccount', 'SiteSettingsMenu signedIn', 'CaixaDePresente0511', 'href="/login"', 'nav-toggle-input', 'aria-current']) assert.ok(src.topo.includes(peca), 'a barra perdeu: ' + peca)
  for (const peca of ['NavCreditsBadge opensAccount', 'CaixaDePresente0511', 'nav-toggle-input']) assert.ok(barra.includes(peca), 'a home mudou a barra: ' + peca)
  // 5. O que a busca lê e os caminhos para cada filme.
  for (const t of ["showcaseMetadata('en')", "description: 'AI clips, images and narrated films made with Kineo. Pick one and make your own in the same style.'", 'Real renders from the Kineo team', 'Clips, effects, images and narrated films. Tap one to make yours in the same style.', 'Films shared by their creators', "showcasePath('en', film.slug)", 'copy.consent', 'copy.intro', '?page=${page + 1}', 'getShowcaseFilms(page)', '<Vitrine signedIn={signedIn} />', '<TopoZero signedIn={signedIn}']) assert.ok(src.pagina.includes(t), 'a página perdeu: ' + t)
  for (const t of ['canonical:', "'x-default'", 'application/ld+json', 'buildShowcaseSchema(film, locale)', 'if (!film) notFound()']) assert.ok(src.filme.includes(t), 'a página do filme perdeu: ' + t)
  assert.ok(!/HomeMosaic/.test(src.pagina), 'a vitrine antiga voltou')
  // 6. Só toca o que está à vista, com limite; o caminho do editor é o da home; nenhum evento novo.
  for (const t of ['IntersectionObserver', '.slice(0, maximo)', "celular() ? 2 : 4", 'showcaseEditorHref(item.kind, signedIn', 'GALERIA_CLICK_EVENT', '!movimento || aberto', "aria-label={t('Close preview')}"]) assert.ok(src.tela.includes(t), 'a tela perdeu: ' + t)
  assert.deepEqual([...src.tela.matchAll(/trackEvent\(([^,]+),/g)].map(m => m[1]).filter(e => e !== 'GALERIA_CLICK_EVENT' && e !== "'home_preview_opened'"), [])
}
confere()
const contra = [
  ['catalogo', "FILEIRAS_DA_VITRINE: readonly (readonly string[])[] = [", "FILEIRAS_DA_VITRINE: readonly (readonly string[])[] = [ ['baleia'],"],
  ['catalogo', "cena('robo', 'Otto')", "cena('raposinha', 'Otto')"],
  ['pagina', "description: 'AI clips", "description: 'Clips"],
  ['pagina', "showcasePath('en', film.slug)", "showcasePath('en')"],
  ['pagina', '<TopoZero signedIn={signedIn}', '<TopoZero signedIn={false}'],
  ['topo', 'data-nav-item="pricing"', 'data-nav-item="plans"'],
  ['topo', '<NavCreditsBadge opensAccount />', '<NavCreditsBadge />'],
  ['filme', "'x-default'", "'x'"],
  ['filme', 'application/ld+json', 'application/json'],
  ['tela', '.slice(0, maximo)', ''],
  ['tela', "trackEvent('home_preview_opened'", "trackEvent('vitrine_opened'"],
  ['tela', '!movimento || aberto', 'aberto'],
]
for (const [qual, de, para] of contra) {
  const fonte = read(F[qual])
  assert.ok(fonte.includes(de), 'contraprova sem alvo: ' + de)
  assert.throws(() => confere({ [qual]: fonte.replaceAll(de, para) }), undefined, 'a contraprova passou: ' + de)
}
console.log(`made with kineo: ok, ${contra.length} contraprovas detectadas`)
