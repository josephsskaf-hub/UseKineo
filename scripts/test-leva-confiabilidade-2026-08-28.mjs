// KINEO-LEVA-CONFIABILIDADE-2026-08-28 — "ninguém mais tenta fazer vídeo e falha"
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const R = join(dirname(fileURLToPath(import.meta.url)), '..')
let ok = 0, bad = 0
const chk = (n, c, d='') => { if (c) { ok++; console.log(`  ✓ ${n}`) } else { bad++; console.log(`  ✗ ${n}${d?' — '+d:''}`) } }
const ler = (p) => readFileSync(join(R, p), 'utf8')
const lineCod = (p) => ler(p).split('\n').filter(l=>!/^\s*(\/\/|\*)/.test(l)).join('\n')

console.log('\n═══ LEVA CONFIABILIDADE — 10 prioridades ═══\n')

const gen = ler('app/(dashboard)/generate/GenerateClient.tsx')
console.log('P1) Rede que pisca não é mais derrota (líder: 69 pessoas/30d)')
chk('helper fetchResilienteSemDinheiro existe', gen.includes('async function fetchResilienteSemDinheiro'))
chk('3 tentativas com backoff', gen.includes('const esperas = [0, 900, 2200]'))
chk('AbortError é respeitado, nunca insistido', gen.includes("e.name === 'AbortError') throw e"))
const chamadasScript = lineCod('app/(dashboard)/generate/GenerateClient.tsx')
chk('todos os três pedidos do generate-script usam o helper', (chamadasScript.match(/['"]\/api\/generate-script['"]/g) ?? []).length === 3 &&
  (chamadasScript.match(/readEditorJson\(signal => fetchResilienteSemDinheiro\('\/api\/generate-script'/g) ?? []).length === 3)
chk('o kick do compose (dinheiro) NÃO passa pelo helper', !lineCod('app/(dashboard)/generate/GenerateClient.tsx').includes("fetchResilienteSemDinheiro('/api/compose'"))

console.log('\nP2) Entrega nunca mais some da biblioteca (caso omargamer)')
const cron = ler('app/api/cron/finish-stranded-renders/route.ts')
chk('passe de reconciliação existe', cron.includes('KINEO-LINHA-PERDIDA-2026-08-28'))
chk('varre generate_completed de 72h', cron.includes("'generate_completed'") && cron.includes('72 * 60 * 60 * 1000'))
chk('reusa o status route (insert canônico idempotente)', cron.includes('await composeStatusGet(statusReq, { params: { renderId } })'))
chk('recriação vira evento video_row_relinked', cron.includes("'video_row_relinked'"))
chk('relinked aparece na resposta do cron', (() => { const ast = ts.createSourceFile('cron.ts', cron, 99, true); let found = false; function walk(n) { if (ts.isCallExpression(n) && n.expression.getText(ast) === 'NextResponse.json' && ts.isObjectLiteralExpression(n.arguments[0])) { const fields = n.arguments[0].properties.map(p => p.name?.getText(ast)); if (['fastReady', 'relinked', 'results'].every(k => fields.includes(k))) found = true } ts.forEachChild(n, walk) } walk(ast); return found })())

console.log('\nP3) Zero POSTs deixa de culpar o cliente (caso Joscha 6×)')
const cin = ler('app/api/generate-video-cinematic/route.ts')
chk('ramo zero-posts detectado', cin.includes('ctxDespacho().totalPosts === 0'))
// KINEO-FAL-SALDO-ALERTA-2026-09-28 — re-ancorado: o alarme do ramo zero-posts continua disparando sozinho, agora como
// alarme de DEFEITO com assunto verdadeiro (antes ia pelo de saldo, 'fal.ai balance EXHAUSTED', e não era saldo).
chk('alarme ao fundador dispara sozinho', cin.includes("await alertDispatchDefect({ kind: 'ZERO_POSTS'"))
chk('mensagem honesta: nosso lado, não cobrado, avisados', cin.includes('this is on our side, not yours'))

console.log('\nP4) O retry sai do dedo do cliente')
const comp = ler('app/api/compose/route.ts')
chk('auditoria da cota free tenta 2× antes do 503', comp.includes('auditarQuotaFree()') && comp.includes('setTimeout(r, 400)'))

console.log('\nP5) Avatar com prazo (fecha GATE #C)')
const av = ler('app/(dashboard)/avatar/AvatarStudioClient.tsx')
chk('deadline de 15min no poll', av.includes('AVATAR_POLL_DEADLINE_MS = 15 * 60 * 1000'))
chk('mensagem final honesta cita o estorno automático', av.includes('refunded automatically within a few hours'))

console.log('\nP6) O corte do free fala')
chk('servidor grava evento free_duration_clamped VIA composeAdmin (events e service_role-only)', comp.includes("void composeAdmin.from('events').insert({\n              user_id: user.id,\n              name: 'free_duration_clamped'"))
chk('resposta carrega free_duration_clamped', comp.includes('free_duration_clamped: freeDurationClamped'))
chk('cliente captura nos 2 kicks', (gen.match(/setFreeClampNotice\(\{ from: fc.from, to: fc.to \}\)/g)??[]).length === 2)
chk('aviso âmbar na tela de vídeo pronto', gen.includes('Free preview is limited to {freeClampNotice.to}s'))

console.log('\nP7) Selo do motor (pedido do fundador)')
const lab = ler('lib/engineLabel.ts')
chk('mapa único quality_mode→nome público', lab.includes("fast: 'Kineo 1'") && lab.includes("cinematic_hollywood: 'Kling 3'"))
chk('My Videos usa o selo honesto', ler('app/(dashboard)/my-videos/MyVideosClient.tsx').includes('engineLabelFor(v.quality_mode, v.engine_used)'))
chk('o ADIVINHADOR por preço morreu', !lineCod('app/(dashboard)/my-videos/MyVideosClient.tsx').includes('credits <= 2'))
chk('Library também mostra o selo', ler('app/(dashboard)/library/LibraryClient.tsx').includes('engineLabelFor(v.quality_mode, v.engine_used)'))
chk('/api/videos envia quality_mode', ler('app/api/videos/route.ts').includes('quality_mode: strOrNull(row.quality_mode)'))

console.log('\nP5-audit) snapshot_time fica DENTRO do source, nunca no corpo do POST (correção aprovada 08/09)')
const compose = ler('lib/compose.ts')
const requestBody = /body:\s*JSON\.stringify\(\{\s*source:\s*withSnapshotRequest\(source\)\s*\}\)/
chk('POST contém somente source com o pedido de capa correto', requestBody.test(compose))
chk('snapshot_time nunca é irmão de source no POST', !/JSON\.stringify\(\{[^}]*\bsource\b[^}]*snapshot_time/.test(lineCod('lib/compose.ts')))
const ast = ts.createSourceFile('compose.ts', compose, 99, true)
const snapshotFunctions = ast.statements.filter(n => ts.isFunctionDeclaration(n) && ['snapshotTimeFor', 'withSnapshotRequest'].includes(n.name?.text)).map(n => n.getText(ast)).join('\n')
const snapshotConstant = ast.statements.filter(n => ts.isVariableStatement(n) && n.declarationList.declarations.some(d => d.name.getText(ast) === 'SNAPSHOT_TIME_SECONDS')).map(n => n.getText(ast)).join('\n')
const snapshotJS = ts.transpileModule(snapshotConstant + '\n' + snapshotFunctions, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText
const snapshotModule = { exports: {} }; new Function('module', 'exports', snapshotJS)(snapshotModule, snapshotModule.exports)
const originalSource = { duration: 3, output_format: 'mp4' }, withCover = snapshotModule.exports.withSnapshotRequest(originalSource)
chk('função real pede capa dentro do filme e não altera o source original', withCover.snapshot_time === 1.5 && !('snapshot_time' in originalSource) && withCover.duration === 3 && withCover.output_format === 'mp4')
const rawMutant = compose.replace('source: withSnapshotRequest(source)', 'source')
chk('mutante: remover pedido de capa reprova', rawMutant !== compose && !requestBody.test(rawMutant))

console.log('\nP8) Painel de saúde /api/admin/health')
const h = ler('app/api/admin/health/route.ts')
chk('sonda os 3 fornecedores', h.includes('queue.fal.run') && h.includes('api.creatomate.com') && h.includes('api.openai.com'))
chk('detecta a assinatura do relógio torto (token fresco)', h.includes('signInAnonymously') && h.includes('RELÓGIO TORTO'))
chk('admin only', h.includes('isAdminEmail(user.email)'))
chk('sonda tem prazo (nunca trava)', h.includes('fetchComPrazo'))
chk('resume falhas 1h e presos', h.includes('falhas_1h') && h.includes('presos'))

console.log('\nBÔNUS) Ideia minúscula vira roteiro SOZINHA (0 de 7 clicavam no botão)')
const g2 = ler('app/(dashboard)/generate/GenerateClient.tsx')
// KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22 — both routes converge on neutral preparation; <=12s authors and >12s expands after review.
const offer = g2.slice(g2.indexOf('function offerScriptCompletion('), g2.indexOf('async function handleWriteFullScript('))
chk('o 422 de ≤12s dispara o escritor na oferta neutra central', offer.includes("setPhase('script_completion')") && offer.includes('if (speechSeconds <= 12)') && offer.includes('script_authoring_auto_started') && offer.includes('void handleWriteFullScript({ speechSeconds, targetSeconds: duration })'))
const neutralReview = g2.indexOf("{phase === 'script_completion' && scriptTooShort && (")
chk('roteiro real (>12s) mantém revisao fora do render e aprovacao explicita (C1)', neutralReview > 0 && neutralReview < g2.indexOf('{showRender && (') && g2.includes('if (scriptTooShort.speechSeconds <= 12 || authoring) return') && g2.includes('onClick={acceptExpandedScript}') && g2.includes('completionApproved: true'))
chk('C1 preservado: o auto só ESCREVE — aprovação continua antes do render', g2.includes('setAuthoredScript(data.script.trim())'))

console.log('\n124-FANTASMAS) Painel live conta JOBS de animação, nunca eventos crus')
// O sweep re-liquidou jobs entregues 1×/hora até 26/08 (erdemtr: 1 animação
// real = "124 vídeos" na tela). O histórico segue poluído; a contagem tem que
// deduplicar por billing_reference e ignorar estorno — como o people (#295).
const lv = ler('app/api/admin/live/route.ts')
chk('a query do animate traz metadata (sem ele não há dedupe possível)', lv.includes(".select('user_id, metadata').eq('name', 'animate_job_settled')"))
chk('deduplica por billing_reference', lv.includes('e.metadata?.billing_reference ?? e.metadata?.request_id'))
chk('estorno não conta como entrega', lv.includes("e.metadata.outcome !== 'delivered'"))
chk('o bump cru do animate morreu', !lv.includes('bumpDelivery(animateDelivRes.data'))

console.log(`\n═══ ${ok} passaram, ${bad} falharam ═══\n`)
process.exit(bad === 0 ? 0 : 1)
