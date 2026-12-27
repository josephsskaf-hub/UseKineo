// KINEO-VELOCIDADE-3011 — guardião dos dois consertos de tempo (cutucada dupla no cron e folha adiantada), com mutantes.
// O caso: filmes montados pelo cron (41 de 57 em 7 dias) saíam 120,0 s depois do compose; o Creatomate entrega em 25-30 s e o juiz do
// grátis guarda o veredito e devolve "pending" (lib/free15GateServer: "read the stored terminal verdict on the NEXT poll"); a aba
// cutuca de novo em 2,5 s, o cron só no minuto seguinte. E a folha de personagem só era pedida depois do pool de fotos-base.
// Prova, sem rede e sem chave:
//   1. régua pura (lib/velocidade3011): quando pedir a 2ª cutucada, 'internal' só da casa e 'all' para todos (1, 2 e 6 em 'all', 4 e 5 só na casa — CEO 30/11), a 2ª nunca vira 3ª,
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
  // REANCORADO 30/11 (CEO: revisor PODE IR + correções 191d91f2a) — 1, 2 e 6 não mudam a imagem e viram 'all'; 4 e 5 seguem só na casa
  chk(v.CUTUCADA_DUPLA_3011 === 'all' && v.CUTUCADA_CEDO_3011 === 'all' && v.NUDEZ_AO_LADO_3011 === 'all', "1, 2 e 6 em 'all' (CEO 30/11)")
  chk([v.CUTUCADA_DUPLA_3011, v.CUTUCADA_CEDO_3011, v.NUDEZ_AO_LADO_3011].every((m) => v.velocidadeLigada(m, ESTRANHO) && v.velocidadeLigada(m, null)), '1, 2 e 6: o cliente (e a conta sem e-mail) também passa')
  chk(v.FOLHA_ADIANTADA_3011 === 'internal' && v.FOTOS_COM_FOLHA_3011 === 'internal' && [v.FOLHA_ADIANTADA_3011, v.FOTOS_COM_FOLHA_3011].every((m) => v.velocidadeLigada(m, DA_CASA) && !v.velocidadeLigada(m, ESTRANHO)), '4 e 5 (mudam a imagem) seguem só na casa')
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
  chk(/\(\) => cabeCutucada\(inicioDaRodada3011, Date\.now\(\), maxDuration\) && velocidadeLigada\(CUTUCADA_DUPLA_3011, email\), async \(\) => comPrazo\(/.test(cr), 'cron Fase 2: interruptor pelo e-mail da conta (depois do teto da rodada)')
  chk(/async \(\) => cabeCutucada\(inicioDaRodada3011, Date\.now\(\), maxDuration\) && velocidadeLigada\(CUTUCADA_DUPLA_3011, \(\(await admin\.from\('profiles'\)\.select\('email'\)\.eq\('id', userId\)\.maybeSingle\(\)\)\.data/.test(cr), 'cron Fase 3: interruptor pelo e-mail lido só quando preciso (e só com folga)')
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
  // A herança pode pular a chamada. No ramo que gera, exigir a mesma requisição exata.
  const blocoFolha = ro.match(/const folhasP = await Promise\.all\(elencoP\.map\(\(f, i\) => \{[^\n]*KINEO-HERANCA-DO-PERSONAGEM-0612[\s\S]*?\}\)\) \/\/ KINEO-QUALIDADE-TODOS-MOTORES-2910/)?.[0] ?? ''
  const linhaFolha = blocoFolha.split('\n').find(l => l.includes('return qualidadeHerdada ? Promise.resolve(')) ?? ''
  const objFolha = (linhaFolha.match(/generateCinematicSceneStill\((\{ scenePrompt: .*? aspect: aspectRequested \})\)/) ?? [])[1] ?? 'X'
  const linhaPedido = ro.split('\n').find((l) => l.includes('const pedidoDaFolha3011 = ')) ?? ''
  const objPedido = (linhaPedido.match(/=> \((\{ scenePrompt: .*? aspect: aspectRequested \})\)/) ?? [])[1] ?? 'Y'
  chk(objFolha.replace('folhaSemNome2511', 'semNome') === objPedido, 'o pedido adiantado é o objeto da linha da folha, campo a campo e na mesma ordem')
  chk(linhaFolha.trim() === "return qualidadeHerdada ? Promise.resolve(referenciaDaCena(qualidadeHerdada, [f])?.url ?? null) : generateCinematicSceneStill(" + objFolha + ")" && blocoFolha.split('generateCinematicSceneStill(').length === 2, 'a chamada de folha preserva a via herdada e uma única geração')
  const iBloco = ro.indexOf('    if (qualidadeFilme.gerarFolha && anchorActive && !estrelaAtiva && elencoDaFolha1311.length > 0) {')
  const depois = ro.slice(ro.indexOf('\n', iBloco) + 1).split('\n')[0]
  chk(depois.startsWith('      const generateCinematicSceneStill: typeof gerarStillDaCasa3011 = (pedido) => folhasAdiantadas3011.tomar(chaveDaFolha(pedido)) ?? gerarStillDaCasa3011(pedido)'), 'a sombra é a 1ª linha do bloco da folha (sem zona morta) e cai no gerador de sempre')
  chk(/const gerarStillDaCasa3011 = generateCinematicSceneStill \/\/ KINEO-VELOCIDADE-3011/.test(ro), 'o gerador de sempre é guardado fora do bloco')
  return r
}

// ═══ (2) a cauda do cron: relógio falso; nunca passa de metade do maxDuration ═══
async function provaCauda(v, f = fontes(), vCedoOff = null) {
  const r = []
  const chk = (c, n) => { checagens++; if (!c) r.push(n) }
  const relogio = (t0) => { let t = t0; return { agora: () => t, dormir: async (ms) => { t += ms }, andar: (ms) => { t += ms } } }
  const REV = { phase: 'processing', quality_review: true }
  const PRONTO = { phase: 'completed' }
  // o realista: rodada de 3 s, compose aos 2 s; o juiz leva 20 s, a 2ª cutucada 10 s
  let rl = relogio(3_000); const inicios = []
  let n = 0
  let res = await v.cutucadaCedo({ inicioDaRodada: 0, maxDurationCronS: 300, filmes: [{ renderId: 'r', userId: 'u', email: DA_CASA, montadoEm: 2_000 }], agora: rl.agora, dormir: rl.dormir, cutucar: async () => { inicios.push(rl.agora()); n++; rl.andar(n === 1 ? 20_000 : 10_000); return n === 1 ? REV : PRONTO } })
  chk(res.motivo === 'feito' && res.cutucadas === 2 && inicios[0] === 2_000 + v.CEDO_ESPERA_MS, `realista: espera 35 s depois do compose e cutuca duas vezes (${JSON.stringify(res)})`)
  chk(res.fimMs === 67_000, `realista: a rodada fecha em 67 s (${res.fimMs})`)
  // conta de fora: com 'all' (CEO 30/11) ela também é cutucada; com o interruptor em 'off', nada
  rl = relogio(3_000); let tocou = 0
  res = await v.cutucadaCedo({ inicioDaRodada: 0, maxDurationCronS: 300, filmes: [{ renderId: 'r', userId: 'u', email: ESTRANHO, montadoEm: 2_000 }], agora: rl.agora, dormir: rl.dormir, cutucar: async () => { tocou++; return PRONTO } })
  chk(res.motivo === 'feito' && tocou === 1, "'all': a conta de fora também é cutucada 35 s depois do compose")
  if (vCedoOff) {
    rl = relogio(3_000); tocou = 0
    res = await vCedoOff.cutucadaCedo({ inicioDaRodada: 0, maxDurationCronS: 300, filmes: [{ renderId: 'r', userId: 'u', email: DA_CASA, montadoEm: 2_000 }], agora: rl.agora, dormir: async (ms) => { tocou++; await rl.dormir(ms) }, cutucar: async () => { tocou++; return PRONTO } })
    chk(res.motivo === 'nenhum' && tocou === 0 && res.fimMs === 3_000, "CUTUCADA_CEDO_3011 em 'off': nem a casa espera ou é cutucada (o interruptor manda)")
  }
  // rodada já longa: fica para a seguinte, sem dormir
  rl = relogio(95_000); tocou = 0
  res = await v.cutucadaCedo({ inicioDaRodada: 0, maxDurationCronS: 300, filmes: [{ renderId: 'r', userId: 'u', email: DA_CASA, montadoEm: 90_000 }], agora: rl.agora, dormir: async (ms) => { tocou++; await rl.dormir(ms) }, cutucar: async () => { tocou++; return PRONTO } })
  chk(res.motivo === 'sem_tempo' && tocou === 0, 'rodada de 95 s com compose aos 90 s: 125 + 60 > 150 → fica para a rodada seguinte, sem esperar')
  // a regra: 500 rodadas sorteadas, cada cutucada até o pior caso (60 s); nunca passa de 150 s e toda cutucada começa com folga
  let semente = 7
  const sorte = () => { semente = (semente * 1103515245 + 12345) % 2147483648; return semente / 2147483648 }
  let pior = 0, violou = 0
  for (let k = 0; k < 500; k++) {
    const t0 = Math.floor(sorte() * 140_000)
    rl = relogio(t0)
    const filmes = Array.from({ length: 1 + Math.floor(sorte() * 3) }, (_, i) => ({ renderId: 'r' + i, userId: 'u', email: DA_CASA, montadoEm: Math.floor(sorte() * t0) }))
    res = await v.cutucadaCedo({ inicioDaRodada: 0, maxDurationCronS: 300, filmes, agora: rl.agora, dormir: rl.dormir, cutucar: async () => { if (rl.agora() + 60_000 > 150_000) violou++; rl.andar(Math.floor(1 + sorte() * 59_999)); return sorte() < 0.6 ? REV : PRONTO } })
    pior = Math.max(pior, res.fimMs)
  }
  chk(violou === 0 && pior <= 150_000, `500 rodadas sorteadas: nenhuma cutucada sem folga e a pior rodada fecha em ${pior} ms (teto 150000)`)
  // a régua do teto bate com os maxDuration REAIS das duas rotas (medido nos arquivos)
  const md = (txt) => Number((txt.match(/^export const maxDuration = (\d+)$/m) ?? [])[1])
  chk(md(f.cron) === 300 && md(f.status) * 1000 === v.CUTUCADA_PIOR_MS, `teto medido: cron ${md(f.cron)} s; status ${md(f.status)} s = pior caso de uma cutucada`)
  chk(v.cabeCutucada(0, 90_000, 300) === true && v.cabeCutucada(0, 90_001, 300) === false, 'cabe: 90 s + 60 s = 150 s (metade de 300) e nem 1 ms a mais')
  // fios: a cauda vem depois de soltar a trava, com o maxDuration do cron; o compose do cron entra na lista
  const cr = f.cron
  const iSolta = cr.indexOf('    await vez.liberar() // KINEO-FILME-RAPIDO-1710\n  } // KINEO-FILME-RAPIDO-1710\n')
  const iCauda = cr.indexOf('const cauda = await cutucadaCedo({ inicioDaRodada: inicioDaRodada3011, maxDurationCronS: maxDuration, filmes: montadosAgora3011')
  chk(iSolta > 0 && iCauda > iSolta, 'a cauda roda depois de soltar a trava (a rodada seguinte não é pulada)')
  chk(/results\.push\(\{ generation: gen8, outcome: 'composed_server_side' \}\)\n        if \(rid\) montadosAgora3011\.push\(\{ renderId: rid, userId, email: email \|\| null, montadoEm: Date\.now\(\) \}\)/.test(cr), 'o filme que o cron monta entra na cauda, com o relógio do compose')
  chk(/const inicioDaRodada3011 = Date\.now\(\)/.test(cr) && cr.indexOf('const inicioDaRodada3011 = Date.now()') < cr.indexOf('const vez = await tomarVezDoCron('), 'o relógio da rodada começa antes da trava')
  return r
}

// ═══ (5) 8 vagas, recuo para 4 no 429 (dublê) ═══
async function provaVagas(v, f = fontes()) {
  const r = []
  const chk = (c, n) => { checagens++; if (!c) r.push(n) }
  const off = v.novasVagasDaFolha(false)
  chk(off.largura === 4 && [0, 1, 2, 3].every((i) => off.segue(i)), "'off'/cliente: 4 vagas, como sempre")
  // a fila do bloco da folha, com o laço da rota e um dublê da fal que devolve o 429 (a forma que pedir() devolve: envioFalhou) na 3ª cena
  const rodar = async (ligada, cena429) => {
    const vagas = v.novasVagasDaFolha(ligada)
    const fila = Array.from({ length: 40 }, (_, i) => i)
    let ativas = 0, picoAntes = 0, novasDepois = 0, picoDepois = 0, feitas = 0, apos429 = false
    const vagasDepois = new Set()
    const gerar = async (c, vaga) => {
      ativas++
      if (apos429) { novasDepois++; vagasDepois.add(vaga); picoDepois = Math.max(picoDepois, ativas) } else picoAntes = Math.max(picoAntes, ativas)
      await new Promise((res) => setTimeout(res, 5 + (c % 3)))
      ativas--; feitas++
      if (c === cena429) { apos429 = true; return { url: null, motivo: 'provider_failed', envioFalhou: true } }
      return { url: 'https://fal/s' + c + '.png', motivo: 'ok' }
    }
    const trabalhador = async (vaga = 0) => { while (fila.length > 0 && vagas.segue(vaga)) { const c = fila.shift(); const res = await gerar(c, vaga); if (res.envioFalhou) vagas.bateu() } }
    await Promise.all(Array.from({ length: Math.min(vagas.largura, fila.length) }, (_, vaga) => trabalhador(vaga)))
    return { picoAntes, picoDepois, novasDepois, feitas, recuou: vagas.recuou(), vagasDepois: [...vagasDepois] }
  }
  const sem = await rodar(true, -1)
  chk(sem.picoAntes === 8 && sem.feitas === 40 && !sem.recuou, `ligada sem limite: 8 de uma vez (${sem.picoAntes}), as 40 cenas feitas`)
  const com = await rodar(true, 2)
  chk(com.recuou && com.feitas === 40, '429 na 3ª cena: recua e ainda faz todas as cenas')
  chk(com.novasDepois > 0 && com.vagasDepois.every((x) => x < 4), `depois do 429 só as vagas 0-3 pegam cena nova (${com.novasDepois} cenas, vagas ${com.vagasDepois.join(',')})`)
  const vagas = v.novasVagasDaFolha(true); vagas.bateu()
  chk([4, 5, 6, 7].every((i) => !vagas.segue(i)) && [0, 1, 2, 3].every((i) => vagas.segue(i)), 'depois do limite: vagas 4-7 param, 0-3 seguem')
  const desl = await rodar(false, -1)
  chk(desl.picoAntes === 4, `desligada: 4 de uma vez (${desl.picoAntes})`)
  chk(/return \{ url: null, motivo: 'provider_failed', envioFalhou: true \}/.test(f.ajuste), 'o dublê tem a forma real: o envio que lança (429/limite) vira envioFalhou')
  // fios na rota
  const ro = f.rota
  chk(/const vagasP3011 = novasVagasDaFolha\(velocidadeLigada\(FOTOS_COM_FOLHA_3011, user\.email\)\)/.test(ro), 'rota: vagas pelo interruptor da conta')
  chk(/const trabalhadorP = async \(vaga = 0 \/\* KINEO-VELOCIDADE-3011 \*\/\) => \{ while \(filaP\.length > 0 && Date\.now\(\) < prazoP && vagasP3011\.segue\(vaga\)/.test(ro), 'rota: a vaga extra para quando bateu no limite')
  chk(/motivosP\[r\.motivo\] = \(motivosP\[r\.motivo\] \?\? 0\) \+ 1; if \(r\.envioFalhou\) vagasP3011\.bateu\(\)/.test(ro), 'rota: envio que falhou marca o limite')
  chk(/Array\.from\(\{ length: Math\.min\(vagasP3011\.largura, filaP\.length\) \}, \(_, vaga\) => trabalhadorP\(vaga\)\)/.test(ro), 'rota: o pool usa a largura do interruptor')
  return r
}

// ═══ (6) nudez ao lado do juiz: mesma chave, guardado uma vez, lido na seguinte ═══
async function provaNudezAoLado(vn, f = fontes()) {
  const r = []
  const chk = (c, n) => { checagens++; if (!c) r.push(n) }
  const linhas = new Map()
  const db = { from: () => ({ select: () => ({ eq: (_c, id) => ({ maybeSingle: async () => ({ data: linhas.has(id) ? { metadata: linhas.get(id).metadata } : null, error: null }) }) }), upsert: async (row) => { if (!linhas.has(row.id)) linhas.set(row.id, row); return { error: null } }, insert: async () => ({ error: null }) }) }
  let lidas = 0
  const deps = { extrair: async () => ({ quadros: Array.from({ length: 8 }, (_, i) => ({ url: `https://fal.media/files/q${i}.jpg`, t: i * 2 })), pedidos: 8, ms: 3000, usd: 0.003 }), ler: async () => { lidas++; return { sexual: 0.0002, flagged: false } } }
  const args = { db, userId: 'u', superficie: 'film', ref: 'rid', videoUrl: 'https://f002.backblazeb2.com/file/creatomate-x/rid.mp4', segundos: 16, path: '/api/compose/status', meta: {} }
  const aoLado = await vn.portaoDeNudez({ ...args, deps })
  const lidasAoLado = lidas
  const depois = await vn.portaoDeNudez({ ...args, deps })
  chk(aoLado.acao === 'entrega' && !aoLado.deCache && depois.deCache && lidas === lidasAoLado, 'o portão de baixo lê o veredito que o de cima guardou (sem reler quadros)')
  const outraUrl = await vn.portaoDeNudez({ ...args, videoUrl: args.videoUrl.replace('rid.mp4', 'rid-reparo.mp4'), deps })
  chk(!outraUrl.deCache && lidas > lidasAoLado, 'juiz que refez a cena (url nova) = confere de novo')
  const st = f.status
  const iLado = st.indexOf('const nudezAoLado3011 = velocidadeLigada(NUDEZ_AO_LADO_3011, user.email)')
  const iGate = st.indexOf('const gate = await runFree15Gate({ ...ctx, media: { url: state.url')
  const iEspera = st.indexOf('if (nudezAoLado3011) await nudezAoLado3011')
  const iPend = st.indexOf("if (gate.status === 'pending') return NextResponse.json({ phase: 'processing', progress: 97, quality_review: true })")
  chk(iLado > 0 && iLado < iGate && iGate < iEspera && iEspera < iPend, 'ao lado: começa antes do juiz e é esperado antes de qualquer resposta')
  const chamada = (i) => { const j = st.indexOf('portaoDeNudez({ db: ', i); return st.slice(j, st.indexOf('})', j)) }
  const lado = chamada(iLado), baixo = chamada(st.indexOf('const nudez = await portaoDeNudez('))
  const campos = (c) => ['superficie', 'ref', 'path', 'userId'].map((k) => (c.match(new RegExp(k + ': ([^,]+)')) ?? [])[1])
  chk(JSON.stringify(campos(lado)) === JSON.stringify(campos(baixo)) && /videoUrl: nudezUrlAoLado/.test(lado) && /const nudezUrlAoLado = state\.url/.test(st) && /videoUrl: state\.url/.test(baixo), 'mesma chave nos dois (film + render + url do arquivo)')
  return r
}

// ═══ [revisor independente 30/11] 1: teto também na 2ª das fases 2 e 3 · 2: prazo real · 3: interruptores independentes · 4: nudez ao lado uma vez por url ═══
async function provaRevisor(v, vn, f = fontes(), vDuplaOff = null) {
  const r = []
  const chk = (c, n) => { checagens++; if (!c) r.push(n) }
  const REV = { phase: 'processing', quality_review: true }
  const PRONTO = { phase: 'completed' }
  // (2) prazo REAL, com relógio de verdade
  const nunca = new Promise(() => {})
  let t = Date.now()
  const estourou = await Promise.race([v.comPrazo(nunca, 30, 'estourou'), new Promise((res) => setTimeout(() => res('PRESO'), 1_000))]) // o guardião nunca trava: comPrazo que não corta = PRESO
  chk(estourou === 'estourou' && Date.now() - t < 1_000, 'comPrazo: a cutucada que não volta é cortada no prazo')
  chk((await v.comPrazo(Promise.resolve('ok'), 30, 'x')) === 'ok', 'comPrazo: a que volta antes vale')
  let solta = 0; const ouvinte = () => { solta++ }; process.on('unhandledRejection', ouvinte)
  await v.comPrazo(new Promise((_, rej) => setTimeout(() => rej(new Error('tarde')), 40)), 10, null)
  await new Promise((res) => setTimeout(res, 80)); process.off('unhandledRejection', ouvinte)
  chk(solta === 0, 'comPrazo: a que perdeu a corrida e falhou depois não vira rejeição solta')
  // (2) a cauda com cutucadas que demoram até 180 s: o prazo (relógio falso) corta em 60 s e a rodada nunca passa de 150 s
  let semente = 11
  const sorte = () => { semente = (semente * 1103515245 + 12345) % 2147483648; return semente / 2147483648 }
  let pior = 0, violou = 0
  for (let k = 0; k < 500; k++) {
    let tf = Math.floor(sorte() * 140_000)
    const agora = () => tf
    let inicioDaCutucada = 0 // a cutucada falsa gasta o tempo INTEIRO dela no relógio; o prazo falso devolve o relógio ao corte (sem prazo, a rodada passa)
    const prazoFalso = async (p, ms, aoEstourar) => { const t0 = inicioDaCutucada; const x = await p; if (tf - t0 > ms) { tf = t0 + ms; return aoEstourar } return x }
    const filmes = Array.from({ length: 1 + Math.floor(sorte() * 3) }, (_, i) => ({ renderId: 'r' + i, userId: 'u', email: DA_CASA, montadoEm: Math.floor(sorte() * tf) }))
    const res = await v.cutucadaCedo({ inicioDaRodada: 0, maxDurationCronS: 300, filmes, agora, dormir: async (ms) => { tf += ms }, comPrazo: prazoFalso, cutucar: async () => { if (tf + 60_000 > 150_000) violou++; inicioDaCutucada = tf; tf += Math.floor(1 + sorte() * 180_000); return sorte() < 0.6 ? REV : PRONTO } })
    pior = Math.max(pior, res.fimMs)
  }
  chk(violou === 0 && pior <= 150_000, `cauda com cutucadas de até 180 s: o prazo corta em 60 s e a pior rodada fecha em ${pior} ms (teto 150000)`)
  chk(/\(a\.comPrazo \?\? comPrazo\)\(a\.cutucar\(f\), CUTUCADA_PIOR_MS, null\)/.test(ler('lib/velocidade3011.ts')), 'cauda: toda cutucada passa pelo prazo real (o relógio falso só entra no guardião)')
  // (3) interruptores independentes: com a DUPLA em 'off', a cauda cutuca uma vez só
  if (vDuplaOff) {
    let tf = 3_000; let n = 0
    const res = await vDuplaOff.cutucadaCedo({ inicioDaRodada: 0, maxDurationCronS: 300, filmes: [{ renderId: 'r', userId: 'u', email: DA_CASA, montadoEm: 2_000 }], agora: () => tf, dormir: async (ms) => { tf += ms }, cutucar: async () => { n++; tf += 20_000; return REV } })
    chk(res.cutucadas === 1 && n === 1, `CUTUCADA_DUPLA_3011 em 'off': a cauda (CEDO ligada) cutuca uma vez só (${n})`)
  }
  {
    let tf = 3_000; let n = 0
    const res = await v.cutucadaCedo({ inicioDaRodada: 0, maxDurationCronS: 300, filmes: [{ renderId: 'r', userId: 'u', email: DA_CASA, montadoEm: 2_000 }], agora: () => tf, dormir: async (ms) => { tf += ms }, cutucar: async () => { n++; tf += 20_000; return REV } })
    chk(res.cutucadas === 2 && n === 2, 'as duas ligadas: a cauda cutuca duas vezes')
  }
  // (1) a 2ª das fases 2 e 3: o teto da rodada e o prazo real, nos dois lugares
  const cr = f.cron
  const fase2 = cr.split('\n').find((l) => l.includes('() => cabeCutucada(inicioDaRodada3011, Date.now(), maxDuration) && velocidadeLigada(CUTUCADA_DUPLA_3011, email), async () => comPrazo(composeStatusGet(')) ?? ''
  const fase3 = cr.split('\n').find((l) => l.includes("async () => cabeCutucada(inicioDaRodada3011, Date.now(), maxDuration) && velocidadeLigada(CUTUCADA_DUPLA_3011, ((await admin.from('profiles')")) ?? ''
  chk(fase2.includes('.then(corpoDaCutucada), CUTUCADA_PIOR_MS, null))'), 'Fase 2: a 2ª só com folga na rodada e com prazo de 60 s')
  chk(fase3.includes('.then(corpoDaCutucada), CUTUCADA_PIOR_MS, null))'), 'Fase 3: idem (o e-mail só é lido se houver folga)')
  chk(/resposta3011 = await rodadaDoResgate\(req, montadosAgora3011, inicioDaRodada3011\)/.test(cr) && /async function rodadaDoResgate\(req: NextRequest, montadosAgora3011: FilmeDoCron\[\] = \[\] \/\* KINEO-VELOCIDADE-3011 \*\/, inicioDaRodada3011: number = Date\.now\(\)/.test(cr), 'a rodada recebe o MESMO relógio da trava')
  // executado: a 2ª com o teto da rodada — rodada em 100 s não cabe (100 + 60 > 150), em 80 s cabe
  for (const [em, espera] of [[100_000, 1], [80_000, 2]]) {
    let n = 0
    await v.cutucarComSegunda(async () => { n++; return REV }, () => v.cabeCutucada(0, em, 300) && v.velocidadeLigada(v.CUTUCADA_DUPLA_3011, DA_CASA), async () => { n++; return PRONTO })
    chk(n === espera, `2ª das fases com a rodada em ${em / 1000} s: ${espera} cutucada(s) (${n})`)
  }
  // (4) nudez ao lado: uma vez por url
  const linhas = new Map(); let falha = false
  const db = { from: () => ({
    select: () => ({ eq: (_c, id) => ({ maybeSingle: async () => ({ data: linhas.has(id) ? { metadata: linhas.get(id).metadata } : null, error: null }) }), in: (_c, ids) => ({ limit: async () => (falha ? { data: null, error: { message: 'fora' } } : { data: ids.filter((i) => linhas.has(i)).map((id) => ({ id })), error: null }) }) }),
    upsert: async (row) => { if (!linhas.has(row.id)) linhas.set(row.id, row); return { error: null } }, insert: async () => ({ error: null }),
  }) }
  const url = 'https://f002.backblazeb2.com/file/creatomate-x/r9.mp4'
  chk((await vn.nudezJaTentada(db, 'film', 'r9', url)) === false, 'url nova: ainda não tentada (confere ao lado)')
  await vn.portaoDeNudez({ db, userId: 'u', superficie: 'film', ref: 'r9', videoUrl: url, segundos: 16, path: '/t', deps: { extrair: async () => ({ quadros: [{ url: 'https://fal.media/files/q0.jpg', t: 0 }], pedidos: 1, ms: 1, usd: 0 }), ler: async () => ({ sexual: 0.0001, flagged: false }) } })
  chk((await vn.nudezJaTentada(db, 'film', 'r9', url)) === true, 'depois do veredito: não confere de novo ao lado')
  chk((await vn.nudezJaTentada(db, 'film', 'r9', url.replace('r9.mp4', 'r9b.mp4'))) === false && (await vn.nudezJaTentada(db, 'clip', 'r9', url)) === false, 'outra url ou outra superfície: chave nova')
  await vn.portaoDeNudez({ db, userId: 'u', superficie: 'film', ref: 'r10', videoUrl: url, segundos: 16, path: '/t', deps: { extrair: async () => null, ler: async () => ({ sexual: null, flagged: null }) } })
  chk((await vn.nudezJaTentada(db, 'film', 'r10', url)) === true, 'tentou e ficou sem conferir (marca de espera): os recomeços ficam com o portão de baixo')
  falha = true
  chk((await vn.nudezJaTentada(db, 'film', 'r11', url)) === true, 'banco fora: conta como tentada (não gasta a fal às cegas)')
  const st = f.status
  chk(/\(await nudezJaTentada\(cinematicAdmin, 'film', renderId, nudezUrlAoLado\)\) \? null \/\*[^*]*\*\/ : portaoDeNudez\(\{ db: cinematicAdmin, userId: user\.id, superficie: 'film', ref: renderId, videoUrl: nudezUrlAoLado/.test(st), "ao lado: só confere se a MESMA chave (film + render + url) ainda não foi tentada")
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
const vn = await import(pathToFileURL(join(RAIZ, 'lib/safety/videoNudity.ts')).href)
const NAO_APLICOU = 'mutante não aplicou'
const mudar = (texto, troca) => { const novo = troca(texto); if (novo === texto) throw new Error(NAO_APLICOU); return novo }
const fontes = () => ({ ajuste: ler('lib/cinematic/personagemAjusteServer.ts'), gate: ler('lib/free15GateServer.ts'), status: ler('app/api/compose/status/[renderId]/route.ts'), cron: ler('app/api/cron/finish-stranded-renders/route.ts'), rota: ler('app/api/generate-video-cinematic/route.ts') })

for (const f of await provaPura(v)) ok(false, f)
for (const f of await provaLinhaDoTempo(v)) ok(false, f)
for (const f of provaFios(fontes())) ok(false, f)
const vCedoOff = await importarCopia(VEL, (s) => s.replace("export const CUTUCADA_CEDO_3011: ModoVelocidade3011 = 'all'", "export const CUTUCADA_CEDO_3011: ModoVelocidade3011 = 'off'"))
for (const f of await provaCauda(v, fontes(), vCedoOff)) ok(false, f)
for (const f of await provaVagas(v)) ok(false, f)
for (const f of await provaNudezAoLado(vn)) ok(false, f)
const vDuplaOff = await importarCopia(VEL, (s) => s.replace("export const CUTUCADA_DUPLA_3011: ModoVelocidade3011 = 'all'", "export const CUTUCADA_DUPLA_3011: ModoVelocidade3011 = 'off'"))
for (const f of await provaRevisor(v, vn, fontes(), vDuplaOff)) ok(false, f)
const checagensDoRamo = checagens

const mutantes = [
  ['cauda com o maxDuration inteiro (não a metade)', async () => provaCauda(await importarCopia(VEL, (s) => s.replace('return agora - inicioDaRodada + CUTUCADA_PIOR_MS <= (maxDurationCronS * 1000) / 2', 'return agora - inicioDaRodada + CUTUCADA_PIOR_MS <= maxDurationCronS * 1000')))],
  ['pior caso da cutucada de 30 s', async () => provaCauda(await importarCopia(VEL, (s) => s.replace('export const CUTUCADA_PIOR_MS = 60_000', 'export const CUTUCADA_PIOR_MS = 30_000')))],
  ['2ª cutucada da cauda sem olhar o teto', async () => provaCauda(await importarCopia(VEL, (s) => s.replace('() => velocidadeLigada(CUTUCADA_DUPLA_3011, f.email) && cabeCutucada(a.inicioDaRodada, a.agora(), a.maxDurationCronS)).catch(() => null)', '() => velocidadeLigada(CUTUCADA_DUPLA_3011, f.email)).catch(() => null)')))],
  ['cauda não espera os 35 s', async () => provaCauda(await importarCopia(VEL, (s) => s.replace('export const CEDO_ESPERA_MS = 35_000', 'export const CEDO_ESPERA_MS = 0')))],
  ['cauda ignora o interruptor dela', async () => { const solto = (s) => s.replace('const filmes = a.filmes.filter((f) => velocidadeLigada(CUTUCADA_CEDO_3011, f.email))', 'const filmes = a.filmes.slice()'); return provaCauda(await importarCopia(VEL, solto), fontes(), await importarCopia(VEL, (s) => solto(s).replace("export const CUTUCADA_CEDO_3011: ModoVelocidade3011 = 'all'", "export const CUTUCADA_CEDO_3011: ModoVelocidade3011 = 'off'"))) }],
  ['cauda segurando a trava', async () => provaCauda(v, { ...fontes(), cron: mudar(fontes().cron, (t) => t.replace('    await vez.liberar() // KINEO-FILME-RAPIDO-1710\n  } // KINEO-FILME-RAPIDO-1710\n', '  } // KINEO-FILME-RAPIDO-1710\n').replace('  return resposta3011 // KINEO-VELOCIDADE-3011', '  await vez.liberar()\n  return resposta3011 // KINEO-VELOCIDADE-3011')) })],
  ['vagas extras ignoram o limite', async () => provaVagas(await importarCopia(VEL, (s) => s.replace('segue: (vaga) => vaga < VAGAS_DE_SEMPRE || !limite,', 'segue: () => true,')))],
  ['ligada com 4 vagas', async () => provaVagas(await importarCopia(VEL, (s) => s.replace('largura: ligada ? VAGAS_CHEIAS : VAGAS_DE_SEMPRE,', 'largura: VAGAS_DE_SEMPRE,')))],
  ['rota não marca o limite', async () => provaVagas(v, { ...fontes(), rota: mudar(fontes().rota, (t) => t.replace(' if (r.envioFalhou) vagasP3011.bateu()', '')) })],
  ['nudez ao lado depois do juiz', async () => provaNudezAoLado(vn, { ...fontes(), status: mudar(fontes().status, (t) => t.replace(/(\n          const nudezAoLado3011 = [^\n]*)(\n          const gate = await runFree15Gate\([^\n]*)/, '$2$1')) })],
  ['nudez ao lado sem esperar', async () => provaNudezAoLado(vn, { ...fontes(), status: mudar(fontes().status, (t) => t.replace('          if (nudezAoLado3011) await nudezAoLado3011 // KINEO-VELOCIDADE-3011\n', '')) })],
  ['nudez ao lado com outra chave', async () => provaNudezAoLado(vn, { ...fontes(), status: mudar(fontes().status, (t) => t.replace("portaoDeNudez({ db: cinematicAdmin, userId: user.id, superficie: 'film', ref: renderId, videoUrl: nudezUrlAoLado", "portaoDeNudez({ db: cinematicAdmin, userId: user.id, superficie: 'clip', ref: renderId, videoUrl: nudezUrlAoLado")) })],
  ['Fase 2: 2ª sem o teto da rodada', async () => provaRevisor(v, vn, { ...fontes(), cron: mudar(fontes().cron, (t) => t.replace('() => cabeCutucada(inicioDaRodada3011, Date.now(), maxDuration) && velocidadeLigada(CUTUCADA_DUPLA_3011, email)', '() => velocidadeLigada(CUTUCADA_DUPLA_3011, email)')) })],
  ['Fase 3: 2ª sem o teto da rodada', async () => provaRevisor(v, vn, { ...fontes(), cron: mudar(fontes().cron, (t) => t.replace("async () => cabeCutucada(inicioDaRodada3011, Date.now(), maxDuration) && velocidadeLigada(CUTUCADA_DUPLA_3011, ((await admin", "async () => velocidadeLigada(CUTUCADA_DUPLA_3011, ((await admin")) })],
  ['Fase 2: 2ª sem prazo', async () => provaRevisor(v, vn, { ...fontes(), cron: mudar(fontes().cron, (t) => t.replace('velocidadeLigada(CUTUCADA_DUPLA_3011, email), async () => comPrazo(composeStatusGet(', 'velocidadeLigada(CUTUCADA_DUPLA_3011, email), async () => (async (x) => x)(composeStatusGet(')) })],
  ['rodada sem o relógio da trava', async () => provaRevisor(v, vn, { ...fontes(), cron: mudar(fontes().cron, (t) => t.replace('resposta3011 = await rodadaDoResgate(req, montadosAgora3011, inicioDaRodada3011)', 'resposta3011 = await rodadaDoResgate(req, montadosAgora3011)')) })],
  ['comPrazo nunca corta', async () => provaRevisor(await importarCopia(VEL, (s) => s.replace('try { return await Promise.race([p, estouro]) }', 'try { return await p }')), vn)],
  ['cauda sem prazo', async () => provaRevisor(await importarCopia(VEL, (s) => s.replace('return (a.comPrazo ?? comPrazo)(a.cutucar(f), CUTUCADA_PIOR_MS, null)', 'return a.cutucar(f)')), vn)],
  ['cauda ignora o interruptor da dupla', async () => { const solto = (s) => s.replace('() => velocidadeLigada(CUTUCADA_DUPLA_3011, f.email) && cabeCutucada(', '() => cabeCutucada('); return provaRevisor(await importarCopia(VEL, solto), vn, fontes(), await importarCopia(VEL, (s) => solto(s).replace("export const CUTUCADA_DUPLA_3011: ModoVelocidade3011 = 'all'", "export const CUTUCADA_DUPLA_3011: ModoVelocidade3011 = 'off'"))) }],
  ['nudezJaTentada: banco fora = confere às cegas', async () => provaRevisor(v, await importarCopia('lib/safety/videoNudity.ts', (s) => s.replace('    if (error) return true\n    return (data ?? []).length > 0\n  } catch {\n    return true', '    if (error) return false\n    return (data ?? []).length > 0\n  } catch {\n    return false')))],
  ['nudezJaTentada esquece a espera', async () => provaRevisor(v, await importarCopia('lib/safety/videoNudity.ts', (s) => s.replace(".in('id', [idVeredito, idEspera])", ".in('id', [idVeredito])")))],
  ['ao lado sem conferir se já tentou', async () => provaRevisor(v, vn, { ...fontes(), status: mudar(fontes().status, (t) => t.replace("(await nudezJaTentada(cinematicAdmin, 'film', renderId, nudezUrlAoLado)) ? null", "false ? null")) })],
  ['reconcile também cutuca de novo', async () => provaPura(await importarCopia(VEL, (s) => s.replace("if (c.phase !== 'processing' || c.reconcile === true) return false", "if (c.phase !== 'processing') return false")))],
  ['só quality_review (nudez fica no minuto seguinte)', async () => provaPura(await importarCopia(VEL, (s) => s.replace('return c.quality_review === true || c.safety_review === true', 'return c.quality_review === true')))],
  ['2ª sem olhar o interruptor', async () => provaPura(await importarCopia(VEL, (s) => s.replace('if (!pode) return { cutucadas: 1, corpo: primeira }', '')))],
  ['nunca a 2ª', async () => provaLinhaDoTempo(await importarCopia(VEL, (s) => s.replace('if (!pedeSegundaCutucada(primeira)) return', 'if (true) return')))],
  ['erro da 2ª derruba a rodada', async () => provaPura(await importarCopia(VEL, (s) => s.replace('try { return { cutucadas: 2, corpo: await segunda() } } catch { return { cutucadas: 2, corpo: primeira } }', 'return { cutucadas: 2, corpo: await segunda() }')))],
  ['erro da 1ª engolido', async () => provaPura(await importarCopia(VEL, (s) => s.replace('const primeira = await cutucar()', 'const primeira = await cutucar().catch(() => null)')))],
  ["'internal' vale para qualquer conta", async () => provaPura(await importarCopia(VEL, (s) => s.replace("(modo === 'internal' && contaDaCasaExata(email))", "modo === 'internal'")))],
  ['chave sem a semente', async () => provaPura(await importarCopia(VEL, (s) => s.replace('return JSON.stringify([VELOCIDADE_3011_VERSAO, pedido ?? null])', 'return JSON.stringify([VELOCIDADE_3011_VERSAO, (pedido as { scenePrompt?: unknown } | null)?.scenePrompt ?? null])')))],
  ['caderno entrega duas vezes', async () => provaPura(await importarCopia(VEL, (s) => s.replace('if (p) m.delete(chave); return p', 'return p')))],
  ['rejeição solta no caderno', async () => provaPura(await importarCopia(VEL, (s) => s.replace('p.catch(() => undefined) /* sem rejeição solta: quem tomar recebe a mesma falha de sempre */; ', '')))],
  ['cutucada dupla volta a só a casa', async () => provaPura(await importarCopia(VEL, (s) => s.replace("export const CUTUCADA_DUPLA_3011: ModoVelocidade3011 = 'all'", "export const CUTUCADA_DUPLA_3011: ModoVelocidade3011 = 'internal'")))],
  ['cutucada cedo volta a só a casa', async () => provaPura(await importarCopia(VEL, (s) => s.replace("export const CUTUCADA_CEDO_3011: ModoVelocidade3011 = 'all'", "export const CUTUCADA_CEDO_3011: ModoVelocidade3011 = 'internal'")))],
  ['nudez ao lado volta a só a casa', async () => provaPura(await importarCopia(VEL, (s) => s.replace("export const NUDEZ_AO_LADO_3011: ModoVelocidade3011 = 'all'", "export const NUDEZ_AO_LADO_3011: ModoVelocidade3011 = 'internal'")))],
  ['folha adiantada vira para todos', async () => provaPura(await importarCopia(VEL, (s) => s.replace("export const FOLHA_ADIANTADA_3011: ModoVelocidade3011 = 'internal'", "export const FOLHA_ADIANTADA_3011: ModoVelocidade3011 = 'all'")))],
  ['8 vagas viram para todos', async () => provaPura(await importarCopia(VEL, (s) => s.replace("export const FOTOS_COM_FOLHA_3011: ModoVelocidade3011 = 'internal'", "export const FOTOS_COM_FOLHA_3011: ModoVelocidade3011 = 'all'")))],
  ['Fase 3 sem a cutucada dupla', async () => provaFios({ ...fontes(), cron: mudar(fontes().cron, (t) => t.replace(/(\/\/ KINEO-VELOCIDADE-3011 — a 2ª cutucada na hora, como na Fase 2[^\n]*\n)        await cutucarComSegunda\(async \(\) => corpoDaCutucada\(await composeStatusGet\(/, '$1        await (async (f) => f())(async () => corpoDaCutucada(await composeStatusGet(')) })],
  ['religamento também cutuca em dobro', async () => provaFios({ ...fontes(), cron: mudar(fontes().cron, (t) => t.replace('        await composeStatusGet(statusReq, { params: { renderId } })\n        const { data: reborn }', '        await cutucarComSegunda(async () => corpoDaCutucada(await composeStatusGet(statusReq, { params: { renderId } })), () => true)\n        const { data: reborn }')) })],
  ['folha adiantada sem o !qualidadeHerdada', async () => provaFios({ ...fontes(), rota: mudar(fontes().rota, (t) => t.replace('qualidadeFilme.gerarFolha && !estrelaAtiva && !qualidadeHerdada) {', 'qualidadeFilme.gerarFolha && !estrelaAtiva) {')) })],
  ['pedido adiantado com outra semente', async () => provaFios({ ...fontes(), rota: mudar(fontes().rota, (t) => t.replace('seed: (generationSeed + 7_919 * (101 + i)) % 2_147_483_647, pollWindowMs: 15_000, aspect: aspectRequested }) // KINEO-VELOCIDADE-3011', 'seed: (generationSeed + 7_919 * (201 + i)) % 2_147_483_647, pollWindowMs: 15_000, aspect: aspectRequested }) // KINEO-VELOCIDADE-3011')) })],
  ['folha adiantada antes de marcar trabalho pago', async () => provaFios({ ...fontes(), rota: mudar(fontes().rota, (t) => t.replace('      providerSubmissionMayExist = true\n      const STILL_POOL = 3\n', '      const STILL_POOL = 3\n').replace("        if (folhasAdiantadas3011.tamanho() > 0) console.log", "        providerSubmissionMayExist = true\n        if (folhasAdiantadas3011.tamanho() > 0) console.log")) })],
  ['sombra fora do começo do bloco', async () => provaFios({ ...fontes(), rota: mudar(fontes().rota, (t) => t.replace(/(\n      const generateCinematicSceneStill: typeof gerarStillDaCasa3011 = [^\n]*)(\n      const t0Personagem = Date\.now\(\)[^\n]*)/, '$2$1')) })],
  ['a linha da folha mudou', async () => provaFios({ ...fontes(), rota: mudar(fontes().rota, (t) => t.replace('styleSuffix: \'\', seed: (generationSeed + 7_919 * (101 + i)) % 2_147_483_647, pollWindowMs: 15_000, aspect: aspectRequested })\n      })) // KINEO-QUALIDADE-TODOS-MOTORES-2910', 'styleSuffix: \'\', seed: (generationSeed + 7_919 * (101 + i)) % 2_147_483_647, pollWindowMs: 12_000, aspect: aspectRequested })\n      })) // KINEO-QUALIDADE-TODOS-MOTORES-2910')) })],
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
