// A Library no modelo A. Monta a tela de verdade (sem rede e sem navegador) e confere a lista de tudo o que ela já fazia:
// o desenho pode mudar, nenhuma função some. Cada regra tem uma contraprova que precisa cair.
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
const TELA = P + 'LibraryCinema0912.tsx', CSS = P + 'libraryA.css', SALA = P + 'SalaDoFilme.tsx', VIVA = P + 'cartaViva.tsx', ANDA = P + 'FilmesEmAndamento.tsx', VAZIA = P + 'LibraryVazia.tsx', MENU = 'components/fluxoA/Palco.tsx'
const NOVAS = ['started just now', 'started {1} min ago', 'Create your first cartoon']
const LINGUAS = { es: 'mais/es', de: 'mais/de', fr: 'mais/fr', it: 'mais/it', ru: 'mais/ru', nl: 'mais/nl', pl: 'mais/pl', he: 'he' }
const ler = p => readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const base = Object.fromEntries([TELA, CSS, SALA, VIVA, ANDA, VAZIA, MENU, ...Object.values(LINGUAS).map(l => `lib/ui/interface/${l}.ts`)].map(p => [p, ler(p)]))

const id = n => '00000000-0000-4000-8000-0000000000' + String(n).padStart(2, '0')
const filme = (n, mais = {}) => ({ id: id(n), title: 'Film number ' + n, topic: 'An idea about ' + n, video_url: `https://f.invalid/${n}.mp4`, thumbnail_url: `https://f.invalid/${n}.webp`, status: 'completed',
  quality_mode: 'cinematic_ai', engine_used: null, duration: 15, created_at: '2026-12-20T10:00:00Z', cartoon: null, shelfStyle: 'Film', ...mais })
const ep2 = (mais = {}) => ({ parentVideoId: id(1), parentTitle: 'Film number 1', parentThumbnailUrl: null, parentVideoUrl: null, parentEngineLabel: 'Seedance', parentQualityMode: 'cinematic_ai', parentDuration: 15,
  episodeNumber: 2, source: 'next_episode_written', episodeTitle: 'The Second Night', scriptPreview: 'She opens the door again.', fullScript: 'She opens the door again. '.repeat(12), words: 60, balance: 500, estimatedCost: 1, ...mais })

// `aberta` monta a tela com o filme já aberto na sala: é o mesmo estado que o toque liga.
function monta(fontes, props, aberta = false) {
  if (aberta) fontes = { ...fontes, [TELA]: fontes[TELA].replace('[aberta, setAberta] = useState(false)', '[aberta, setAberta] = useState(true)') }
  const Link = ({ href, children, prefetch, ...resto }) => React.createElement('a', { href, ...resto }, children)
  const l = loader({ 'next/link': { __esModule: true, default: Link }, 'next/navigation': { useRouter: () => ({ refresh() {}, push() {} }), usePathname: () => '/library', useSearchParams: () => new URLSearchParams() },
    '@/components/AccountActorContext': { useAccountActor: () => 'dono' } }, fontes)
  return { l, html: props && renderToStaticMarkup(React.createElement(l(TELA.slice(0, -4)).default, { ownerId: 'dono', episode2: null, ...props })) }
}
const vezes = (texto, trecho) => texto.split(trecho).length - 1

function confere(f) {
  const tela = f[TELA], css = f[CSS]
  const trinta = { films: Array.from({ length: 30 }, (_, i) => filme(i + 1, i === 4 ? { status: 'failed', video_url: null } : i === 5 ? { enhanced_url: 'https://f.invalid/hd.mp4' } : i === 6 ? { shelfStyle: 'Cartoon' } : {})), episode2: ep2() }
  const cheia = monta(f, trinta).html, inteira = monta(f, trinta, true).html, sala = inteira.slice(inteira.indexOf('data-la-sala'))

  // Barra e cabeçalho
  assert.match(cheia, /<a[^>]*href="\/library"[^>]*aria-current="page"[^>]*>Library/, 'Library acesa na barra do fluxo')
  for (const [href, nome] of [['/create/film', 'Films'], ['/create/cartoon', 'Cartoons']]) assert.match(cheia, new RegExp(`<a href="${href}"[^>]*>${nome}</a>`), 'a barra leva a ' + nome)
  assert.match(cheia, /<h1 class="la-leitor">Library<\/h1>/)
  assert.match(cheia, /<h2>Your films <span>30<\/span><\/h2>/, 'quantos filmes')
  assert.match(cheia, /<a href="\/create\/film" class="la-vidro"[^>]*><span aria-hidden="true">\+<\/span> Create<\/a>/, 'criar')

  // O filme aberto
  assert.ok(inteira.includes('data-la-sala'), 'tocar num filme abre a sala')
  for (const nome of ['Watch film', 'Download', 'Share', 'Remake']) assert.match(sala.slice(sala.indexOf('kc-actions'), sala.indexOf('la-ficha')), new RegExp('>' + nome + '<'), nome + ' no filme aberto')
  assert.match(sala, /klib0912-stage-video"[^>]*preload="none"|preload="none"[^>]*klib0912-stage-video/, 'o filme grande só baixa ao tocar')
  assert.match(sala, /<details class="la-ficha"><summary>Details<\/summary><p>Seedance[^<]*· 15s[^<]*· Dec 20<\/p>/, 'motor real, duração e data, só em Details')
  assert.match(sala, /Original idea/)
  assert.doesNotMatch(sala, /What happens next\?/, 'o próximo episódio já tem roteiro, sem segunda sugestão')
  const semRoteiro = monta(f, { films: trinta.films, episode2: null }, true).html
  assert.match(semRoteiro, /What happens next\?/, 'as três continuações sem roteiro pronto')
  assert.match(semRoteiro, /Write my own/)

  // Próximo episódio
  for (const [onde, html] of [['parede', cheia], ['sala', sala]]) {
    const e = html.slice(html.indexOf('data-ep2-hero'), html.indexOf('What happens next?', html.indexOf('data-ep2-hero')))
    for (const texto of ['Your next script is ready', 'The Second Night', 'Read script', 'Continue this story']) assert.ok(e.includes(texto), onde + ', próximo episódio: ' + texto)
  }
  assert.ok(cheia.includes('Previous film'))
  assert.equal(vezes(cheia, 'class="la-vai"'), 1, 'um botão aceso por tela')
  const semSaldo = monta(f, { films: [filme(1)], episode2: ep2({ balance: 0, estimatedCost: 40 }) }).html
  assert.match(semSaldo, /href="\/pricing\?intent_campaign=library_episode2_upgrade[^"]*"/, 'sem saldo, vai aos planos')

  // A grade
  assert.equal(vezes(cheia, '<article'), 24, '24 cartas por vez')
  assert.match(cheia, /Show more \(6\)/)
  const grade = cheia.slice(cheia.indexOf('la-grade'))
  assert.equal(vezes(grade, '<video'), 0, 'na grade só há capas até uma carta tocar')
  assert.equal(vezes(grade, 'loading="lazy"'), 24)
  for (const nome of ['More: Film number 2', 'Play Film number 2']) assert.ok(grade.includes(`aria-label="${nome}"`), nome)
  assert.match(grade, /aria-label="Film number 5 · Failed"/, 'falha dita na carta')
  for (const nome of ['>All<', '>Films<', '>Cartoons<', 'Newest', 'Search your films']) assert.ok(cheia.includes(nome), 'filtro: ' + nome)
  const um = monta(f, { films: [filme(1)] }).html
  assert.doesNotMatch(um, /la-grade/, 'um filme só não precisa de grade')
  assert.match(um, /href="\/create\/film" class="la-vidro"[^>]*><span aria-hidden="true">\+<\/span> Create/, 'com um filme, criar fica ao lado')

  // Falha, erro e primeiro dia
  const falhou = monta(f, { films: [filme(1, { status: 'failed', video_url: null })] }).html
  assert.match(falhou, /<p class="la-suave" role="status">Failed<\/p>/)
  assert.match(falhou, />Try again<\/button>/, 'filme que falhou oferece tentar de novo')
  assert.doesNotMatch(falhou, />Download<|aria-label="Download"/, 'sem arquivo, sem download')
  const erro = monta(f, { films: [], loadError: true }).html
  assert.match(erro, /role="alert"[^>]*><p>Could not load your library/)
  assert.match(erro, />Reload</)
  assert.doesNotMatch(erro, /la-vazia/, 'erro de leitura não vira Library vazia')
  const vazia = monta(f, { films: [] }).html
  assert.match(vazia, /<a href="\/create\/film" class="la-vai">Create your first film/)
  assert.match(vazia, /<a href="\/create\/cartoon" class="la-vidro">Create your first cartoon/)
  assert.equal(vezes(vazia, 'class="la-vai"'), 1)

  // Em andamento: a etapa e a hora são as da sonda, sem porcentagem
  const { l } = monta(f), anda = l(ANDA.slice(0, -4))
  assert.equal(anda.lerEmAndamento({ films: [], degraded: true }), null, 'sonda falha não apaga o que se sabe')
  assert.equal(anda.lerEmAndamento({ films: [{ id: 'a', started_at: 'x', stage: 'final_cut' }, { id: 3 }] }).length, 1)
  const faz = stage => renderToStaticMarkup(React.createElement(anda.default, { filmes: [{ id: 'a', stage, started_at: new Date(Date.now() - 3 * 60_000 - 5_000).toISOString() }] }))
  assert.match(faz('scenes'), /<strong role="status">Filming<\/strong><span>started 3 min ago/)
  assert.match(faz('final_cut'), /Putting your final film together/)
  assert.equal(vezes(faz('scenes'), 'data-foi'), 1)
  assert.equal(vezes(faz('final_cut'), 'data-foi'), 2)
  assert.doesNotMatch(faz('scenes'), /%/)
  assert.equal(renderToStaticMarkup(React.createElement(anda.default, { filmes: [] })), '')
  assert.match(f[ANDA], /if \(\(!lidos \|\| antes\.length\) && !document\.hidden\) timer = setTimeout\(ler, DE_NOVO_MS\)/, 'repete após falha ou com filme em andamento')
  assert.match(tela, /<FilmesEmAndamento filmes=\{emAndamento\} \/>/)

  // O que só acontece no clique continua ligado
  for (const [trecho, oQue] of [
    ['toggleFavorite(film.id)', 'favoritar'], ['stars.retry', 'favorito que não salvou'], ['handleDownload(film)', 'baixar pela carta'], ['handleShare(film)', 'partilhar pela carta'], ['refazer(film)', 'refazer pela carta'],
    ['<ShareMenu0912', 'menu de partilhar'], ['<CartoonSequel', 'próximo episódio do cartoon'], ["t('Episodes in this series')", 'episódios da série'], ["t('Similar stories')", 'histórias parecidas'],
    ["t('Could not load the episode settings.')", 'nova tentativa dos ajustes'], ["t('Allow storage to edit this idea.')", 'aviso de armazenamento'], ["t('Could not open or save this draft.')", 'aviso do rascunho'],
    ['<FilmNextSteps', 'a chave dos próximos passos'], ["t('No matching films.')", 'filtro sem resultado'], ["t('Reset filters')", 'limpar filtros'], ["t('Original title')", 'título inteiro'], ["'HD'", 'selo HD'],
    ['needsLibraryRefresh(', 'filme novo entra sozinho'], ['LIBRARY_LOTE)', 'mais filmes ao rolar'],
  ]) assert.ok(tela.includes(trecho), 'sumiu: ' + oQue)
  for (const evento of ["action: 'select'", "action: 'download'", "action: 'share'", "action: 'remake'", 'trackEvent(NEXT_STEP_SHOWN', 'trackEvent(NEXT_STEP_CLICKED', 'trackEvent(LIBRARY_EP2_HERO_SHOWN_EVENT', 'trackEvent(LIBRARY_EP2_HERO_CLICKED_EVENT', "placement: 'header'"]) assert.ok(tela.includes(evento), 'medição: ' + evento)
  assert.match(f[VAZIA], /'library_create_clicked', \{ tab: 'videos', video_count: 0, placement: 'empty'/)
  assert.doesNotMatch(tela + f[VAZIA] + f[ANDA] + f[VIVA], /US\$|R\$|\$\d|€|£|debit|checkout/i, 'nem preço escrito nem cobrança nesta tela')

  // Uma carta por vez, com movimento permitido
  assert.match(f[VIVA], /const move = useMovimento\(\) && livre/)
  assert.match(f[VIVA], /return \{ viva: move \? viva : null/)
  assert.match(f[VIVA], /const monta = Boolean\(src\) && \(viva \|\| \(!capa && perto\)\)/)
  assert.match(tela, /viva=\{viva === film\.id\}/)
  assert.match(tela, /!aberta && !tocando && !menuId && !shareId\)/, 'com um filme aberto, as cartas param')
  const { formatoDe } = l(VIVA.slice(0, -4))
  assert.deepEqual([formatoDe(1080, 1920), formatoDe(1920, 1080), formatoDe(1080, 1080), formatoDe(0, 0)], ['pe', 'deitado', 'quadrado', 'pe'])

  // Desenho: vira para o hebraico, nada miúdo, toque de 44 px, movimento reduzido
  assert.doesNotMatch(css, /(^|[\s;{])((margin|padding|border)-(left|right)|left|right)\s*:|text-align:(left|right)/, 'nada preso a um lado')
  for (const [, px] of css.matchAll(/(?:font-size:|font:[^;{}]*?\s)(\d+(?:\.\d+)?)px/g)) assert.ok(Number(px) >= 13, 'letra menor que 13 px')
  assert.match(css, /\.la \.la-mais \{[^}]*width:44px; height:44px/)
  assert.match(css, /\.la-filtros button \{ min-height:44px/)
  assert.match(css, /@media \(prefers-reduced-motion:reduce\) \{\n  \.la \*[^}]*animation:none!important; transition-property:opacity!important/)
  assert.match(css, /max-width:860px\) \{[\s\S]*\.la-grade \{ grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/)

  for (const [lingua, arquivo] of Object.entries(LINGUAS)) {
    const { DICT } = l('lib/ui/interface/' + arquivo)
    for (const frase of NOVAS) assert.ok(DICT[frase] && DICT[frase] !== frase, `${lingua}: ${frase}`)
    assert.match(DICT['started {1} min ago'], /\{1\}/, lingua + ' guarda o número')
  }
}

confere(base)
const provas = [
  ['Library apagada na barra', MENU, "aria-current={produto === 'library' ? 'page' : undefined}", ''],
  ['some o Remake do filme aberto', TELA, '{!cartoon && !hideFilmActions && refazer(activeFilm)}', ''],
  ['some o próximo episódio', TELA, 'if (!episode2 || !ep2Model) return null', 'return null'],
  ['dois botões acesos', TELA, "className={poucos && films.length > 1 ? 'la-novo' : 'la-vidro'}", 'className="la-vai"'],
  ['o filme grande baixa ao abrir a tela', TELA, "preload={activeFilm.thumbnail_url ? 'none' : 'metadata'}", 'preload="auto"'],
  ['todas as cartas de uma vez', TELA, 'const LIBRARY_LOTE = 24', 'const LIBRARY_LOTE = 1000'],
  ['vídeo em toda carta', VIVA, 'const monta = Boolean(src) && (viva || (!capa && perto))', 'const monta = Boolean(src)'],
  ['cartas tocam por cima do filme', TELA, '!aberta && !tocando && !menuId && !shareId)', 'true)'],
  ['toca com movimento reduzido', VIVA, 'useMovimento() && livre', 'livre'],
  ['erro vira Library vazia', TELA, '{!loadError && films.length === 0 && <LibraryVazia', '{films.length === 0 && <LibraryVazia'],
  ['primeiro dia sem Cartoons', VAZIA, 'href="/create/cartoon"', 'href="/create/film"'],
  ['etapa inventada', ANDA, "f.stage === 'final_cut' ? 'Putting", "f.stage ? 'Putting"],
  ['sonda falha apaga o andamento', ANDA, '!r || r.degraded || ', '!r || '],
  ['sem medir o Remake da carta', TELA, "{ action: 'remake', video_id: f.id }", "{ action: 'x', video_id: f.id }"],
  ['desenho preso à esquerda', CSS, 'margin-inline-end:-10px', 'margin-right:-10px'],
  ['toque pequeno', CSS, 'place-items:center; width:44px; height:44px; margin-block-start', 'place-items:center; width:30px; height:30px; margin-block-start'],
  ['hebraico sem o número', 'lib/ui/interface/he.ts', "'התחיל לפני {1} דק׳'", "'התחיל'"],
]
for (const [nome, arquivo, de, para] of provas) {
  assert.ok(base[arquivo].includes(de), 'contraprova sem âncora: ' + nome)
  assert.throws(() => confere({ ...base, [arquivo]: base[arquivo].replace(de, () => para) }), assert.AssertionError, 'passou despercebido: ' + nome)
}
console.log(`PASS library modelo A · lista de funções inteira · ${provas.length}/${provas.length} contraprovas`)
