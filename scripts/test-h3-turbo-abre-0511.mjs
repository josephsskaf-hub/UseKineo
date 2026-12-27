// KINEO-H3-TURBO-ABRE-0511 — guardião: o filme padrão aberto a todos com o nome do motor real.
// Fundador 05/11: "pode abrir para os clientes". Selo por filme, nome nas telas de venda, e o que NÃO podia mudar (filme grátis, desenho, chave, preço).
// 257f0d506 validou a oferta de 05/11. Em 14/12 b7c3087a6
// bloqueou MiniMax. Mantemos recibos, selos e preço sobre o código vivo.
import { execFileSync } from 'node:child_process'
import { historicoH32712, reservaVigente2712 } from './test-support/reserva-h3-2712.mjs'
const naAbertura = f => execFileSync('git', ['--no-pager','show','--no-ext-diff','--no-textconv',
  '257f0d506a3f21749dbde2bcaaa5292a9c0c58f2:' + f],
  { cwd: new URL('../', import.meta.url), encoding: 'utf8', maxBuffer: 16 << 20 }).replace(/\r\n/g,'\n')
import fs from 'node:fs'
import ts from 'typescript'
const lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const N = 'MiniMax H3 Turbo'
const M = 'minimax/h3-max-turbo/image-to-video'
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok  ', m) } else { fail++; console.log('  FALHA', m) } }
const dataModule = (js) => 'data:text/javascript;base64,' + Buffer.from(js).toString('base64')
const releaseFile = './cinematic/geminiNaEsteiraChave2511'
const release = dataModule(ts.transpileModule(lf('lib/cinematic/geminiNaEsteiraChave2511.ts'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText)
const carrega = async (fonte) => {
  const js = ts.transpileModule(fonte, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
  return import(dataModule(js.replace(releaseFile, release)))
}

// ── o selo, executado ───────────────────────────────────────────────────────────────────────────────────────
const fonteSelo = lf('lib/engineLabel.ts')
const selo = await carrega(fonteSelo)
const claim = (over = {}) => ({ quality: 'cinematic_ai', falModels: [M, M, 'fal-ai/bytedance/seedance/v1.5/pro/text-to-video'], response: { duration: 60 }, ...over })
const seloCerto = (s) => s.engineUsedDoFilmePadrao(claim()) === 'h3_max_turbo'
  && s.engineUsedDoFilmePadrao(claim({ falModels: ['fal-ai/bytedance/seedance/v1.5/pro/image-to-video'] })) === null
  && s.engineUsedDoFilmePadrao(claim({ response: { kling4_trial: { version: 'kling4_trial_2810' } } })) === null
  && s.engineUsedDoFilmePadrao(claim({ response: { kling4_paid: { version: 'kling4_paid_2810' } } })) === null
  && s.engineUsedDoFilmePadrao(claim({ quality: 'cinematic_h3' })) === null
  && s.engineUsedDoFilmePadrao(null) === null
ok(seloCerto(selo), 'o modelo do claim decide: Turbo grava h3_max_turbo; Seedance, filme grátis, Kling 4 e outro motor não')
const mutante = await carrega(fonteSelo.replace("claim.falModels.includes(H3_TURBO_FAL_MODEL) || claim.falModels.includes(H3_TURBO_T2V_FAL_MODEL) /* KINEO-SEEDANCE-SAI-1111 */ ? 'h3_max_turbo' : null", "'h3_max_turbo'")) // KINEO-SEEDANCE-SAI-1111: a linha ganhou o t2v
ok(!seloCerto(mutante), 'mutante: selo sem olhar o modelo fica vermelho')
const mutante2 = await carrega(fonteSelo.replace('if (claim.response?.kling4_paid || claim.response?.kling4_trial) return null', ''))
ok(!seloCerto(mutante2), 'mutante: Kling 4 ganhando o selo do Turbo fica vermelho')
ok(selo.engineLabelFor('cinematic_ai', 'h3_max_turbo') === N, 'filme novo: selo ' + N)
ok(selo.engineLabelFor('cinematic_ai', null) === 'Seedance 1.5', 'filme antigo (sem engine_used): segue Seedance 1.5, sem migrar dado')
ok(selo.engineLabelFor('cinematic_ai', 'seedance15_fallback') === 'Seedance 1.5', 'reserva do filme grátis: segue Seedance 1.5')

// ── a gravação ──────────────────────────────────────────────────────────────────────────────────────────────
const St = lf('app/api/compose/status/[renderId]/route.ts')
const attribution = await carrega(lf('lib/filmEngineUsed.ts'))
const turboReceipt = { falModels: ['minimax/h3-max-turbo/image-to-video'], falRequestIds: ['1'], authorizedCompletedUrls: ['clip'] }
ok(attribution.filmEngineUsed(turboReceipt) === 'h3_max_turbo' && St.includes('recordedFilmEngine(filmEngineUsed(prepaidCinematicClaim,') && St.includes('engineUsed: deliveredEngine,'), 'o filme entregue grava o H3 Turbo do recibo')
ok(St.includes('engine_used: deliveredEngine,'), 'a tela recebe a mesma atribuição')
ok(lf('lib/freeRedo/filmServer.ts').includes("engine_used === 'h3_max_turbo') row.engine_used = 'h3_max_turbo'"), 'a versão refeita não volta para o selo Seedance')
const remix = createOfflineLoader()('@/lib/remixPaginas3110')
ok(remix.remixEngineFromEngineUsed('h3_max_turbo') === 'seedance' && remix.remixEngineLabel('h3_max_turbo') === N, 'a página pública e o remix conhecem o motor; a chave segue seedance')

// ── o interruptor e o que não muda ──────────────────────────────────────────────────────────────────────────
console.log('Histórico de despacho e de oferta, 05/11 e antes do bloqueio de 14/12')
const E = lf('lib/engineLaunch.ts'), R = historicoH32712('app/api/generate-video-cinematic/route.ts')
ok(E.includes('export const H3_TURBO_PUBLIC = true as boolean'), 'aberto para todos')
const escolha = 'const i2vDoFilmePadrao = H3_TURBO_I2V_MODEL // KINEO-SEEDANCE-SAI-1111' // KINEO-SEEDANCE-SAI-1111: o Seedance 1.5 sai da fal em 11/11 — o desenho infantil também vai ao H3 Turbo
const guarda = (t) => t.includes(escolha)
ok(guarda(R), 'KINEO-SEEDANCE-SAI-1111: filme grátis fora do Kling 4 e desenho infantil vão de H3 Turbo (o Seedance 1.5 sai da fal)')
ok(!guarda(R.replace('const i2vDoFilmePadrao = H3_TURBO_I2V_MODEL //', 'const i2vDoFilmePadrao = !desenhoInfantil.ativo ? H3_TURBO_I2V_MODEL : SEEDANCE_I2V_MODEL //')), 'mutante: desenho infantil de volta ao Seedance fica vermelho')
ok(R.includes(": model === SEEDANCE_MODEL ? i2vDoFilmePadrao /* KINEO-H3-TURBO-0511 */ : model === VEO_MODEL ? VEO_I2V_MODEL : model, t2vVivo]") && R.includes('const t2vVivo = model === SEEDANCE_MODEL ? H3_TURBO_T2V_MODEL : model'), 'KINEO-SEEDANCE-SAI-1111: a 2ª tentativa de texto vai ao H3 Turbo t2v')
ok(lf('lib/engineLabel.ts').includes("cinematic_ai: 'Seedance 1.5'"), 'quality_mode cinematic_ai segue com o selo antigo: é o que protege os filmes de antes')
ok(naAbertura('lib/freeFilmEngine.ts').includes("KLING4_TRIAL_LIVE ? 'Kling 4.0 / Seedance 1.5' : 'Seedance 1.5'"), 'o nome do filme grátis não muda')
ok(lf('lib/ui/refinementCopy.json').includes('so this one was made with Seedance 1.5'), 'o aviso da reserva do filme grátis não muda: o motor ali é mesmo o Seedance')

// ── o nome nas telas ────────────────────────────────────────────────────────────────────────────────────────
const L = naAbertura('app/KineoLanding.tsx')
const menu = (t) => t.includes(`<NavEngineItem href="/studio?engine=seedance&intent_campaign=nav_mega" name="${N}" desc="Fast, everyday narrated films" preview="/previews/galeria/adeus-2026.mp4" thumb="/posters/galeria/adeus-2026.webp" />`) && !t.includes('name="Seedance 1.5"')
ok(menu(L), 'menu do topo: o nome real, a mesma chave, sem clipe de outro motor')
ok(!menu(L.replace(`name="${N}" desc="Fast`, 'name="Seedance 1.5" desc="Fast')), 'mutante: o nome velho no menu fica vermelho')
ok(L.includes('name="Seedance 2.5"'), 'o Seedance 2.5 fica no menu')
const S = naAbertura('app/(dashboard)/studio/StudioClient.tsx')
ok(S.includes(`{ key: 'seedance', preview: '/previews/galeria/adeus-2026.mp4', icon: 'H3T', name: '${N}'`) && S.includes("res: '768p'"), 'card do Studio: nome e resolução do motor real')
ok(S.includes("videos={scriptMode !== 'clip' && engine === 'seedance' ? []"), 'palco do Studio: filme de Seedance não leva o nome do Turbo')
ok(S.includes("bestFilms.filter((f) => f.engine !== 'seedance')"), 'vitrine do Studio: "use o motor dele" não aponta filme de Seedance para o Turbo')
ok(S.includes("name={scriptMode === 'clip' ? 'Seedance 1.5'"), 'o modo Clipe segue no Seedance 1.5')
const G = naAbertura('app/(dashboard)/generate/GenerateClient.tsx')
ok(!/5\.9 min|5\.9 minutes|within 16\.2/.test(G), 'a mediana medida era do Seedance: não vira número do Turbo')
ok(G.includes(`'Great-quality AI visuals (${N})'`), '/generate com o nome real')
for (const [f, t] of [['app/pricing/PricingClient.tsx', `name: '${N} films'`], ['components/PricingCards.tsx', `${N} AI films/month (60 s)`], ['app/models-pricing/page.tsx', `key: 'seedance', name: '${N}'`], ['lib/kineoFacts.ts', `name: '${N}'`], ['lib/durationByEngine.ts', `return '${N}'`], ['lib/credits/creditMinutes.ts', `label: '${N}'`]]) ok(naAbertura(f).includes(t), f + ' com o nome real')
ok(!naAbertura('app/models-pricing/page.tsx').includes("key: 'seedance', name: 'Seedance 1.5'"), 'a tabela de preços não vende o nome velho')
ok(!/\bSeedance 1\.5\b/.test(naAbertura('lib/estrelaCopy.ts')), 'estrela do filme: nome real nas 16 línguas')
ok(naAbertura('app/facts/page.tsx').includes(`const SEEDANCE = engine('${N}')`), '/facts busca pelo nome de ENGINE_FACTS: nome velho aqui derruba o build, e o tsc não vê')
ok(naAbertura('lib/growth/paidVideoCitationGuidance.ts').includes(`const destinations = ['${N}', 'MiniMax H3',`), 'a resposta a quem pergunta o que comprar segue achando o motor')
ok(naAbertura('lib/gptHandoff.ts').includes("  seedance: 'Seedance 1.5',\n"), 'o contrato do conector fica byte a byte igual ao enviado à OpenAI')
ok(naAbertura('app/go/[token]/page.tsx').includes(`engine === 'seedance' ? '${N}' : ENGINE_LABELS[engine]`), 'a tela do link do conector diz o motor real')

// Hoje a chave continua seedance, mas o rótulo é Standard. Não confundir
// o texto congelado das ferramentas do conector com a resposta do produto.
await reservaVigente2712()
const live = createOfflineLoader()
const handoff = live('lib/gptHandoff.ts')
const free = live('lib/freeFilmEngine.ts')
const { STANDARD_FILM_NAME } = live('lib/growth/paidVideoCitationGuidance.ts')
const { isPublicFilmEngine } = live('lib/create/publicFilmControls1112.ts')
ok(isPublicFilmEngine('seedance') && !isPublicFilmEngine('h3') && !isPublicFilmEngine('h3max'), 'hoje: entrada da oferta pública sem H3')
ok(handoff.ROTULOS_DO_CONTRATO_CONGELADO.seedance === 'Seedance 1.5' &&
  handoff.rotuloDoMotorNaData('seedance', '2026-11-05T12:00:00Z') === 'Seedance 1.5' &&
  handoff.ENGINE_LABELS.seedance === 'Standard' && handoff.rotuloDoMotorNaData('seedance') === 'Standard',
  'hoje: contrato e filme antigo intocados, rótulo novo Standard')
ok(lf('app/go/[token]/page.tsx').includes("engine === 'hollywood' ? ENGINE_LABELS[engine] : 'Standard'"), 'hoje: página do link mostra Standard')
ok(!/h3|MiniMax|Seedance 1\.5/i.test(free.FREE_FILM_ENGINE_NAME + free.FREE_FILM_ON_KLING4_CLAUSE) &&
  (free.FREE_FILM_IS_KLING4 ? free.FREE_FILM_ENGINE_NAME.includes('Kling 4.0') : free.FREE_FILM_ENGINE_NAME === 'Standard'),
  'hoje: o nome do grátis segue o interruptor e não promete o motor retirado')
const studio = lf('app/(dashboard)/studio/StudioClient.tsx')
const generate = lf('app/(dashboard)/generate/GenerateClient.tsx')
ok(/key: 'seedance', [^\n]+name: 'Standard',[^\n]+res: '1080p'/.test(studio) &&
  studio.includes('ENGINES.filter((e) => isPublicFilmEngine(e.key)'), 'hoje: Studio usa Standard, 1080p e filtro de oferta')
ok(generate.includes('name="Standard"') && !/5\.9 min|5\.9 minutes|within 16\.2/.test(generate), 'hoje: Generate sem medição transferida de outro motor')
ok(STANDARD_FILM_NAME === 'Standard' && lf('app/facts/page.tsx').includes('const STANDARD = engine(STANDARD_FILM_NAME)') &&
  lf('lib/kineoFacts.ts').includes('name: STANDARD_FILM_NAME,') &&
  lf('lib/growth/paidVideoCitationGuidance.ts').includes('const destinations = [STANDARD_FILM_NAME,'), 'hoje: fatos, busca e recomendação usam o mesmo nome')
for (const [file, label] of [['app/pricing/PricingClient.tsx',"name: 'Standard films'"],['components/PricingCards.tsx','Standard films/month'],
  ['app/models-pricing/page.tsx',"key: 'seedance', name: 'Standard'"]]) ok(lf(file).includes(label), 'hoje: ' + file + ' anuncia Standard')
ok(!/name="(?:MiniMax H3 Turbo|Seedance 1\.5|Seedance 2\.5)"/.test(lf('app/KineoLanding.tsx')), 'hoje: sem chamada de venda antiga no menu')

// ── preço ───────────────────────────────────────────────────────────────────────────────────────────────────
ok(St.includes('creditsUsed: free15GateFailure ? 0 : cost'), 'a cobrança não muda de lugar')
ok(!fs.existsSync('lib/pricing'), 'nenhuma pasta lib/pricing nova')
console.log('\n' + pass + ' ok, ' + fail + ' falha(s)')
process.exit(fail ? 1 : 0)
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
