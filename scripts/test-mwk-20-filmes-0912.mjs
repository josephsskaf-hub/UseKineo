// KINEO-MWK-20-FILMES-0912 — guardião do pedido do dono 09/12 21:04, olhando o /made-with-kineo: "coloca os 20 melhores filmes que a gente
// ja fez nesse mesmo modelo". Prova, executando o próprio components/home/HomeMosaic.tsx (homeMosaicTiles) como o site:
//   (1) a página Made with Kineo (modo full) mostra 20 filmes, todos diferentes, em todo dia da semana; a home segue com 6 (HOME_MOSAIC_FILMS);
//   (2) cada filme tem prévia (.mp4) e pôster (.webp) que EXISTEM em public/;
//   (3) nenhum título de cartão traz nome de motor (KINEO-CARDS-SEM-MOTOR-0911);
//   (4) cada prévia tem linha conferida em lib/vitrineEnquadramento.ts, com o MESMO focus que o código usa (KINEO-ENQUADRAMENTO-0911);
//   (M) mutantes trocam a fonte antes de carregar e têm de ficar vermelhos.
// Rodar: node scripts/test-mwk-20-filmes-0912.mjs
import fs from 'node:fs'
import path from 'node:path'
import { ROOT, carrega } from './vitrine-tiles.mjs'

let pass = 0
let fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok  ', m) } else { fail++; console.log('  FALHA', m) } }

const MOTORES = /\b(omni|gemini|veo|kling|seedance|minimax|hailuo|h3|sora|runway|pika|luma|wan|flash|hollywood|cinematic|engine)\b/i
const DIA = 86400000
const HOJE = Date.UTC(2026, 11, 9, 12)
const existe = (rel) => !!rel && fs.existsSync(path.join(ROOT, 'public', String(rel).replace(/^\//, '').replace(/#.*$/, '')))

/** Devolve a lista de erros; `trocas` = { 'caminho/relativo': (fonte) => fonteTrocada }. */
function verifica(trocas = {}) {
  const e = []
  const { mosaico: M, registro: R } = carrega(trocas)
  for (let d = 0; d < 7; d++) {
    const now = HOJE + d * DIA
    const full = M.homeMosaicTiles(now, { full: true, styles: [] }).filter((t) => t.kind === 'film')
    const home = M.homeMosaicTiles(now, { full: false, styles: [] }).filter((t) => t.kind === 'film')
    if (full.length !== 20) e.push(`1 dia ${d}: /made-with-kineo mostra ${full.length} filmes (precisa 20)`)
    if (new Set(full.map((t) => t.video)).size !== full.length) e.push(`1 dia ${d}: filme repetido na página`)
    if (home.length !== M.HOME_MOSAIC_FILMS || M.HOME_MOSAIC_FILMS !== 6) e.push(`1 dia ${d}: a home mostra ${home.length} filmes (precisa ficar com 6)`)
    if (d) continue
    for (const t of full) {
      if (!existe(t.video)) e.push(`2 ${t.title}: prévia não existe em public/ (${t.video})`)
      if (!t.poster || !existe(t.poster)) e.push(`2 ${t.title}: pôster não existe em public/ (${t.poster})`)
      if (!/\.mp4$/.test(t.video) || !/\.webp$/.test(t.poster ?? '')) e.push(`2 ${t.title}: prévia .mp4 e pôster .webp`)
      if (!t.title?.trim() || MOTORES.test(t.title)) e.push(`3 título com nome de motor ou vazio: "${t.title}"`)
      const linha = R.ENQUADRAMENTO[t.video]
      if (!linha) e.push(`4 ${t.title}: sem linha de enquadramento (${t.video})`)
      else if (linha.focus !== (t.focus ?? '50% 50%')) e.push(`4 ${t.title}: focus no código ${t.focus} ≠ conferido ${linha.focus}`)
      else if (!linha.shapes.includes('big')) e.push(`4 ${t.title}: não conferido na janela "big"`)
    }
  }
  return e
}

console.log('\n(1–4) a página Made with Kineo com 20 filmes; a home com 6')
const base = verifica()
for (const x of base) console.log('       ', x)
ok(base.length === 0, `${base.length} erro(s)`)

console.log('\n(M) mutantes')
const MUT = [
  ['teto de 19 filmes', { 'components/home/HomeMosaic.tsx': (s) => s.replace('MWK_MOSAIC_FILMS = 20', 'MWK_MOSAIC_FILMS = 19') }],
  ['a página volta a pedir só os 6 da home', { 'components/home/HomeMosaic.tsx': (s) => s.replace('homeMosaicFilms(opts.full)', 'homeMosaicFilms()') }],
  ['a home ganha os 20', { 'components/home/HomeMosaic.tsx': (s) => s.replace('return full ? [', 'return true ? [') }],
  ['título com nome de motor', { 'lib/ui/homeFeaturedFilms.ts': (s) => s.replace("'The potter of Kyoto'", "'The potter of Kyoto · Gemini Omni'") }],
  ['prévia apontando para arquivo que não existe', { 'lib/ui/homeFeaturedFilms.ts': (s) => s.replace("'ramen-tokyo'", "'ramen-tokio'") }],
  ['focus trocado sem conferir', { 'lib/ui/homeFeaturedFilms.ts': (s) => s.replace("'38% 20%'", "'50% 50%'") }],
  ['linha de enquadramento apagada', { 'lib/vitrineEnquadramento.ts': (s) => s.replace("'/previews/mwk-20-0912/mission-control.mp4':", "'/previews/mwk-20-0912/mission-control-x.mp4':") }],
  ['filme repetido no lugar de outro', { 'lib/ui/homeFeaturedFilms.ts': (s) => s.replace("mwkFilm('0d7eee45-9a63-406c-a8ee-dc7e15799009', 'mission-control'", "mwkFilm('0d7eee45-9a63-406c-a8ee-dc7e15799009', 'dark-lighthouse'") }],
]
for (const [nome, trocas] of MUT) {
  const [rel, fn] = Object.entries(trocas)[0]
  const fonte = fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')
  if (fn(fonte) === fonte) { ok(false, `mutante "${nome}" não achou o texto a trocar`); continue }
  const e = verifica(trocas)
  ok(e.length > 0, `mutante morto: ${nome} (${e[0] ?? 'nenhum erro'})`)
}
carrega()

console.log(`\n${pass} ok, ${fail} falha(s)`)
process.exit(fail ? 1 : 0)
