// KINEO-SPRINT-V1V4-2026-08-31 (#4) — prova o botao de episodio 2 no cartaz
// "seu video ficou pronto enquanto voce estava fora", o unico que pega a
// pessoa na VOLTA depois do video 1 (160 pessoas em 30 dias).
import { readFileSync } from 'node:fs'

const gc = readFileSync(new URL('../app/(dashboard)/generate/GenerateClient.tsx', import.meta.url), 'utf8')
const sc = readFileSync(new URL('../lib/seriesContinuation.ts', import.meta.url), 'utf8')

let ok = 0, fail = 0
const check = (nome, cond) => { if (cond) { ok++ } else { fail++; console.error('  ✗ ' + nome) } }

// ── a fonte nova existe e e do tipo certo ────────────────────────────────
check('fonte returning_ready_banner no union', /\|\s*'returning_ready_banner'/.test(sc))
check('fonte documentada com o numero das 160 pessoas', /160\s*\n?\s*\/\/\s*pessoas|160/.test(sc))
check('helper de prompt de serie intacto', sc.includes('buildSeriesContinuationPrompt'))
check('helper de href de serie intacto', sc.includes('buildSeriesContinuationHref'))

const bloco = readFileSync(new URL('../components/video/WaitingFilm3112.tsx', import.meta.url), 'utf8')
const pill = readFileSync(new URL('../components/ActiveRenderPill.tsx', import.meta.url), 'utf8')
check('cartaz na linha do filme', bloco.includes("t('Your film is ready')"))
check('episódio dois com o tema do vídeo', bloco.includes("t('Build episode 2')") && bloco.includes("buildStudioSeriesReviewHref(film.title, 'returning_ready_banner')"))
check('leva o id e a origem', /trackEvent\('series_continue_clicked',[^}]*source: 'returning_ready_banner'[^}]*video_id: film.id/.test(bloco) && bloco.includes("registrarPorta({ source: 'returning_ready_banner', video_id: film.id })"))
check('reprodução sem sair da edição', bloco.includes("t('Watch your film')") && bloco.includes('src={film.src}') && bloco.includes('requestedPlay: true') && pill.includes('if (naTelaDeCriar || !cliqueMudaDeTela) return'))
check('biblioteca na espera', gc.includes('href="/library"'))

// ── PISTA DO CODEX: o bloco novo nao encosta em dinheiro ─────────────────
// A checagem roda sobre o CODIGO do bloco, com os comentarios removidos: a
// primeira versao deste teste reprovava a propria frase "sem checkout" escrita
// no comentario que explica que nao ha checkout. Comentario nao e codigo.
const blocoCodigo = bloco.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
const proibidos = ['checkout', 'Checkout', 'Upgrade', 'upgrade', 'pricing', 'Pricing', 'Stripe', 'plan_fit', 'PlanFit', 'credit', 'Credit', 'USD', 'price']
for (const t of proibidos) {
  check(`bloco do cartaz sem "${t}" (pista do Codex)`, !blocoCodigo.includes(t))
}
check('bloco sem cifrao de preco no codigo', !/\$\d/.test(blocoCodigo))

// ── o compositor logo abaixo continua sendo o destino ────────────────────
check('handleContinueSeries ainda existe', /function handleContinueSeries\(/.test(gc))
check('handleContinueSeries emite series_continue_clicked', /trackEvent\('series_continue_clicked'/.test(gc))
check('compositor abre só em idle', gc.includes("if (editorNovo && phase === 'idle')"))

// ── as fontes antigas nao foram perdidas ─────────────────────────────────
for (const f of ['done_screen', 'history_milestone', 'history_video_card', 'library_video_card', 'studio_milestone', 'render_pill', 'done_footer', 'generate_recent_video']) {
  check(`fonte ${f} preservada`, sc.includes(`'${f}'`))
}

console.log(`\n${ok} verificacoes ok, ${fail} falhas`)
process.exit(fail ? 1 : 0)
