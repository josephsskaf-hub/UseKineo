// KINEO-SPRINT-V1V4-2026-08-31 (#3) — a pilula de "video pronto" ganha a
// terceira saida: o episodio 2 com o tema ja escrito.
//
// Le os arquivos como TEXTO. Nao roda React, nao chama rede, nao gasta credito.
import { readFileSync } from 'node:fs'

const card = readFileSync(new URL('../components/video/WaitingFilm3112.tsx', import.meta.url),'utf8')
const style = readFileSync(new URL('../components/video/waiting-film-3112.css', import.meta.url),'utf8')
const pill = readFileSync(new URL('../components/ActiveRenderPill.tsx', import.meta.url), 'utf8')
const series = readFileSync(new URL('../lib/seriesContinuation.ts', import.meta.url), 'utf8')
const active = readFileSync(new URL('../app/api/compose/active/route.ts', import.meta.url), 'utf8')

let ok = 0
const fails = []
function check(nome, cond) {
  if (cond) { ok++; console.log(`  ok  ${nome}`) }
  else { fails.push(nome); console.log(`  FALHOU  ${nome}`) }
}

console.log('\n== lib/seriesContinuation.ts ==')
check('fonte render_pill existe no union', /\|\s*'render_pill'/.test(series))
check('fontes antigas preservadas', ["'done_screen'","'history_milestone'","'studio_milestone'","'library_video_card'"].every((f) => series.includes(f)))
check('helper de href continua unico', (series.match(/export function buildSeriesContinuationHref/g) || []).length === 1)

console.log('\n== app/api/compose/active/route.ts ==')
check('select passou a ler topic', /select\('id, video_url, thumbnail_url, title, topic, render_id, created_at, quality_mode, duration'\)/.test(active))
check('resposta completed devolve series_seed', /series_seed:\s*seriesSeedFrom\(recentVideo\.title, recentVideo\.topic\)/.test(active))
check('helper seriesSeedFrom definido', /function seriesSeedFrom\(title: unknown, topic: unknown\)/.test(active))
check('topic multilinha e recusado (roteiro inteiro nao vira tema)', /rawTopic\.includes\('\\n'\)\)\s*return null/.test(active))
check('semente tem teto de 180 caracteres', /slice\(0, 180\)/.test(active) && /length > 180\) return null/.test(active))
check('nada de escrita nesta rota (segue so leitura)', !/\.insert\(|\.update\(|\.delete\(/.test(active))
check('title continua na resposta (nada foi removido)', /title:\s*typeof recentVideo\.title === 'string'/.test(active))

console.log('\n== components/ActiveRenderPill.tsx ==')
// UX L2d 05/09: direct-call/import anchors follow the review adapter now.
// Writer remains canonical. Actual handlers, both JSX callers, storage denial
// and Studio round trip run in test-ready-notice-studio-review.mjs.
check('importa o adaptador de revisao', /import \{ buildStudioSeriesReviewHref \} from '@\/lib\/navigation\/studioSeriesReview'/.test(pill))
check('probe completed carrega seriesSeed', /state: 'completed'; videoId: string \| null; title: string \| null; seriesSeed: string \| null/.test(pill))
check('seriesSeed cai no title quando o servidor nao mandar semente', /series_seed[\s\S]{0,400}?data\.title/.test(pill))
check('handleNextEpisode existe', pill.includes('function handleNextEpisode(seed: string)'))
check('mede com series_continue_clicked', /trackEvent\('series_continue_clicked'/.test(pill))
check('fonte declarada e render_pill', /source: 'render_pill'/.test(pill))
check('navega pelo adaptador', pill.includes("router.push(buildStudioSeriesReviewHref(seed, 'render_pill'))"))
check('escolher o episodio 2 dispensa o aviso do anterior', /handleNextEpisode[^]{0,600}dispensarAvisos\(owner, \[film\]\)/.test(pill))
// RODADA #9 (2026-09-03) — esta prova estava VERMELHA em origin/main desde a
// #15 (a fila global entrou na condicao do cartao) e nao era o produto: o
// cartao vertical continua exigindo video PRONTO; o que mudou foi ele passar a
// aparecer tambem quando ha ideia guardada sem semente de serie. A invariante
// que importa (nunca durante um render) segue cobrada na linha de baixo.
check('cartao so aparece com video pronto',
  /probe\?\.state === 'completed' && probe.url[^]{0,250}const cartao = <WaitingFilm/.test(pill) && card.includes('films.length === 1 && actions?.(film)'))
check('estado rendering nao ganhou botao de episodio', !/isRendering[\s\S]{0,200}Next episode/.test(pill))
check('Watch abre o filme', card.includes('onClick={play}') && card.includes('requestedPlay: true'))
check('dismiss preservado no cartao novo', card.includes("aria-label={t('Close')} onClick={close}"))
check('alvo de toque >= 44px nos botões', /waiting-actions button[^}]*min-height:44px/.test(style) && /waiting-close,.waiting-watch[^}]*min-height:44px/.test(style))
check('cartao cabe no telefone', style.includes('@media(max-width:640px)') && style.includes('grid-template-columns:53px minmax(0,1fr) 44px'))
check('pilula original continua existindo para os outros estados', /Rendering… \$\{formatElapsedShort/.test(pill))
// Os checks abaixo olham o CODIGO, nao os comentarios: este arquivo e todo
// comentado em portugues por decisao de casa, e um comentario citando
// "compose/status" nao e uma chamada a compose/status.
const pillCode = pill
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .split('\n')
  .filter((line) => !line.trim().startsWith('//'))
  .join('\n')
check('nada de preco, plano, credito ou checkout neste componente', !/(price|pricing|plan|credit|checkout|upgrade)/i.test(pillCode))
check('continua sem poller proprio (nao chama compose/status)', !/compose\/status/.test(pillCode))
check('texto do cartao esta em ingles', ['Your film is ready', 'Watch', 'Next episode'].every((t) => (pillCode + card).includes(t)))
check('nenhum texto em portugues visivel ao cliente', !/(Seu v[ií]deo|Pr[oó]ximo epis[oó]dio|Assistir)/.test(pillCode))

console.log(`\n${ok} verificacoes ok, ${fails.length} falhas`)
if (fails.length) { fails.forEach((f) => console.log(`  - ${f}`)); process.exit(1) }
