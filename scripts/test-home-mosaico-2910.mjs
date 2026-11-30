// KINEO-HOME-MOSAICO-2910 — guardião da vitrine contínua da home (fundador 29/10: "uma coisa grande com tudo, sem separações").
// Prova, lendo a fonte: (1) interruptor e montagem no KineoLanding (as faixas antigas só aparecem com ele desligado; a fileira
// "Made with Kineo — every engine" sai); (2) contagens pedidas — 6 filmes, efeitos ≥ 8, 8 clipes, imagens até o fim (≥ 34);
// (3) as imagens novas existem em public/home-mosaic/ (WebP ≤ 150 KB) e a pasta da galeria antiga não ganhou arquivo;
// (4) cartão sem preço e com selo do motor; (M) mutantes ficam vermelhos.
// Rodar: node scripts/test-home-mosaico-2910.mjs
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
const { loader } = createRequire(import.meta.url)('../docs/recreate-0911/test-recreate.cjs')

const ROOT = path.resolve(import.meta.dirname, '..')
const rd = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')
let pass = 0
let fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok  ', m) } else { fail++; console.log('  FALHA', m) } }

function problems(landing, mosaic, fluxo = FLUXO_RECREATE) {
  const p = []
  if (!/export const HOME_MOSAIC_LIVE = true/.test(mosaic)) p.push('interruptor desligado')
  if (!landing.includes("import HomeMosaic, { HOME_MOSAIC_LIVE } from '@/components/home/HomeMosaic'")) p.push('import ausente')
  if (!/<HomeMosaic signedIn=\{isSignedIn\}(?:\s|\/)/.test(landing)) p.push('vitrine não montada')
  // KINEO-HOME-SEM-FAIXA-RECREATE-1411 [dono 14/11 04:38: "não gostei disso daí. Quero que coloque as novas coisas em cima"] — nada encaixado entre o topo e a grade
  if (/HomeRecreateStrip|<HomeMosaic[^>]*afterTop=/.test(landing)) p.push('faixa encaixada no meio da vitrine de volta')
  if (!landing.includes('{!HOME_MOSAIC_LIVE && showClips && <HomeClipsStrip')) p.push('faixa de clipes antiga não fica atrás do interruptor')
  if (!landing.includes('{!HOME_MOSAIC_LIVE && trending.length >= 6')) p.push('"Made with Kineo — every engine" não sai')
  if (!landing.includes('{!useFilmCartoonShowcase && !HOME_MOSAIC_LIVE && <section className="home-more-tools"')) p.push('galeria antiga não fica atrás dos dois interruptores')
  if ((landing.match(/<CitationDirectAnswer\b/g) || []).length !== 1) p.push('resposta direta montada ≠ 1 vez')
  if (!/export const HOME_MOSAIC_FILMS = 6/.test(mosaic)) p.push('filmes ≠ 6')
  if (!/export const HOME_MOSAIC_EFFECTS = (\d+)/.test(mosaic) || Number(mosaic.match(/export const HOME_MOSAIC_EFFECTS = (\d+)/)[1]) < 8) p.push('efeitos < 8')
  if (/credits|\bcr\b/.test(mosaic.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, ''))) p.push('preço no cartão')
  // KINEO-CARDS-SEM-MOTOR-0911 [fundador 09/11: "tire os nomes dos motores"] — o cartão não imprime motor; o motor segue no dado e no link
  if (/CLIP_ENGINES\[[^\]]*\]\.label|\{t\.badge\}|\{st\.engine|Multi-camera · |— Kling/.test(mosaic)) p.push('nome de motor impresso no cartão')
  // KINEO-CARDS-SEM-ETIQUETA-0911 [fundador 09/11: "Só a etiqueta"] — nenhuma etiqueta de tipo na tela; o tipo fica no aria-label de cada cartão
  if (/<i>\s*(<UiLabel>)?\s*(Clip|Multi-camera|Narrated film|Effect|Ad style|Trending format|\{tipo\})/.test(mosaic)) p.push('etiqueta de tipo visível no cartão')
  for (const a of ['— clip`}', "' — multi-camera'}", '— narrated film`}', '— effect`}', '— ad style`}', '— ${tipo}`}']) if (!mosaic.includes(a)) p.push(`tipo fora do aria-label (${a})`)
  // Founder 10/11: prepare public Recreate. Only an approved catalog id can replace the legacy destination.
  if (!mosaic.includes('new URLSearchParams({ engine: c.engine, prompt: c.prompt })') || !mosaic.includes('publicRecreatePath(c.id) ? recreateEntryHref(c.id, signedIn) : null') || !mosaic.includes('createEntryForSignupHref(templateHref ?? viaSignup(clipeNovoDestino(c), signedIn), signedIn)')) p.push('o link perdeu o motor real ou o fallback do interruptor')
  // KINEO-EFEITO-DIRETO-1011 [fundador 10/11: "Tá caindo nessa página aqui, que era anterior"] — o cartão de efeito vai DIRETO ao Recreate (visitante
  // via cadastro); a página do efeito só como volta do interruptor ou fora do catálogo; a medição mosaic_effect_<key> é a mesma (comportamento em test-clipes-nos-2-lugares-0411)
  if (!mosaic.includes('<Link key={e.key} href={effectCardHref(e, signedIn)} className="kmz-t" data-home-cta={`mosaic_effect_${e.key}`}')) p.push('cartão de efeito não usa o destino direto ou mudou a medição')
  if (!mosaic.includes('const recreate = publicRecreatePath(`effect-${effectSlug(e)}`)') || !mosaic.includes('return recreate ? recreateEntryHref(`effect-${effectSlug(e)}`, signedIn)! : effectPagePath(effectSlug(e))') || !ENTRADA_RECREATE.includes("signedIn || (RECREATE_FLOW_ENABLED && publicRecreatePath(id)) ? path : '/signup?' + new URLSearchParams({ redirect: path }).toString()")) p.push('efeito sem Recreate direto, sem cadastro ou sem a volta do interruptor')
  // KINEO-M12-LIGA-1411 [CEO 14/11] — o fluxo novo está LIGADO: o visitante vai direto ao molde aprovado e a conta vem no Generate. A função acima
  // continua mandando ao cadastro quando o interruptor desliga (a volta), e o mutante "fluxo desligado" abaixo prova que isto é conferido.
  if (!fluxo.includes('export const RECREATE_FLOW_ENABLED = true')) p.push('fluxo novo do Recreate desligado: o visitante voltou a passar pelo cadastro antes do molde')
  return p
}

const LANDING = rd('app/KineoLanding.tsx')
const MOSAIC = rd('components/home/HomeMosaic.tsx')
// KINEO-M12-PREVIA-1411 [CEO 14/11, reancoragem sem afrouxar] — o cartão de Recreate e o de efeito passaram a chamar recreateEntryHref (Missão 12 do GPT).
// O que o guardião protege continua igual: com o interruptor do fluxo novo DESLIGADO, o visitante vai ao cadastro. Por isso ele lê também a função e o interruptor.
// KINEO-M12-LIGA-1411 — desde a ligação, o interruptor tem de estar LIGADO (visitante direto ao molde); a regra de volta na função segue conferida.
const ENTRADA_RECREATE = rd('lib/recreate/entry.ts')
const FLUXO_RECREATE = rd('lib/recreate/flowRelease.ts')

// KINEO-ESCONDE-CLIP-RECREATE-3011 [dono 30/11 10:22: "esconde o clip e o recreate, por enquanto de todos os lugares"] — reancorado: o
// contrato cartão de clipe → editor segue travado com o interruptor RELIGADO (o que volta quando o dono quiser); com ele fechado, a grade
// completa não desenha nenhum cartão de clipe (check logo abaixo).
const VIS = 'lib/produtosVisiveis.ts'
const VIS_LIGADO = rd(VIS).replace('CLIP_VISIVEL = false', 'CLIP_VISIVEL = true').replace('RECREATE_VISIVEL = false', 'RECREATE_VISIVEL = true')
function verifyClipLinks(overrides = {}) {
  const load = loader({}, { [VIS]: VIS_LIGADO, ...overrides })
  const Mosaic = load('components/home/HomeMosaic').default
  const { HOME_NEW_CLIPS } = load('components/home/HomeClipsStrip')
  const { galeriaPromptFromUrl } = load('lib/homeGaleria')
  const server = load('lib/clips/clipServer')
  const file = 'app/(dashboard)/clips/ClipsClient.tsx'
  const ast = ts.createSourceFile(file, overrides[file] ?? rd(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const effects = []
  function collect(node) {
    if (ts.isCallExpression(node) && node.expression.getText(ast) === 'useEffect') effects.push(node.arguments[0].getText(ast))
    ts.forEachChild(node, collect)
  }
  collect(ast)
  const consumers = ['setSeconds(first.seconds[0])', 'galeriaPromptFromUrl(sp.get'].map(marker => {
    const matches = effects.filter(fn => fn.includes(marker))
    assert.equal(matches.length, 1, 'one reader for ' + marker)
    return matches[0]
  })
  function links(node) {
    if (Array.isArray(node)) return node.flatMap(links)
    if (!node?.props) return []
    return [node.props, ...links(node.props.children)]
  }
  for (const signedIn of [false, true]) {
    const engines = server.clipCatalogFor(server.engineAccessFor({email: null, plan: signedIn ? 'starter' : null, createdAt: new Date().toISOString()}))
    const cards = links(Mosaic({signedIn, full:true}))
    const samples = HOME_NEW_CLIPS.filter(c => cards.some(p => p['aria-label'] === c.title + ' — clip'))
    assert.ok(samples.length >= 2, 'rendered catalog samples required')
    for (const sample of samples) {
      const card = cards.find(p => p['aria-label'] === sample.title + ' — clip')
      const href = new URL(card.href, 'https://fixture.invalid')
      assert.equal(href.pathname, '/create/clip')
      const observed = {}
      const context = { engines, engineKey: '', setEngineKey: key => {observed.key=key}, setSeconds: seconds=>{observed.seconds=seconds},
        URLSearchParams, window:{location: href}, promptFromUrlRef:{current:false}, promptRevision:{current:0}, galeriaPromptFromUrl, setPrompt:p=>{observed.prompt=p} }
      for (const effect of consumers) runInNewContext('('+effect+')()', context)
      assert.equal(observed.key, sample.engine, 'catalog engine reaches editor')
      assert.equal(observed.prompt, sample.prompt, 'catalog prompt reaches editor')
      assert.ok(engines.find(e=>e.key===sample.engine).seconds.includes(observed.seconds))
    }
  }
}
verifyClipLinks()
if (/CLIP_VISIVEL = false/.test(rd(VIS))) { // KINEO-ESCONDE-CLIP-RECREATE-3011
  const flat = node => Array.isArray(node) ? node.flatMap(flat) : node?.props ? [node.props, ...flat(node.props.children)] : []
  const Fechado = loader({}, {})('components/home/HomeMosaic').default
  for (const signedIn of [false, true]) {
    const cards = flat(Fechado({ signedIn, full: true }))
    assert.ok(cards.length > 10 && !cards.some(p => / — clip$/.test(p['aria-label'] ?? '') || /^\/(?:clips|create\/clip|recreate)(?:[/?]|$)/.test(p.href ?? '')), 'interruptor fechado: a grade não tem cartão de clipe nem destino escondido')
  }
}
const clipFile = 'app/(dashboard)/clips/ClipsClient.tsx'
assert.throws(() => verifyClipLinks({[clipFile]: rd(clipFile).replace('engines.find((e) => e.key === wanted) ?? engines[0]', 'engines[0]')}), /catalog engine reaches editor/)

const errs = problems(LANDING, MOSAIC)
ok(errs.length === 0, `(1)(2)(4) montagem, contagens e cartões${errs.length ? ': ' + errs.join('; ') : ''}`)

const extra = [...MOSAIC.matchAll(/\{ file: '([^']+)', w: (\d+), h: (\d+), alt: '[^']+' \}/g)].map((m) => ({ file: m[1], w: +m[2], h: +m[3] }))
const old = (rd('components/home/HomeImageGallery.tsx').match(/\{ file: '/g) || []).length
ok(extra.length >= 10 && old + extra.length >= 34, `(2) imagens: ${old} da galeria + ${extra.length} novas`)
const bad = extra.filter((i) => { const f = path.join(ROOT, 'public/home-mosaic', i.file); return !fs.existsSync(f) || fs.statSync(f).size > 150 * 1024 })
ok(bad.length === 0, `(3) imagens novas em public/home-mosaic/ e ≤ 150 KB${bad.length ? ': ' + bad.map((b) => b.file).join(', ') : ''}`)
ok(fs.readdirSync(path.join(ROOT, 'public/home-images')).length === old, '(3) pasta da galeria antiga sem arquivo novo')

const mut = (nome, l, m) => ok(problems(l, m).length > 0, `M ${nome}: vermelho`)
const galleryGuard = '{!useFilmCartoonShowcase && !HOME_MOSAIC_LIVE && <section className="home-more-tools"'
for (const flag of ['!useFilmCartoonShowcase', '!HOME_MOSAIC_LIVE']) {
  const broken = LANDING.replace(galleryGuard, '{' + flag + ' && <section className="home-more-tools"')
  assert.notEqual(broken, LANDING)
  ok(problems(broken, MOSAIC).includes('galeria antiga não fica atrás dos dois interruptores'), 'M galeria com uma só trava: ' + flag)
}
mut('interruptor off', LANDING, MOSAIC.replace('HOME_MOSAIC_LIVE = true', 'HOME_MOSAIC_LIVE = false'))
mut('faixa no meio volta', LANDING.replace('<HomeMosaic signedIn={isSignedIn} />', '<HomeMosaic signedIn={isSignedIn} afterTop={<Faixa />} />'), MOSAIC)
mut('trending volta', LANDING.replace('{!HOME_MOSAIC_LIVE && trending.length >= 6', '{trending.length >= 6'), MOSAIC)
mut('4 filmes', LANDING, MOSAIC.replace('HOME_MOSAIC_FILMS = 6', 'HOME_MOSAIC_FILMS = 4'))
mut('4 efeitos', LANDING, MOSAIC.replace(/HOME_MOSAIC_EFFECTS = \d+/, 'HOME_MOSAIC_EFFECTS = 4'))
// KINEO-CARDS-SEM-ETIQUETA-0911 — sem etiqueta na fonte, os mutantes injetam o texto logo antes do título (onde ela ficava); troca que não acha o alvo não conta
const injeta = (alvo, texto) => { if (!MOSAIC.includes(alvo)) throw new Error('alvo do mutante sumiu: ' + alvo); return MOSAIC.replace(alvo, alvo.replace('<span className="kmz-copy">', `<span className="kmz-copy">${texto}`)) }
mut('motor volta no selo do clipe', LANDING, injeta('<span className="kmz-copy"><b><UiLabel>{c.title}</UiLabel></b><Views video={c.video} />', '<i>{CLIP_ENGINES[c.engine].label}</i>')) // KINEO-CARDS-SEM-MOTOR-0911
mut('motor volta no filme', LANDING, injeta('<span className="kmz-copy"><b><UiLabel>{t.title}</UiLabel></b>', '<i>{t.badge}</i>')) // KINEO-CARDS-SEM-MOTOR-0911
mut('etiqueta volta no clipe', LANDING, injeta('<span className="kmz-copy"><b><UiLabel>{c.title}</UiLabel></b><Views video={c.video} />', '<i><UiLabel>Clip</UiLabel></i>')) // KINEO-CARDS-SEM-ETIQUETA-0911
mut('etiqueta volta no estilo', LANDING, injeta('<span className="kmz-copy"><b><UiLabel>{st.title}</UiLabel></b>', '<i><UiLabel>Ad style</UiLabel></i>')) // KINEO-CARDS-SEM-ETIQUETA-0911
mut('tipo sai do aria-label do filme', LANDING, MOSAIC.replace('— narrated film`}', '`}')) // KINEO-CARDS-SEM-ETIQUETA-0911
mut('link do clipe perde o motor', LANDING, MOSAIC.replace('new URLSearchParams({ engine: c.engine, prompt: c.prompt })', 'new URLSearchParams({ prompt: c.prompt })')) // KINEO-CARDS-SEM-MOTOR-0911
mut('efeito volta à página antiga', LANDING, MOSAIC.replace('href={effectCardHref(e, signedIn)}', 'href={effectPagePath(effectSlug(e))}')) // KINEO-EFEITO-DIRETO-1011
mut('efeito sem cadastro', LANDING, MOSAIC.replace('recreateEntryHref(`effect-${effectSlug(e)}`, signedIn)!', 'recreate')) // KINEO-EFEITO-DIRETO-1011
mut('efeito sem a volta do interruptor', LANDING, MOSAIC.replace(': effectPagePath(effectSlug(e))\n}', ": '/clips'\n}")) // KINEO-EFEITO-DIRETO-1011
mut('efeito ignora o interruptor', LANDING, MOSAIC.replace('publicRecreatePath(`effect-${effectSlug(e)}`)', '`/recreate/effect-${effectSlug(e)}`')) // KINEO-EFEITO-DIRETO-1011
mut('medição do efeito muda', LANDING, MOSAIC.replace('data-home-cta={`mosaic_effect_${e.key}`}', 'data-home-cta="mosaic_effect"')) // KINEO-EFEITO-DIRETO-1011
mut('2 respostas diretas', LANDING + '\n<CitationDirectAnswer page="home" />', MOSAIC)
ok(problems(LANDING, MOSAIC, FLUXO_RECREATE.replace('RECREATE_FLOW_ENABLED = true', 'RECREATE_FLOW_ENABLED = false')).length > 0 && FLUXO_RECREATE.includes('RECREATE_FLOW_ENABLED = true'), 'M fluxo do Recreate desligado: vermelho') // KINEO-M12-LIGA-1411

console.log(`${pass} ok, ${fail} falha(s)`)
process.exit(fail ? 1 : 0)
