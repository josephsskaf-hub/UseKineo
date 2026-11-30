// KINEO-VELOCIDADE-3011 — guardião dos dois consertos de tempo (cutucada dupla no cron e folha adiantada), com mutantes.
// O caso: filmes montados pelo cron (41 de 57 em 7 dias) saíam 120,0 s depois do compose; o Creatomate entrega em 25-30 s e o juiz do
// grátis guarda o veredito e devolve "pending" (lib/free15GateServer: "read the stored terminal verdict on the NEXT poll"); a aba
// cutuca de novo em 2,5 s, o cron só no minuto seguinte. E a folha de personagem só era pedida depois do pool de fotos-base.
// Prova, sem rede e sem chave:
//   1. régua pura (lib/velocidade3011): quando pedir a 2ª cutucada, interruptor 'internal' só da casa, a 2ª nunca vira 3ª,
//      erro da 1ª sobe como antes, erro da 2ª não derruba; a chave da folha muda com QUALQUER campo do pedido; o caderno entrega
//      a promessa uma vez só e não deixa rejeição solta;
//   2. linha do tempo do cron com uma rota de status FALSA que imita o portão do grátis (juiz nesta consulta → pending; a seguinte
//      lê o veredito e entrega): ligado entrega no mesmo minuto; desligado espera o minuto seguinte (o de hoje);
//   3. fios: o gatilho bate com a resposta REAL da rota (quality_review) e com o "pending" REAL do portão; Fase 2 e Fase 3 do cron
//      usam a cutucada dupla e o religamento não; a folha adiantada sai dentro do bloco pago (depois de providerSubmissionMayExist),
//      antes do pool, com a mesma condição do bloco da folha; o pedido adiantado é, campo a campo, o objeto da linha da folha;
//      a sombra é a 1ª linha do bloco e a linha da folha ficou byte a byte;
//   4. mutantes: cada um quebra uma regra e o guardião TEM de ficar vermelho.
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const ler = (p) => readFileSync(join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n')

let checagens = 0
const falhas = []
const ok = (c, n) => { if (!c) falhas.push(n) }

const ia = await import(pathToFileURL(join(RAIZ, 'lib/internalAccounts.ts')).href)
const DA_CASA = ia.INTERNAL_EXACT_EMAILS[0]
const ESTRANHO = 'cliente.qualquer@example.com'

async function provaPura(v) {
  const r = []
  const chk = (c, n) => { checagens++; if (!c) r.push(n) }
  // interruptor
  chk(v.velocidadeLigada('internal', DA_CASA) === true && v.velocidadeLigada('internal', ESTRANHO) === false && v.velocidadeLigada('internal', null) === false, "'internal' = só a lista exata da casa")
  chk(v.velocidadeLigada('off', DA_CASA) === false && v.velocidadeLigada('all', ESTRANHO) === true, "'off' desliga todos; 'all' liga todos")
  chk(v.CUTUCADA_DUPLA_3011 === 'internal' && v.FOLHA_ADIANTADA_3011 === 'internal', 'os dois consertos nascem em internal')
  // quando pedir a 2ª
  chk(v.pedeSegundaCutucada({ phase: 'processing', progress: 97, quality_review: true }) === true, 'juiz do grátis rodou agora (quality_review) → 2ª')
  chk(v.pedeSegundaCutucada({ phase: 'processing', progress: 98, safety_review: true }) === true, 'filtro de nudez estourou o corte (safety_review) → 2ª')
  chk(v.pedeSegundaCutucada({ phase: 'processing', progress: 98, reconcile: true, quality_review: true }) === false, 'acerto de crédito (reconcile) → nunca')
  chk(v.pedeSegundaCutucada({ phase: 'processing', progress: 60 }) === false, 'render ainda em curso → não')
  chk(v.pedeSegundaCutucada({ phase: 'completed', video_url: 'x' }) === false && v.pedeSegundaCutucada(null) === false && v.pedeSegundaCutucada('x') === false && v.pedeSegundaCutucada({ phase: 'failed', quality_review: true }) === false, 'pronto, falha, nada → não')
  // a cutucada dupla
  const contador = (respostas) => { let n = 0; const f = async () => { const x = respostas[Math.min(n, respostas.length - 1)]; n++; if (x instanceof Error) throw x; return x }; f.n = () => n; return f }
  const REV = { phase: 'processing', quality_review: true }
  const PRONTO = { phase: 'completed', video_url: 'https://x/v.mp4' }
  let c = contador([REV, PRONTO]); let res = await v.cutucarComSegunda(c, () => true)
  chk(c.n() === 2 && res.cutucadas === 2 && res.corpo === PRONTO, 'ligada: a 2ª sai na hora e entrega')
  c = contador([REV, REV, PRONTO]); res = await v.cutucarComSegunda(c, () => true)
  chk(c.n() === 2 && res.cutucadas === 2, 'nunca uma 3ª (a 2ª ainda em revisão espera o minuto seguinte)')
  c = contador([REV, PRONTO]); res = await v.cutucarComSegunda(c, () => false)
  chk(c.n() === 1 && res.cutucadas === 1 && res.corpo === REV, 'desligada: uma cutucada só (o de hoje)')
  c = contador([REV, PRONTO]); res = await v.cutucarComSegunda(c, async () => { throw new Error('banco') })
  chk(c.n() === 1, 'interruptor que falha = desligado')
  c = contador([{ phase: 'processing', progress: 60 }, PRONTO]); res = await v.cutucarComSegunda(c, () => true)
  chk(c.n() === 1, 'render em curso: não gasta a 2ª')
  let lido = 0
  c = contador([{ phase: 'processing', progress: 60 }]); await v.cutucarComSegunda(c, () => { lido++; return true })
  chk(lido === 0, 'o interruptor (e o e-mail da Fase 3) só é lido quando a 1ª pede a 2ª')
  c = contador([new Error('rota caiu')]); let lancou = false
  try { await v.cutucarComSegunda(c, () => true) } catch { lancou = true }
  chk(lancou, 'erro da 1ª sobe como sempre subiu (o catch do cron segue o de antes)')
  c = contador([REV, new Error('2ª caiu')]); lancou = false
  try { res = await v.cutucarComSegunda(c, () => true) } catch { lancou = true }
  chk(!lancou && res.corpo === REV && c.n() === 2, 'erro da 2ª não derruba a rodada (vale a 1ª)')
  // corpo da resposta
  const corpo = await v.corpoDaCutucada(new Response(JSON.stringify(REV)))
  chk(corpo && corpo.quality_review === true, 'lê o corpo da NextResponse')
  chk((await v.corpoDaCutucada(null)) === null && (await v.corpoDaCutucada(new Response('não-json'))) === null, 'corpo ilegível = null, sem lançar')
  // a chave da folha
  const base = { scenePrompt: 'character sheet of the old fisherman', styleSuffix: '', seed: 123, pollWindowMs: 15_000, aspect: '9:16' }
  const k = v.chaveDaFolha(base)
  chk(k === v.chaveDaFolha({ ...base }), 'mesmo pedido = mesma chave')
  for (const [campo, outro] of [['scenePrompt', base.scenePrompt + ' '], ['styleSuffix', 'x'], ['seed', 124], ['pollWindowMs', 12_000], ['aspect', '16:9']])
    chk(v.chaveDaFolha({ ...base, [campo]: outro }) !== k, `chave muda com ${campo}`)
  // o caderno
  const cad = v.novoCadernoDeFolhas()
  const p = Promise.resolve('https://fal/folha.png')
  cad.guardar(k, p)
  chk(cad.tamanho() === 1 && cad.tomar(v.chaveDaFolha({ ...base, seed: 9 })) === null, 'chave diferente não leva a adiantada')
  chk(cad.tomar(k) === p && cad.tomar(k) === null && cad.tamanho() === 0, 'a adiantada sai uma vez só (a folha nova do juiz gera de novo)')
  let solta = 0
  const ouvinte = () => { solta++ }
  process.on('unhandledRejection', ouvinte)
  const cad2 = v.novoCadernoDeFolhas()
  cad2.guardar('x', Promise.reject(new Error('fal fora')))
  await new Promise((r2) => setTimeout(r2, 20))
  process.off('unhandledRejection', ouvinte)
  chk(solta === 0, 'adiantada que falha e nunca é tomada não vira rejeição solta')
  const cad3 = v.novoCadernoDeFolhas()
  cad3.guardar('y', Promise.reject(new Error('fal fora')))
  let pegou = false
  try { await cad3.tomar('y') } catch { pegou = true }
  chk(pegou, 'quem toma a adiantada recebe a MESMA falha de sempre (o bloco trata como hoje)')
  return r
}

// A linha do tempo do cron: rota de status falsa com o portão do grátis (o juiz roda numa consulta e devolve pending).
async function provaLinhaDoTempo(v) {
  const r = []
  const chk = (c, n) => { checagens++; if (!c) r.push(n) }
  const rodar = async (ligado) => {
    let portao = 'novo'; let entregue = null; let consultas = 0
    const statusFalso = async (minuto) => {
      consultas++
      if (minuto < 0.5) return { phase: 'processing', progress: 60 } // o Creatomate leva ~28 s
      if (portao === 'novo') { portao = 'passou'; return { phase: 'processing', progress: 97, quality_review: true } } // juiz nesta consulta
      entregue = entregue ?? minuto; return { phase: 'completed', video_url: 'https://x/v.mp4' }
    }
    for (const minuto of [0, 1, 2, 3]) { // o compose sai no minuto 0; o cron passa a cada minuto
      if (entregue !== null) break
      await v.cutucarComSegunda(() => statusFalso(minuto), () => ligado)
    }
    return { entregue, consultas }
  }
  const hoje = await rodar(false)
  const novo = await rodar(true)
  chk(hoje.entregue === 2, `desligado: entrega no minuto 2 (os 120 s de hoje) — saiu ${hoje.entregue}`)
  chk(novo.entregue === 1, `ligado: entrega no minuto 1 — saiu ${novo.entregue}`)
  chk(novo.consultas === hoje.consultas, 'o mesmo número de GET no Creatomate, só que mais cedo')
  return r
}

function provaFios(src) {
  const r = []
  const chk = (c, n) => { checagens++; if (!c) r.push(n) }
  // o gatilho bate com o real
  chk(/if \(checked\) return \{ status: 'pending' \}/.test(src.gate), 'o portão do grátis devolve pending na consulta do juiz (a causa)')
  chk(/if \(gate\.status === 'pending'\) return NextResponse\.json\(\{ phase: 'processing', progress: 97, quality_review: true \}\)/.test(src.status), 'a rota responde quality_review no pending do portão (o gatilho)')
  chk(/return NextResponse\.json\(\{ phase: 'processing', progress: 98, safety_review: true \}\)/.test(src.status), 'a rota responde safety_review no corte do filtro de nudez')
  // cron
  const cr = src.cron
  const usos = cr.match(/await cutucarComSegunda\(async \(\) => corpoDaCutucada\(await composeStatusGet\(new NextRequest\(`\$\{APP_URL\}\/api\/compose\/status\/\$\{renderId\}`, \{ headers: serviceHeaders\(userId\) \}\), \{ params: \{ renderId \} \}\)\), /g) ?? []
  chk(usos.length === 2, `cron: Fase 2 e Fase 3 usam a cutucada dupla (${usos.length})`)
  chk(/\(\) => velocidadeLigada\(CUTUCADA_DUPLA_3011, email\)\) \/\/ KINEO-VELOCIDADE-3011/.test(cr), 'cron Fase 2: interruptor pelo e-mail da conta')
  chk(/async \(\) => velocidadeLigada\(CUTUCADA_DUPLA_3011, \(\(await admin\.from\('profiles'\)\.select\('email'\)\.eq\('id', userId\)\.maybeSingle\(\)\)\.data/.test(cr), 'cron Fase 3: interruptor pelo e-mail lido só quando preciso')
  const iF2 = cr.indexOf('// ── Fase 2: compose já existe')
  const iF3 = cr.indexOf('═══ FASE 3 — RESGATE DO CAMINHO COMPOSE')
  const iRel = cr.indexOf('let relinked = 0')
  const u1 = cr.indexOf('await cutucarComSegunda(')
  const u2 = cr.indexOf('await cutucarComSegunda(', u1 + 1)
  chk(iF2 > 0 && u1 > iF2 && u1 < iF3 && u2 > iF3 && u2 < iRel, 'cron: uma na Fase 2, uma na Fase 3, nenhuma no religamento')
  chk(/const statusReq = new NextRequest\(`\$\{APP_URL\}\/api\/compose\/status\/\$\{renderId\}`, \{ headers: serviceHeaders\(userId\) \}\)\n        await composeStatusGet\(statusReq, \{ params: \{ renderId \} \}\)\n        const \{ data: reborn \}/.test(cr), 'cron: o religamento segue com uma cutucada (não é caminho de espera)')
  // rota
  const ro = src.rota
  const iPago = ro.indexOf('      providerSubmissionMayExist = true\n      const STILL_POOL = 3\n')
  const iAd = ro.indexOf("      if (velocidadeLigada(FOLHA_ADIANTADA_3011, user.email) && qualidadeFilme.gerarFolha && !estrelaAtiva && !qualidadeHerdada) {")
  const iPool = ro.indexOf('      for (let start = 0; start < anchorCount && Date.now() < stillDeadline; start += STILL_POOL) {')
  chk(iPago > 0 && iAd > iPago && iAd < iPool, 'rota: a folha adiantada sai depois de marcar trabalho pago e antes do pool de fotos-base')
  chk(ro.lastIndexOf('    if (anchorActive) {\n', iAd) > ro.indexOf('const pedidoDaFolha3011 = '), 'rota: dentro do bloco pago (anchorActive), com o pedido já definido')
  chk(/elencoSemFichaCortada\(elencoDoAjuste, fichaCortada1311\)\.forEach\(\(f, i\) => \{ const pedido = pedidoDaFolha3011\(f, i, semNome3011\); folhasAdiantadas3011\.guardar\(chaveDaFolha\(pedido\), gerarStillDaCasa3011\(pedido\)\) \}\)/.test(ro), 'rota: o mesmo elenco do bloco da folha, a mesma régua do sem-nome')
  chk(/const semNome3011 = fichaSemNomeLigada\(FICHA_SEM_NOME_2511, user\.email\)/.test(ro) && /const folhaSemNome2511 = fichaSemNomeLigada\(FICHA_SEM_NOME_2511, user\.email\)/.test(ro), 'rota: sem-nome igual nos dois lugares')
  // o pedido adiantado = o objeto da linha da folha, campo a campo
  const linhaFolha = ro.split('\n').find((l) => l.includes('const folhasP = await Promise.all(elencoP.map((f, i) => qualidadeHerdada ? Promise.resolve(')) ?? ''
  const objFolha = (linhaFolha.match(/generateCinematicSceneStill\((\{ scenePrompt: .*? aspect: aspectRequested \})\)/) ?? [])[1] ?? 'X'
  const linhaPedido = ro.split('\n').find((l) => l.includes('const pedidoDaFolha3011 = ')) ?? ''
  const objPedido = (linhaPedido.match(/=> \((\{ scenePrompt: .*? aspect: aspectRequested \})\)/) ?? [])[1] ?? 'Y'
  chk(objFolha.replace('folhaSemNome2511', 'semNome') === objPedido, 'o pedido adiantado é o objeto da linha da folha, campo a campo e na mesma ordem')
  chk(linhaFolha.endsWith('// KINEO-QUALIDADE-TODOS-MOTORES-2910') && !linhaFolha.includes('3011'), 'a linha da folha ficou byte a byte')
  const iBloco = ro.indexOf('    if (qualidadeFilme.gerarFolha && anchorActive && !estrelaAtiva && elencoDaFolha1311.length > 0) {')
  const depois = ro.slice(ro.indexOf('\n', iBloco) + 1).split('\n')[0]
  chk(depois.startsWith('      const generateCinematicSceneStill: typeof gerarStillDaCasa3011 = (pedido) => folhasAdiantadas3011.tomar(chaveDaFolha(pedido)) ?? gerarStillDaCasa3011(pedido)'), 'a sombra é a 1ª linha do bloco da folha (sem zona morta) e cai no gerador de sempre')
  chk(/const gerarStillDaCasa3011 = generateCinematicSceneStill \/\/ KINEO-VELOCIDADE-3011/.test(ro), 'o gerador de sempre é guardado fora do bloco')
  return r
}

async function importarCopia(rel, mut) {
  const original = ler(rel)
  const mutado = mut(original)
  if (mutado === original) throw new Error(NAO_APLICOU + ' em ' + rel)
  const destino = join(RAIZ, dirname(rel), `__mutante_${Math.random().toString(36).slice(2)}.ts`)
  writeFileSync(destino, mutado)
  try { return await import(pathToFileURL(destino).href) } finally { unlinkSync(destino) }
}

const VEL = 'lib/velocidade3011.ts'
const v = await import(pathToFileURL(join(RAIZ, VEL)).href)
const NAO_APLICOU = 'mutante não aplicou'
const mudar = (texto, troca) => { const novo = troca(texto); if (novo === texto) throw new Error(NAO_APLICOU); return novo }
const fontes = () => ({ gate: ler('lib/free15GateServer.ts'), status: ler('app/api/compose/status/[renderId]/route.ts'), cron: ler('app/api/cron/finish-stranded-renders/route.ts'), rota: ler('app/api/generate-video-cinematic/route.ts') })

for (const f of await provaPura(v)) ok(false, f)
for (const f of await provaLinhaDoTempo(v)) ok(false, f)
for (const f of provaFios(fontes())) ok(false, f)
const checagensDoRamo = checagens

const mutantes = [
  ['reconcile também cutuca de novo', async () => provaPura(await importarCopia(VEL, (s) => s.replace("if (c.phase !== 'processing' || c.reconcile === true) return false", "if (c.phase !== 'processing') return false")))],
  ['só quality_review (nudez fica no minuto seguinte)', async () => provaPura(await importarCopia(VEL, (s) => s.replace('return c.quality_review === true || c.safety_review === true', 'return c.quality_review === true')))],
  ['2ª sem olhar o interruptor', async () => provaPura(await importarCopia(VEL, (s) => s.replace('if (!pode) return { cutucadas: 1, corpo: primeira }', '')))],
  ['nunca a 2ª', async () => provaLinhaDoTempo(await importarCopia(VEL, (s) => s.replace('if (!pedeSegundaCutucada(primeira)) return', 'if (true) return')))],
  ['erro da 2ª derruba a rodada', async () => provaPura(await importarCopia(VEL, (s) => s.replace('try { return { cutucadas: 2, corpo: await cutucar() } } catch { return { cutucadas: 2, corpo: primeira } }', 'return { cutucadas: 2, corpo: await cutucar() }')))],
  ['erro da 1ª engolido', async () => provaPura(await importarCopia(VEL, (s) => s.replace('const primeira = await cutucar()', 'const primeira = await cutucar().catch(() => null)')))],
  ["'internal' vale para qualquer conta", async () => provaPura(await importarCopia(VEL, (s) => s.replace("(modo === 'internal' && contaDaCasaExata(email))", "modo === 'internal'")))],
  ['chave sem a semente', async () => provaPura(await importarCopia(VEL, (s) => s.replace('return JSON.stringify([VELOCIDADE_3011_VERSAO, pedido ?? null])', 'return JSON.stringify([VELOCIDADE_3011_VERSAO, (pedido as { scenePrompt?: unknown } | null)?.scenePrompt ?? null])')))],
  ['caderno entrega duas vezes', async () => provaPura(await importarCopia(VEL, (s) => s.replace('if (p) m.delete(chave); return p', 'return p')))],
  ['rejeição solta no caderno', async () => provaPura(await importarCopia(VEL, (s) => s.replace('p.catch(() => undefined) /* sem rejeição solta: quem tomar recebe a mesma falha de sempre */; ', '')))],
  ['cutucada dupla ligada para todos', async () => provaPura(await importarCopia(VEL, (s) => s.replace("export const CUTUCADA_DUPLA_3011: ModoVelocidade3011 = 'internal'", "export const CUTUCADA_DUPLA_3011: ModoVelocidade3011 = 'all'")))],
  ['Fase 3 sem a cutucada dupla', async () => provaFios({ ...fontes(), cron: mudar(fontes().cron, (t) => t.replace(/(\/\/ KINEO-VELOCIDADE-3011 — a 2ª cutucada na hora, como na Fase 2[^\n]*\n)        await cutucarComSegunda\(async \(\) => corpoDaCutucada\(await composeStatusGet\(/, '$1        await (async (f) => f())(async () => corpoDaCutucada(await composeStatusGet(')) })],
  ['religamento também cutuca em dobro', async () => provaFios({ ...fontes(), cron: mudar(fontes().cron, (t) => t.replace('        await composeStatusGet(statusReq, { params: { renderId } })\n        const { data: reborn }', '        await cutucarComSegunda(async () => corpoDaCutucada(await composeStatusGet(statusReq, { params: { renderId } })), () => true)\n        const { data: reborn }')) })],
  ['folha adiantada sem o !qualidadeHerdada', async () => provaFios({ ...fontes(), rota: mudar(fontes().rota, (t) => t.replace('qualidadeFilme.gerarFolha && !estrelaAtiva && !qualidadeHerdada) {', 'qualidadeFilme.gerarFolha && !estrelaAtiva) {')) })],
  ['pedido adiantado com outra semente', async () => provaFios({ ...fontes(), rota: mudar(fontes().rota, (t) => t.replace('seed: (generationSeed + 7_919 * (101 + i)) % 2_147_483_647, pollWindowMs: 15_000, aspect: aspectRequested }) // KINEO-VELOCIDADE-3011', 'seed: (generationSeed + 7_919 * (201 + i)) % 2_147_483_647, pollWindowMs: 15_000, aspect: aspectRequested }) // KINEO-VELOCIDADE-3011')) })],
  ['folha adiantada antes de marcar trabalho pago', async () => provaFios({ ...fontes(), rota: mudar(fontes().rota, (t) => t.replace('      providerSubmissionMayExist = true\n      const STILL_POOL = 3\n', '      const STILL_POOL = 3\n').replace("        if (folhasAdiantadas3011.tamanho() > 0) console.log", "        providerSubmissionMayExist = true\n        if (folhasAdiantadas3011.tamanho() > 0) console.log")) })],
  ['sombra fora do começo do bloco', async () => provaFios({ ...fontes(), rota: mudar(fontes().rota, (t) => t.replace(/(\n      const generateCinematicSceneStill: typeof gerarStillDaCasa3011 = [^\n]*)(\n      const t0Personagem = Date\.now\(\)[^\n]*)/, '$2$1')) })],
  ['a linha da folha mudou', async () => provaFios({ ...fontes(), rota: mudar(fontes().rota, (t) => t.replace('styleSuffix: \'\', seed: (generationSeed + 7_919 * (101 + i)) % 2_147_483_647, pollWindowMs: 15_000, aspect: aspectRequested }))) // KINEO-QUALIDADE-TODOS-MOTORES-2910', 'styleSuffix: \'\', seed: (generationSeed + 7_919 * (101 + i)) % 2_147_483_647, pollWindowMs: 12_000, aspect: aspectRequested }))) // KINEO-QUALIDADE-TODOS-MOTORES-2910')) })],
]
let mortos = 0
for (const [nome, roda] of mutantes) {
  let r
  try { r = await roda() } catch (e) { const msg = e instanceof Error ? e.message : String(e); if (msg.startsWith(NAO_APLICOU)) { falhas.push('MUTANTE NÃO APLICOU: ' + nome); continue } r = ['exceção: ' + msg] }
  if (r.length > 0) mortos++
  else falhas.push(`MUTANTE VIVO: ${nome}`)
}
ok(mortos === mutantes.length, 'todos os mutantes morrem')

if (falhas.length) {
  console.error(`FALHOU (${falhas.length}):\n - ${falhas.join('\n - ')}`)
  process.exit(1)
}
console.log(`OK velocidade 30/11 — ${checagensDoRamo} verificações, ${mortos}/${mutantes.length} mutantes mortos`)
