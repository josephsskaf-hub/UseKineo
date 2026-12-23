// A Library redesenhada: o filme mais recente no palco, a parede logo abaixo, uma linha de filtros e a sala do filme aberto.
// Monta a tela de verdade, sem rede e sem navegador. Cada regra tem uma contraprova que precisa cair.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
// A tela é montada dezenas de vezes com os mesmos arquivos: cada texto só se traduz para JS uma vez.
const ts = require('typescript'), prontos = new Map()
require.cache[require.resolve('typescript')].exports = { ...ts, transpileModule(texto, opcoes) {
  const chave = opcoes.fileName + '\n' + texto
  if (!prontos.has(chave)) prontos.set(chave, ts.transpileModule(texto, opcoes))
  return prontos.get(chave)
} }
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const P = 'components/library/'
const TELA = P + 'LibraryCinema0912.tsx', CSS = P + 'libraryA.css', SALA = P + 'SalaDoFilme.tsx', MACO = P + 'Baralho.tsx', NOME = 'lib/library/filmName2312.ts'
const LINGUAS = { es: 'mais/es', de: 'mais/de', fr: 'mais/fr', it: 'mais/it', ru: 'mais/ru', nl: 'mais/nl', pl: 'mais/pl', he: 'he' }
const ler = p => readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const base = Object.fromEntries([TELA, CSS, SALA, MACO, NOME, ...Object.values(LINGUAS).map(l => `lib/ui/interface/${l}.ts`)].map(p => [p, ler(p)]))

const id = n => '00000000-0000-4000-8000-0000000000' + String(n).padStart(2, '0')
const filme = (n, mais = {}) => ({ id: id(n), title: 'Film number ' + n, topic: 'An idea about ' + n, video_url: `https://f.invalid/${n}.mp4`, thumbnail_url: `https://f.invalid/${n}.webp`, status: 'completed',
  quality_mode: 'cinematic_ai', engine_used: null, duration: 15, created_at: '2026-12-20T10:00:00Z', cartoon: null, shelfStyle: 'Film', ...mais })
const lista = (n, mais = () => ({})) => Array.from({ length: n }, (_, i) => filme(i + 1, mais(i + 1)))
const vezes = (texto, trecho) => texto.split(trecho).length - 1

function monta(f, films, aberta = false) {
  const Link = ({ href, children, prefetch, ...resto }) => React.createElement('a', { href, ...resto }, children)
  const fontes = aberta ? { ...f, [TELA]: f[TELA].replace('[aberta, setAberta] = useState(false)', '[aberta, setAberta] = useState(true)') } : f
  const l = loader({ 'next/link': { __esModule: true, default: Link }, 'next/navigation': { useRouter: () => ({ refresh() {}, push() {} }), usePathname: () => '/library', useSearchParams: () => new URLSearchParams() },
    '@/components/AccountActorContext': { useAccountActor: () => 'dono' } }, fontes)
  return renderToStaticMarkup(React.createElement(l(TELA.slice(0, -4)).default, { ownerId: 'dono', episode2: null, films }))
}

function confere(f) {
  const css = f[CSS], l = loader({}, f)

  // O nome de verdade: nunca "Your film", nem o pedido, nem o roteiro inteiro.
  const { nomeDoFilme, NOME_MAXIMO } = l(NOME.slice(0, -3))
  for (const [title, topic, quer] of [
    ['The whale', 'x', 'The whale'],
    ['Your film', 'A lighthouse blinks over an empty sea. Nobody lit it.', 'A lighthouse blinks over an empty sea'],
    ['Untitled', 'Create a video about the last train home', 'The last train home'],
    ['Your film', null, ''], ['', '', ''], ['Short story', null, 'Short story'], ['My cartoon 2', null, 'My cartoon 2'],
  ]) assert.equal(nomeDoFilme({ title, topic }), quer, 'nome de ' + JSON.stringify(title))
  const longo = nomeDoFilme({ title: 'Your film', topic: 'word '.repeat(60) })
  assert.ok(longo.length <= NOME_MAXIMO + 1 && longo.endsWith('…'), 'nome longo para numa palavra')
  assert.doesNotMatch(monta(f, [filme(1, { title: 'Your film', topic: null })]), />Your film</, 'sem texto nenhum, diz Untitled film')

  // O palco: o mais recente, grande, um botão principal e nenhum rótulo de ficha.
  const cheia = monta(f, lista(30, n => n === 7 ? { shelfStyle: 'Cartoon' } : {}))
  const palco = cheia.slice(cheia.indexOf('class="la-palco"'), cheia.indexOf('class="la-todos"'))
  assert.match(palco, /<h2[^>]*>Film number 1<\/h2>/, 'o palco abre no filme mais recente')
  assert.match(palco, /class="la-vai"><svg[\s\S]*?<\/svg>Watch<\/button>/)
  assert.equal(vezes(palco, 'la-folha'), 5, 'os cinco últimos em profundidade')
  assert.doesNotMatch(palco, /Seedance|Gemini|\d+s\b|Dec 20|Ready|Audio/, 'nenhuma ficha técnica no palco')
  assert.doesNotMatch(cheia, />Ready|Ready \(|All styles/, '"Ready" e o segundo grupo de filtros saíram')

  // A parede vem antes do convite, e o convite não abre em cima.
  assert.ok(cheia.indexOf('la-palco') < cheia.indexOf('la-grade') && cheia.indexOf('la-grade') < cheia.indexOf('What happens next?'), 'primeiro os filmes, depois a continuação')
  assert.equal(vezes(cheia.slice(0, cheia.indexOf('la-convite')), '<article'), 12, 'o convite entra depois da décima segunda carta')
  assert.ok(!cheia.includes('data-la-sala'), 'a sala não abre sozinha')

  // Filtros: uma linha, só o que a conta tem.
  const grupo = h => { const g = h.slice(h.indexOf('class="la-grupos"')); return h.includes('class="la-grupos"') ? [...g.slice(0, g.indexOf('</div>')).matchAll(/>([^<]+)<\/button>/g)].map(m => m[1]) : [] }
  assert.deepEqual(grupo(cheia), ['All', 'Films', 'Cartoons'])
  assert.deepEqual(grupo(monta(f, lista(9))), [], 'só filmes: nada para filtrar')
  assert.equal(vezes(cheia, 'class="la-filtros"'), 1)
  assert.doesNotMatch(cheia, /type="search"/, 'a busca abre pelo ícone')

  // A carta: imagem limpa, nome e ••• embaixo.
  const carta = cheia.slice(cheia.indexOf('<article'), cheia.indexOf('</article>'))
  assert.ok(carta.indexOf('la-mais') > carta.indexOf('la-pe') && carta.indexOf('la-pe') > carta.indexOf('la-abrir"'), 'o ••• fica fora da imagem')
  assert.doesNotMatch(css.match(/\.la \.la-mais \{[^}]*\}/)[0], /position:absolute/)
  assert.doesNotMatch(carta, /Seedance|15s/, 'a ficha só aparece no menu')

  // Conta pequena
  const tres = monta(f, lista(3))
  assert.match(tres, /class="la-novo"/, 'com poucos filmes, criar é a próxima carta')
  assert.doesNotMatch(tres, /la-ferramentas/, 'sem busca nem ordem para três filmes')
  const um = monta(f, [filme(1)])
  assert.doesNotMatch(um, /class="la-todos"/)
  assert.match(um, /What happens next\?/)

  // A sala: Details fechado, fecha pelo voltar do aparelho.
  const sala = monta(f, lista(8, n => n < 3 ? { title: 'The red fox crosses the frozen river ' + n, topic: null } : {}), true).split('data-la-sala')[1]
  assert.match(sala, /aria-label="Close player"/)
  assert.match(sala, /<details class="la-ficha"><summary>Details/)
  assert.ok(sala.includes('Similar stories'), 'histórias parecidas continuam')
  assert.match(f[SALA], /history\.pushState/)
  assert.match(f[SALA], /addEventListener\('popstate', voltou\)/)
  assert.match(f[SALA], /e\.key === 'Escape' && livre\.current/)

  // Desenho: a ação tem cor fixa e a luz segue o filme; nada sublinhado, serifado nem oval.
  assert.match(css, /--acao:#f3b66a/)
  assert.match(css.match(/\.la \.la-vai \{[^}]*\}/)[0], /background:var\(--acao\)/)
  assert.match(f[TELA], /'--luz': luz/)
  assert.doesNotMatch(css, /text-decoration:underline|Georgia|Times|font-family:[^;}]*serif/i)
  assert.match(f[MACO], /viva=\{vivo && naFrente\}/, 'só o da frente se mexe')

  assert.match(f[TELA], /function fecharSala\(\) \{\n    setAberta\(false\)\n    setTocando\(false\)/, 'fechar tocando não prende as cartas paradas')
  assert.match(f[SALA], /return \(\) => \{ window\.clearTimeout\(reserva\.current\)/, 'a reserva de fechar não fecha o próximo filme')

  for (const [lingua, arquivo] of Object.entries(LINGUAS)) assert.ok(l('lib/ui/interface/' + arquivo).DICT.Details, lingua + ': Details')
}

confere(base)
const provas = [
  ['título genérico no palco', NOME, 'if (!nomeGenerico(titulo) &&', 'if ('],
  ['nome sem limite', NOME, 'if (frase.length <= NOME_MAXIMO) return frase', 'return frase'],
  ['ficha no palco', TELA, '<h2 dir="auto" translate="no">{nome}</h2>', '<h2 dir="auto" translate="no">{nome}</h2><p>{detalhesDe(activeFilm)}</p>'],
  ['convite antes dos filmes', TELA, '              {filmesNaTela.slice(0, LIBRARY_LOTE / 2).map(carta)}\n', ''],
  ['a sala abre sozinha', TELA, '{aberta && activeFilm && (', '{activeFilm && ('],
  ['filtro sem filme', TELA, '{filtros.length > 1 && <div className="la-grupos"', '{<div className="la-grupos"'],
  ['criar some na conta pequena', TELA, '{poucos && semFiltro && criar}', ''],
  ['voltar sai da Library', SALA, "window.addEventListener('popstate', voltou)", ''],
  ['Escape rouba a tecla da partilha', SALA, "e.key === 'Escape' && livre.current", "e.key === 'Escape'"],
  ['todas as folhas tocam', MACO, 'viva={vivo && naFrente}', 'viva={vivo}'],
  ['••• de volta à imagem', CSS, '.la .la-mais { position:relative;', '.la .la-mais { position:absolute;'],
  ['cartas presas depois de fechar', TELA, '    setTocando(false)\n    setSelectedId', '    setSelectedId'],
  ['o filme seguinte se fecha sozinho', SALA, 'window.clearTimeout(reserva.current); ', ''],
  ['nome dado pela pessoa some', NOME, "SEM_NOME.test(titulo) ? '' : titulo.slice(0, NOME_MAXIMO)", "''"],
  ['Details sem tradução', 'lib/ui/interface/he.ts', "  'Details': 'פרטים',\n", ''],
]
for (const [nome, arquivo, de, para] of provas) {
  assert.ok(base[arquivo].includes(de), 'contraprova sem âncora: ' + nome)
  assert.throws(() => confere({ ...base, [arquivo]: base[arquivo].replace(de, () => para) }), assert.AssertionError, 'passou despercebido: ' + nome)
}
console.log(`PASS library redesenhada · ${provas.length}/${provas.length} contraprovas`)
