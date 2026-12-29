// Quem sai enquanto o filme é feito volta pela Library e nunca passa pela tela de filme pronto. O cartão do filme completo
// aparece ali, sempre depois do filme e do download, com a mesma regra daquela tela. Cada regra tem uma contraprova que precisa cair.
import { acervo } from './test-support/filmes-quarentena-2912.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const ts = require('typescript'), prontos = new Map()
require.cache[require.resolve('typescript')].exports = { ...ts, transpileModule(texto, opcoes) {
  const chave = opcoes.fileName + '\n' + texto
  if (!prontos.has(chave)) prontos.set(chave, ts.transpileModule(texto, opcoes))
  return prontos.get(chave)
} }
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const TELA = 'components/library/LibraryCinema0912.tsx', DADOS = 'lib/library/libraryEpisode2Server.ts', CSS = 'components/library/libraryA.css', PAGINA = 'app/(dashboard)/library/page.tsx', OFERTA = 'components/FilmReadyFullVersionUpsell.tsx', LEITURA = 'lib/library/readVisibleFilms.ts'
const base = Object.fromEntries([TELA, DADOS, CSS, PAGINA, OFERTA, LEITURA].map(p => [p, readFileSync(p, 'utf8').replace(/\r\n/g, '\n')]))
const id = n => '00000000-0000-4000-8000-0000000000' + String(n).padStart(2, '0')
const CARTAO = 'data-cartao-completo'
const filme = (n, mais = {}) => ({ id: id(n), title: 'Film number ' + n, topic: 'An idea about ' + n, video_url: `https://f.invalid/${n}.mp4`, thumbnail_url: null, status: 'completed',
  quality_mode: 'cinematic_ai', engine_used: null, duration: 15, created_at: '2026-12-20T10:00:00Z', cartoon: null, shelfStyle: 'Film', ...mais })

function monta(f, props, { aberta = false, conta = 'dono' } = {}) {
  const Link = ({ href, children, prefetch, ...resto }) => React.createElement('a', { href, ...resto }, children)
  const fontes = aberta ? { ...f, [TELA]: f[TELA].replace('[aberta, setAberta] = useState(false)', '[aberta, setAberta] = useState(true)') } : f
  const l = loader({ 'next/link': { __esModule: true, default: Link }, 'next/navigation': { useRouter: () => ({ refresh() {}, push() {} }), usePathname: () => '/library', useSearchParams: () => new URLSearchParams() },
    '@/components/AccountActorContext': { useAccountActor: () => conta },
    '@/components/FilmReadyFullVersionUpsell': { __esModule: true, default: p => React.createElement('div', { [CARTAO]: p.videoId, 'data-conta': p.actor, 'data-seg': p.freeFilmSeconds, 'data-uma': String(p.umaOferta) }) } }, fontes)
  return renderToStaticMarkup(React.createElement(l(TELA.slice(0, -4)).default, { ownerId: 'dono', episode2: null, films: [filme(1)], ...props }))
}
const vezes = html => html.split(CARTAO + '=').length - 1

async function dados(f, perfil, linhas, prova) {
  const l = loader({ './cartoonSeriesServer': { attachCartoonSeries: async () => {} }, './libraryShelfServer': { attachShelfStyles: async () => {} },
    './cartoonSequelServer': { readCartoonMemory: async () => linhas[0]?.desenho ? { character: 'Fynn' } : null }, './episodeLookServer': { settingsFromDelivery: () => undefined } }, f)
  const pedidos = []
  const de = tabela => {
    if (prova && tabela === 'videos') return prova.videos()
    let videos = linhas
    const q = { select(c) { pedidos.push([tabela, c]); return q }, eq: () => q, order: () => q, limit: () => q, in: () => q, gte: () => q,
      or(filtro) {
        assert.equal(tabela, 'videos')
        assert.equal(filtro, 'published_via.is.null,published_via.neq.quarantine')
        videos = linhas.filter(v => v.published_via !== 'quarantine')
        return q
      },
      maybeSingle: async () => ({ data: tabela === 'profiles' ? perfil : null, error: null }),
      then: (ok, erro) => Promise.resolve({ data: tabela === 'videos' ? videos : [], error: null }).then(ok, erro) }
    return q
  }
  return { ...await l(DADOS.slice(0, -3)).loadLibraryCinemaData({ from: de }, 'dono'), pedidos }
}
// O cartão real, montado de novo a cada troca entre a página e o filme aberto: a visita conta uma vez por filme.
function vistas(f, filmes) {
  const eventos = [], antes = globalThis.IntersectionObserver
  globalThis.IntersectionObserver = class { constructor(ver) { this.ver = ver } observe() { this.ver([{ isIntersecting: true, intersectionRatio: 1 }]) } disconnect() {} }
  try {
    const react = { ...React, useRef: v => ({ current: v ?? {} }), useEffect: faz => { faz() } }
    const Oferta = loader({ react, '@/lib/analytics': { trackEvent: (nome, m) => { eventos.push([nome, m?.video_id]) } },
      '@/components/growth/ContinuacaoDoFilme': { __esModule: true, default: () => null, useContinuacao: () => ({ state: 'none' }) }, '@/lib/growth/useWelcome20Deadline': { useWelcome20OfferLive: () => false },
      '@/components/InterfaceLanguage': { useInterfaceLanguage: () => 'en' }, '@/components/pricing/StudioCheckoutPlanStep1012': { useStudioCheckoutPlanStep: () => ({}) },
      '@/components/growth/useSameFilmQuote': { useSameFilmQuote: () => ({ region: 'US', currency: null, remaining: () => 0 }) } }, f)(OFERTA.slice(0, -4)).default
    for (const videoId of filmes) renderToStaticMarkup(React.createElement(Oferta, { videoId, actor: 'dono', umaOferta: true, freeFilmSeconds: 15 }))
  } finally { globalThis.IntersectionObserver = antes }
  return eventos.filter(e => e[0] === 'film15_full_offer_viewed').map(e => e[1])
}
const linha = (n, mais = {}) => ({ ...filme(n), render_id: 'r' + n, platform: null, ...mais })
const gratis = { plan: 'free', has_paid: false, video_credits: 5 }

for (const falha of [null, 'erro', 'demora', 'tudo']) {
  const pago = linha(1)
  const prova = acervo('dono', pago, falha)
  const resultado = await dados({}, { ...gratis, has_paid: true }, [pago], prova)
  assert.equal(resultado.loadError, falha === 'tudo')
  assert.deepEqual(resultado.films.map(v => [v.id, v.video_url]), falha === 'tudo' ? [] : [[pago.id, pago.video_url]])
  prova.conferir()
}

async function confere(f) {
  // Quem pode ver: a mesma regra da tela de filme pronto, sempre sobre o filme mais recente que ficou pronto.
  const para = async (perfil, linhas) => (await dados(f, perfil, linhas)).fullVersionFor ?? null
  assert.equal(await para(gratis, [linha(1), linha(2)]), id(1), 'conta que não paga, filme curto: o mais recente')
  assert.equal(await para(gratis, [linha(1, { published_via: 'quarantine' }), linha(2)]), id(2), 'filme em quarentena não recebe a oferta')
  assert.equal(await para(gratis, [linha(3, { status: 'processing', video_url: null }), linha(1)]), id(1), 'um filme em andamento não esconde o que já está pronto')
  assert.equal(await para({ ...gratis, plan: 'starter' }, [linha(1)]), null, 'assinante não vê')
  assert.equal(await para({ ...gratis, has_paid: true }, [linha(1)]), null, 'quem já pagou não vê')
  assert.equal(await para({ plan: 'free', video_credits: 5 }, [linha(1)]), null, 'pagamento desconhecido: não mostra')
  assert.equal(await para(null, [linha(1)]), null, 'perfil não lido: não mostra')
  assert.equal(await para(gratis, [linha(1, { duration: 35 })]), null, 'o filme já é do tamanho completo')
  assert.equal(await para(gratis, [linha(1, { desenho: true })]), null, 'cartoon tem o próprio caminho')
  assert.match(String((await dados(f, gratis, [linha(1)])).pedidos.find(p => p[0] === 'profiles')?.[1]), /\bhas_paid\b/, 'o perfil é lido com o pagamento')
  assert.match(f[PAGINA], /fullVersionFor=\{cinema\.fullVersionFor\}/, 'a página entrega a resposta à tela')

  // Fechada: o cartão vem depois do Watch e do download, antes do resto da Library.
  const um = monta(f, { fullVersionFor: id(1) })
  assert.equal(vezes(um), 1, 'um cartão só')
  assert.ok(um.includes(`${CARTAO}="${id(1)}" data-conta="dono" data-seg="15" data-uma="true"`), 'o cartão recebe o filme, a conta e a duração dela')
  assert.ok(um.indexOf('aria-label="Download"') > 0 && um.indexOf('aria-label="Download"') < um.indexOf(CARTAO), 'o download vem antes')
  assert.ok(um.indexOf('class="la-vai"') < um.indexOf(CARTAO) && um.indexOf('la-baralho') < um.indexOf(CARTAO), 'o filme vem antes')
  const palco = um.slice(um.indexOf('class="la-palco"'), um.indexOf('</section>', um.indexOf('class="la-palco"')))
  assert.ok(!palco.includes(CARTAO), 'fora do palco: não tapa o filme')
  const varios = monta(f, { films: [filme(1), filme(2), filme(3)], fullVersionFor: id(1) })
  assert.ok(vezes(varios) === 1 && varios.indexOf(CARTAO) < varios.indexOf('class="la-todos"'), 'com vários filmes, antes da parede')

  // Aberta: depois do vídeo e do download.
  const aberto = monta(f, { fullVersionFor: id(1) }, { aberta: true })
  const sala = aberto.slice(aberto.indexOf('data-la-sala'))
  assert.equal(vezes(sala), 1, 'na sala também')
  assert.equal(vezes(aberto), 1, 'com o filme aberto, o cartão da página sai: nunca dois ao mesmo tempo')
  assert.ok(sala.indexOf('<video') < sala.indexOf('>Download<') && sala.indexOf('>Download<') < sala.indexOf(CARTAO), 'vídeo, download e só então o cartão')

  assert.deepEqual(vistas(f, [id(1), id(1), id(2), id(1)]), [id(1), id(2)], 'uma vista por filme, mesmo abrindo e fechando')

  // Nunca para outra conta, outro filme ou sem resposta do servidor.
  for (const [nome, html] of [
    ['sem resposta', monta(f, {}, { aberta: true })],
    ['outro filme', monta(f, { films: [filme(2), filme(1)], fullVersionFor: id(1) }, { aberta: true })],
    ['outra conta', monta(f, { fullVersionFor: id(1) }, { aberta: true, conta: 'outra' })],
    ['filme sem arquivo', monta(f, { films: [filme(1, { video_url: null })], fullVersionFor: id(1) }, { aberta: true })],
    ['erro de leitura', monta(f, { fullVersionFor: id(1), loadError: true })],
  ]) assert.equal(vezes(html), 0, nome)
  assert.match(f[CSS], /\.la \.la-completo \{ position:relative; z-index:1; max-width:620px; \}/, 'o brilho do palco não passa por cima')
}

await confere(base)

const troca = (p, a, b) => { assert.ok(base[p].includes(a), 'contraprova sem alvo: ' + a.slice(0, 60)); return { ...base, [p]: base[p].replace(a, () => b) } }
const quebras = {
  // As duas barreiras: o filtro da consulta e o da linha. Só sem as duas o filme em quarentena aparece.
  'oferece filme em quarentena': { ...troca(DADOS, ".or('published_via.is.null,published_via.neq.quarantine')", ''), [LEITURA]: troca(LEITURA, "row.published_via !== 'quarantine'", 'true')[LEITURA] },
  'conta a mesma vista de novo': troca(OFERTA, '      ofertaVista.add(videoId)\n', ''),
  'dois cartões com o filme aberto': troca(TELA, '{!aberta && filmeCompleto}', '{filmeCompleto}'),
  'mostra a assinante': troca(DADOS, 'hasPaid: account?.has_paid', 'hasPaid: false'),
  'ignora o plano': troca(DADOS, 'plan: account?.plan', "plan: 'free'"),
  'não lê o pagamento': troca(DADOS, 'plan, has_paid, ', 'plan, '),
  'ignora a duração': troca(DADOS, 'seconds: latest.duration', 'seconds: 15'),
  'sai da página': troca(PAGINA, 'fullVersionFor={cinema.fullVersionFor}', ''),
  'qualquer conta': troca(TELA, 'const disponivel = own && ownerId', 'const disponivel = ownerId'),
  'qualquer filme': troca(TELA, '&& activeFilm.id === fullVersionFor', '&& fullVersionFor'),
  'some da Library fechada': troca(TELA, '{!aberta && filmeCompleto}', '{!aberta && null}'),
  'aparece com erro': troca(TELA, '!!disponivel && !loadError', '!!disponivel'),
  'some da sala': troca(TELA, "            {filmeCompleto}\n", ''),
  'antes do vídeo': (() => { const f = troca(TELA, "            {filmeCompleto}\n", ''); const alvo = '            <CinemaHero playRef'; assert.ok(f[TELA].includes(alvo)); return { ...f, [TELA]: f[TELA].replace(alvo, () => '            {filmeCompleto}\n' + alvo) } })(),
  'brilho por cima': troca(CSS, 'position:relative; z-index:1; max-width:620px', 'max-width:620px'),
}
for (const [nome, f] of Object.entries(quebras)) await assert.rejects(confere(f), undefined, 'a contraprova precisa cair: ' + nome)
console.log(`Library, filme completo: ok (${Object.keys(quebras).length} contraprovas)`)
