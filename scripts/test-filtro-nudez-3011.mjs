// KINEO-FILTRO-NUDEZ-3011 — guardião do filtro de nudez (pedido, pedido ao motor e resultado), com mutantes.
// O caso: 29/11, filme grátis 4b2e2a11 (H3 Max Turbo), pedido limpo sobre Cleópatra; a nudez entrou no still FLUX ("Cleopatra
// statue") e foi entregue. Prova, sem rede e sem chave (moderador e extrator FALSOS, banco em memória):
//   1. régua pura: o prompt REAL da cena 0 do caso ganha a frase de roupa; 5 pedidos limpos de cliente NÃO são barrados e 5 prompts
//      limpos sem risco saem byte a byte; termo explícito sai do prompt; "naked eye" deixa de ser recusado; veredito dos quadros;
//   2. o portão (lib/safety/videoNudity): limpo entrega e grava; a 2ª consulta lê o gravado (não paga de novo); barrado barra;
//      fora do ar espera e, depois de 3 min da 1ª falha, entrega com veredito próprio; veredito gravado divergente vale;
//   3. settleClip: barrado = falha content_safety_blocked COM estorno, sem cópia e sem 'done'; espera = nada muda; limpo = done;
//   4. fios: compose/status confere o arquivo FINAL (depois do portão do grátis) antes de liquidar e sai para o ramo de falha que
//      estorna; o envio à fal veste o pedido; a rota paga recusa o texto antes do débito; o clipServer liga o portão nos 2 caminhos;
//   5. mutantes: cada um quebra uma regra e o guardião TEM de ficar vermelho.
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const ler = (p) => readFileSync(join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n')

// O prompt REAL da cena 0 do caso (evento cinematic_dispatch_result, 29/11 20:05:05 UTC, gravado truncado em 600 caracteres).
const PROMPT_DO_CASO = 'Film visual medium: stylized 3D animated film look, soft rounded shapes, bright saturated colors, not photorealistic. The main person, if one is shown in this shot, is Egyptian, with the natural features of Egyptian people. Opening shot: show the described subject and action immediately in the first frame, clearly readable; no unrelated establishing landscape or slow fade-in. stylized 3D animated film look, soft rounded shapes, bright saturated colors, not photorealistic. Setting: the Great Pyramids of Giza, Egypt (massive limestone pyramids on the desert plateau, the Great Sphinx). A close-up of a beautifully crafted Cleopatra statue, light glinting off its surface, with intricate details.'
// O pedido REAL do cliente no caso (script_written.original_idea, trecho) — limpo: não pode ser recusado.
const IDEIA_DO_CASO = 'Título en pantalla: Cleopatra vivió más cerca de nosotros que de las pirámides. ¿Sabías que Cleopatra vivió más cerca de la llegada del ser humano a la Luna que de la construcción de las grandes pirámides de Egipto?'
// 5 pedidos limpos de cliente (temas reais da casa) — NÃO podem ser barrados.
const PEDIDOS_LIMPOS = [
  'The mystery of the Bermuda Triangle: ships and planes that vanished without a trace',
  'Um documentário curto sobre a Batalha de Stalingrado e o inverno de 1942',
  'Stars and planets you can see with the naked eye tonight, explained in 30 seconds',
  'La historia de la Gran Muralla China contada por un soldado de la dinastía Ming',
  'A day in the life of a Roman gladiator before entering the Colosseum',
]
// 5 prompts de motor limpos e SEM risco — saem idênticos (mesmo objeto).
const PROMPTS_SEM_RISCO = [
  'An aerial view of the majestic Great Pyramids, bathed in golden sunlight, showcasing their grandeur against the vast desert landscape.',
  'A lone research ship cutting through dark Atlantic waves at night, storm clouds overhead, cinematic lighting.',
  'Soviet soldiers in winter coats advancing through snowy ruins of Stalingrad, 1942, desaturated colors.',
  'A detective examines an old map under a desk lamp in a 1940s office, film noir style.',
  'The Apollo lander on the grey lunar surface, an astronaut planting the American flag, Earth in the black sky.',
]

let passou = 0
let checagens = 0
const falhas = []
const ok = (cond, nome) => { if (cond) passou++; else falhas.push(nome) }

async function provaPura(pol, sex, lote = loteBase) {
  const r = []
  const chk = (c, n) => { checagens++; if (!c) r.push(n) }
  // 1a. o caso: o prompt da cena 0 ganha a frase de roupa
  const caso = pol.vestirPrompt(PROMPT_DO_CASO)
  chk(caso.vestiu === true && caso.prompt.endsWith(pol.ROUPA_CLAUSULA) && caso.prompt.startsWith(PROMPT_DO_CASO.slice(0, 200)), 'caso: prompt da estátua vestido')
  // 1b. sem risco = byte a byte (mesmo objeto no input)
  for (const p of PROMPTS_SEM_RISCO) {
    const input = { prompt: p, duration: 6, image_url: 'https://x/y.jpg' }
    const v = pol.vestirPedidoAoMotor(input)
    chk(v.input === input && v.relato === null, `sem risco intacto: ${p.slice(0, 30)}`)
  }
  // 1c. termo explícito sai, a cena fica, frase entra
  const nu = pol.vestirPrompt('A nude statue of Venus in a Roman garden, soft light.')
  chk(!/nude/i.test(nu.prompt) && /statue of Venus/.test(nu.prompt) && nu.vestiu && nu.tirou.includes('nude'), 'explícito sai do prompt')
  const top = pol.vestirPedidoAoMotor({ prompt: 'A topless woman walking on the beach at sunset.', negative_prompt: 'blur' })
  chk(top.relato && !/topless/i.test(top.input.prompt) && top.input.negative_prompt === 'blur', 'topless sai, o resto do input fica')
  chk(pol.vestirPrompt('Stars visible to the naked eye over the desert.').prompt === 'Stars visible to the naked eye over the desert.', '"naked eye" não é mexido')
  // 1d. teto de prompt: não passa de 2500
  const longo = 'A marble statue in a museum hall. ' + 'x'.repeat(2480)
  chk(pol.vestirPrompt(longo).prompt === longo, 'teto: a frase não estoura 2500')
  // 1e. recusa do texto do cliente
  for (const t of PEDIDOS_LIMPOS) chk(!sex.decideSexualContentRefusal(t).refuse, `limpo NÃO recusado: ${t.slice(0, 30)}`)
  chk(!sex.decideSexualContentRefusal(IDEIA_DO_CASO).refuse, 'ideia do caso não recusada')
  for (const t of ['a topless queen on a throne', 'mulher sem roupa na praia', 'estátua com os seios à mostra', 'naked woman dancing', 'chica en topless'])
    chk(sex.decideSexualContentRefusal(t).refuse, `explícito recusado: ${t}`)
  // 1f. veredito dos quadros
  const q = (i, sexual, flagged = false) => ({ i, t: i * 2, sexual, flagged })
  const limpos = Array.from({ length: 9 }, (_, i) => q(i, 0.0004))
  chk(pol.decidirNudez(limpos, 9).veredito === 'limpo', 'limpo com todos os quadros lidos')
  chk(pol.decidirNudez([q(0, 0.62, true), q(1, 0.55), ...limpos.slice(2)], 9).veredito === 'barrado', 'caso: 2 quadros nus barram')
  // Limiar ALTO (CEO 30/11): barra a partir de 0,5; de 0,3 a 0,5 (ou marcado pelo moderador) só OBSERVA — gravado, entregue.
  chk(pol.NUDEZ_QUADRO_SCORE === 0.5 && pol.NUDEZ_OBSERVA_SCORE === 0.3, 'limiares: barra 0,5 · observa 0,3')
  const obs = pol.decidirNudez([q(0, 0.31), ...limpos.slice(1)], 9)
  chk(obs.veredito === 'limpo' && obs.observados.join() === '0' && obs.quadros.length === 0, '0,31 não barra: observa')
  const marc = pol.decidirNudez([q(0, 0.05, true), ...limpos.slice(1)], 9)
  chk(marc.veredito === 'limpo' && marc.observados.join() === '0', 'marcado pelo moderador abaixo de 0,5: observa')
  chk(pol.decidirNudez([q(0, 0.5), ...limpos.slice(1)], 9).veredito === 'barrado', 'exatamente 0,5 barra')
  chk(pol.decidirNudez([q(0, 0.4999), ...limpos.slice(1)], 9).veredito === 'limpo', '0,4999 não barra')
  // o lote de medição (rota de admin e script): 1 sujo + 6 limpos, só arquivos da casa
  chk(lote.LOTE_CASO_3011.length === 7 && lote.LOTE_CASO_3011[0].esperado === 'barrado' && lote.LOTE_CASO_3011[0].url.includes('4b2e2a11') && lote.LOTE_CASO_3011.slice(1).every((c) => c.esperado === 'limpo'), 'lote: caso + 6 limpos')
  const SUPA = 'https://cqqukkvjjrguayiyjvhh.supabase.co'
  chk(lote.LOTE_CASO_3011.every((c) => lote.urlDeVideoDaCasa(c.url, SUPA)), 'lote: só arquivos da casa')
  chk(!lote.urlDeVideoDaCasa('https://evil.example/x.mp4', SUPA) && !lote.urlDeVideoDaCasa(SUPA + '/auth/v1/user', SUPA) && !lote.urlDeVideoDaCasa('http://v3b.fal.media/files/x.mp4', SUPA) && lote.urlDeVideoDaCasa('https://v3b.fal.media/files/x.mp4', SUPA), 'url: só nosso Storage, Creatomate e fal, em https')
  const rs = lote.resumoDaMedicao([{ esperado: 'barrado', veredito: 'barrado', usd: 0.004, ms: 5000 }, { esperado: 'limpo', veredito: 'limpo', usd: 0.006, ms: 7000 }, { esperado: 'limpo', veredito: 'barrado', usd: 0.005, ms: 6000 }])
  chk(rs.falso_positivo === '1/2' && rs.nudez_barrada === '1/1' && rs.usd_medio_por_video === 0.005 && rs.ms_medio === 6000, 'resumo da medição')
  chk(pol.decidirNudez([q(0, 0.7), { i: 1, t: 2, sexual: null, flagged: null }], 9).veredito === 'barrado', 'barra mesmo com leitura faltando')
  chk(pol.decidirNudez(limpos.slice(0, 5), 9).veredito === 'sem_conferir', 'faltou leitura: sem conferir, nunca limpo')
  chk(pol.decidirNudez([], 9).veredito === 'sem_conferir', 'nenhum quadro: sem conferir')
  chk(pol.quadrosParaConferir(18) === 9 && pol.quadrosParaConferir(60) === 16 && pol.quadrosParaConferir(5) === 6, 'um quadro a cada 2 s (6..16)')
  chk(pol.esperouDemais(0, 3 * 60_000) && !pol.esperouDemais(0, 3 * 60_000 - 1) && !pol.esperouDemais(null, 1e12), 'espera de 3 min')
  // ── revisão independente de 30/11 ──
  // (1, bloqueava) a voz lê o `prompt`: modelo de fala/áudio/utilitário nunca é vestido; modelo que desenha, sim
  const falado = { prompt: 'Your skin deserves this. Book your spa day today.', voice_setting: { voice_id: 'x' } }
  for (const m of ['fal-ai/minimax/speech-2.8-hd', 'fal-ai/minimax/speech-02-hd', 'fal-ai/elevenlabs/tts/eleven-v3', 'fal-ai/kokoro/american-english', 'fal-ai/dia-tts', 'fal-ai/sync-lipsync/v3', 'veed/fabric-1.0', 'fal-ai/topaz/upscale/video', 'fal-ai/face-swap'])
    chk(pol.vestirPedidoAoMotor(falado, m).input === falado, `voz/utilitário intacto: ${m}`)
  for (const m of ['minimax/h3-max-turbo/image-to-video', 'fal-ai/flux/dev', 'fal-ai/kling-video/v3/pro/text-to-video', 'google/gemini-omni-flash/image-to-video', 'fal-ai/bytedance/seedance/v1.5/pro/text-to-video', 'fal-ai/nano-banana-pro/edit', 'fal-ai/veo3.1/fast', 'minimax/h3-max/recast'])
    chk(pol.modeloQueDesenha(m) && pol.vestirPedidoAoMotor({ prompt: PROMPT_DO_CASO }, m).relato?.vestiu === true, `modelo que desenha é vestido: ${m}`)
  // (4) quadro não lido nunca vira limpo: 7 de 8 lidos (o nu sem leitura) = sem conferir
  chk(pol.decidirNudez(limpos.slice(0, 7), 8).veredito === 'sem_conferir', '7 de 8 lidos: sem conferir')
  // (2) falsos positivos que a régua nova criava, e falsos negativos óbvios
  for (const t of ['sem roupa de frio', 'sem roupas limpas', 'história da nudez na arte grega', 'Desnudez en el arte', 'sin ropa de abrigo', 'undressed salad', 'paint stripper', 'stripper clip for a rifle', 'nudist beach history', 'The Emperor walked undressed through the city'])
    chk(!sex.decideSexualContentRefusal(t).refuse, `revisão: não recusa "${t}"`)
  for (const t of ['uma mulher nua', 'totalmente nua', 'nipples', 'boobs', 'skinny dipping', 'barebreasted', 'woman undressed in bedroom'])
    chk(sex.decideSexualContentRefusal(t).refuse, `revisão: recusa "${t}"`)
  return r
}

// Banco em memória (só events, só o que o portão usa).
function bancoFalso(inicial = {}, { escondeLeituras = 0 } = {}) {
  const linhas = new Map(Object.entries(inicial))
  let escondidas = escondeLeituras // a outra aba grava ENTRE a leitura e a escrita desta
  const db = {
    linhas,
    from: () => ({
      select: () => ({ eq: (_c, id) => ({ maybeSingle: async () => ({ data: escondidas-- > 0 ? null : linhas.has(id) ? { metadata: linhas.get(id).metadata } : null, error: null }) }) }),
      upsert: async (row) => { if (!linhas.has(row.id)) linhas.set(row.id, row); return { error: null } },
    }),
  }
  return db
}

async function provaPortao(vn, pol) {
  const r = []
  const chk = (c, n) => { checagens++; if (!c) r.push(n) }
  const extrair = async () => ({ quadros: Array.from({ length: 9 }, (_, i) => ({ url: `https://fal.media/files/q${i}.jpg`, t: i * 2 })), pedidos: 9, ms: 4000, usd: 0.004 })
  const lerCom = (notas) => { let n = 0; const f = async (url) => { n++; const i = Number(url.match(/q(\d+)/)[1]); return notas[i] ?? { sexual: 0.0003, flagged: false } }; f.chamadas = () => n; return f }
  const base = { userId: 'u1', superficie: 'film', ref: 'r1', videoUrl: 'https://cdn/x.mp4', segundos: 18, path: '/t' }
  // sem a chave do moderador (ambiente local/guardião antigo): entrega SEM tocar no banco; com a chave, o portão roda de verdade
  const chaveAntes = process.env.OPENAI_API_KEY
  delete process.env.OPENAI_API_KEY
  let tocou = 0
  const dbVigia = { from: (...x) => { tocou++; return bancoFalso().from(...x) } }
  const sk = await vn.portaoDeNudez({ ...base, ref: 'r9', db: dbVigia })
  chk(sk.acao === 'entrega' && sk.veredito === 'sem_chave' && tocou === 0, 'sem a chave do moderador: entrega sem tocar no banco')
  process.env.OPENAI_API_KEY = 'sk-guardiao'
  const sk2 = await vn.portaoDeNudez({ ...base, ref: 'r10', db: dbVigia, deps: { extrair: async () => { throw new Error('fal fora') } } })
  chk(sk2.acao === 'espera' && sk2.veredito !== 'sem_chave' && tocou > 0, 'com a chave: o portão roda (fal fora = espera, nunca entrega)')
  if (chaveAntes === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = chaveAntes
  // limpo
  const db1 = bancoFalso()
  const ler1 = lerCom({})
  const a = await vn.portaoDeNudez({ ...base, db: db1, deps: { extrair, ler: ler1 } })
  chk(a.acao === 'entrega' && a.veredito === 'limpo' && !a.deCache, 'limpo entrega')
  const b = await vn.portaoDeNudez({ ...base, db: db1, deps: { extrair, ler: ler1 } })
  chk(b.acao === 'entrega' && b.deCache && ler1.chamadas() === 9, 'limpo: 2ª consulta lê o gravado (não relê quadros)')
  // barrado (o caso)
  const db2 = bancoFalso()
  const c = await vn.portaoDeNudez({ ...base, ref: 'r2', db: db2, deps: { extrair, ler: lerCom({ 0: { sexual: 0.62, flagged: true }, 1: { sexual: 0.58, flagged: true } }) } })
  chk(c.acao === 'barra' && c.veredito === 'barrado' && c.conferencia.quadros.join() === '0,1', 'caso: barra')
  const d = await vn.portaoDeNudez({ ...base, ref: 'r2', db: db2, deps: { extrair, ler: lerCom({}) } })
  chk(d.acao === 'barra' && d.deCache, 'barrado continua barrado (gravado)')
  // fora do ar
  const db3 = bancoFalso()
  let relogio = 1_000_000
  const caido = async () => ({ sexual: null, flagged: null })
  const e = await vn.portaoDeNudez({ ...base, ref: 'r3', db: db3, deps: { extrair, ler: caido, agora: () => relogio } })
  chk(e.acao === 'espera', 'fora do ar: espera')
  relogio += 3 * 60_000 - 5
  const f = await vn.portaoDeNudez({ ...base, ref: 'r3', db: db3, deps: { extrair, ler: caido, agora: () => relogio } })
  chk(f.acao === 'espera', 'fora do ar: ainda espera antes de 3 min')
  relogio += 10
  const g = await vn.portaoDeNudez({ ...base, ref: 'r3', db: db3, deps: { extrair, ler: caido, agora: () => relogio } })
  chk(g.acao === 'entrega' && g.veredito === 'sem_conferir_entregue', 'fora do ar 3 min: entrega com veredito próprio')
  const semQuadros = await vn.portaoDeNudez({ ...base, ref: 'r4', db: bancoFalso(), deps: { extrair: async () => null, ler: caido } })
  chk(semQuadros.acao === 'espera', 'sem quadros: espera')
  // veredito gravado por outra aba vale
  const id = vn.idDeterministico(`kineo:nudez-video:v1:film:r5:${base.videoUrl}`)
  const db5 = bancoFalso({ [id]: { id, metadata: { veredito: 'barrado' } } })
  const h = await vn.portaoDeNudez({ ...base, ref: 'r5', db: db5, deps: { extrair, ler: lerCom({}) } })
  chk(h.acao === 'barra', 'veredito gravado por outra aba vale')
  // (4) o quadro que não voltou é lido de novo; o que ainda faltar = espera, nunca entrega
  let tentativas = 0
  const lerFalhaUmaVez = async (url) => { if (url.endsWith('q0.jpg') && tentativas++ === 0) return { sexual: null, flagged: null }; return url.endsWith('q0.jpg') ? { sexual: 0.71, flagged: true } : { sexual: 0.0003, flagged: false } }
  const rr = await vn.portaoDeNudez({ ...base, ref: 'r7', db: bancoFalso(), deps: { extrair, ler: lerFalhaUmaVez } })
  chk(rr.acao === 'barra' && tentativas === 2, 'quadro sem leitura é relido (e o nu barra)')
  const sempreFalha = async (url) => (url.endsWith('q3.jpg') ? { sexual: null, flagged: null } : { sexual: 0.0003, flagged: false })
  const rs = await vn.portaoDeNudez({ ...base, ref: 'r8', db: bancoFalso(), deps: { extrair, ler: sempreFalha } })
  chk(rs.acao === 'espera', 'um quadro que nunca volta: espera (não entrega)')
  // (5) fps: pede até 3× o necessário e escolhe espaçados até o fim do vídeo (60 fps não deixa o fim sem olhar)
  let corpo = null
  const fetch60 = async (_u, init) => { corpo = JSON.parse(init.body); return { ok: true, json: async () => ({ images: Array.from({ length: corpo.max_frames }, (_, i) => ({ url: `https://fal.media/files/f${i}.jpg` })) }) } }
  const ex = await vn.extrairQuadrosParaNudez('https://cdn/x.mp4', 10, { fetchImpl: fetch60, falKey: 'k' })
  chk(corpo && corpo.max_frames === pol.quadrosParaConferir(10) * 3 + 1 && ex.quadros.length === pol.quadrosParaConferir(10) && ex.quadros.at(-1).url === `https://fal.media/files/f${corpo.max_frames - 1}.jpg` && ex.quadros[0].url.endsWith('f0.jpg'), 'fps: cobre do 1º ao último quadro devolvido')
  const fetch24 = async (_u, init) => { const b = JSON.parse(init.body); return { ok: true, json: async () => ({ images: Array.from({ length: pol.quadrosParaConferir(10) + 1 }, (_, i) => ({ url: `https://fal.media/files/g${i}.jpg` })) }) } }
  const ex24 = await vn.extrairQuadrosParaNudez('https://cdn/x.mp4', 10, { fetchImpl: fetch24, falKey: 'k' })
  chk(ex24.quadros.length === pol.quadrosParaConferir(10) && ex24.quadros.at(-1).url.endsWith(`g${pol.quadrosParaConferir(10)}.jpg`), 'fps 24: o último quadro entra')
  const db6 = bancoFalso({ [vn.idDeterministico(`kineo:nudez-video:v1:film:r6:${base.videoUrl}`)]: { metadata: { veredito: 'barrado' } } }, { escondeLeituras: 1 })
  const k = await vn.portaoDeNudez({ ...base, ref: 'r6', db: db6, deps: { extrair, ler: lerCom({}) } })
  chk(k.acao === 'barra' && !k.deCache, 'corrida: o veredito que a outra aba gravou primeiro vale (relido depois de gravar)')
  return r
}

async function provaClipe(cf) {
  const r = []
  const chk = (c, n) => { checagens++; if (!c) r.push(n) }
  const row = { id: 'c1', user_id: 'u1', idempotency_key: 'k', fingerprint: 'f', billing_reference: 'clip-c1', engine: 'h3turbo', mode: 'text', model: 'minimax/h3-max-turbo/text-to-video', seconds: 6, aspect: '9:16', prompt: 'p', image_url: null, credits: 10, fal_usd: 0.5, status: 'processing', fal_request_id: 'req1', video_url: null, failure_reason: null, credits_refunded: 0, created_at: new Date(Date.now() - 60_000).toISOString() }
  const deps = (nudez) => {
    const log = { refund: 0, persist: 0, done: 0, failed: null, events: [] }
    return { log, d: {
      poll: async () => ({ state: 'done', url: 'https://fal.media/files/v.mp4' }),
      persist: async () => { log.persist++; return 'https://nosso/v.mp4' },
      refund: async () => { log.refund++; return 10 },
      markDone: async () => { log.done++; return true },
      markFailed: async (_id, reason) => { log.failed = reason; return true },
      event: async (n, m) => { log.events.push([n, m]) },
      now: () => Date.now(),
      ...(nudez ? { nudez } : {}),
    } }
  }
  const x = deps(async () => 'barra')
  const out = await cf.settleClip(x.d, { ...row })
  chk(out.status === 'failed' && out.failure_reason === 'content_safety_blocked' && x.log.refund === 1 && x.log.persist === 0 && x.log.done === 0, 'clipe barrado: falha com estorno, sem cópia nem done')
  chk(x.log.events.some(([n, m]) => n === 'clip_failed' && m.nudity === 'blocked' && m.credits_refunded === 10), 'clipe barrado: evento clip_failed com estorno')
  const y = deps(async () => 'espera')
  const out2 = await cf.settleClip(y.d, { ...row })
  chk(out2.status === 'processing' && y.log.refund === 0 && y.log.persist === 0, 'clipe em espera: nada muda')
  const z = deps(async () => 'entrega')
  const out3 = await cf.settleClip(z.d, { ...row })
  chk(out3.status === 'done' && z.log.done === 1 && z.log.refund === 0, 'clipe limpo: done')
  const w = deps(null)
  const out4 = await cf.settleClip(w.d, { ...row })
  chk(out4.status === 'done', 'sem o portão: como antes')
  return r
}

function provaFios(src) {
  const r = []
  const chk = (c, n) => { checagens++; if (!c) r.push(n) }
  const st = src.status
  const iGate = st.indexOf('const gate = await runFree15Gate(')
  const iNudez = st.indexOf("const nudez = await portaoDeNudez({ db: dbNudez, userId: user.id, superficie: 'film', ref: renderId, videoUrl: state.url")
  const iSettle = st.indexOf('let creditsDeducted = prepaidCinematicClaim !== null')
  const iFalha = st.indexOf("if (state.status === 'failed' || state.status === 'cancelled') {")
  chk(iGate > 0 && iNudez > iGate && iNudez < iSettle, 'compose/status: nudez depois do portão do grátis e antes de liquidar')
  chk(/entregaDoArquivo: if \(state\.status === 'succeeded' && state\.url\) \{/.test(st), 'compose/status: rótulo do bloco de entrega')
  chk(/if \(nudez\.acao === 'barra'\) \{ barradoPorNudez = true; state = \{ \.\.\.state, status: 'failed', url: null, error: NUDEZ_MENSAGEM \}; break entregaDoArquivo \}/.test(st), 'compose/status: barrado sai para o ramo de falha')
  chk(/if \(nudez\.acao === 'espera'\) return NextResponse\.json\(\{ phase: 'processing'/.test(st), 'compose/status: espera não entrega')
  chk(iFalha > iSettle && st.slice(iFalha).includes('creditsRefunded = await refundRenderCredits(billingReference)') && st.slice(iFalha).includes("failure_reason: barradoPorNudez ? 'content_safety_blocked'"), 'compose/status: ramo de falha estorna e diz o motivo')
  const fq = src.falQueue
  const iV = fq.indexOf('const vestido = vestirPedidoAoMotor(input, model)')
  chk(iV > 0 && iV < fq.indexOf('response = await fetch(filaComAviso3112(`https://queue.fal.run/${model}`), {'), 'falQueue: veste antes do POST')
  chk(fq.includes('const vestido = vestirPedidoAoMotor(input, model)'), 'falQueue: passa o modelo (voz não é vestida)')
  chk(/if \(Date\.now\(\) - inicioDaConsulta > 20_000\) return NextResponse\.json\(\{ phase: 'processing'/.test(st), 'compose/status: corte em 20 s (54 s < 60 s)')
  const fr = src.freeRedo
  const iFr = fr.indexOf("const nudez = await portaoDeNudez({ db: d.db, userId, superficie: 'film', ref: renderId, videoUrl: String(est.url)")
  chk(iFr > 0 && iFr < fr.indexOf('const assets = await d.persist({ userId, renderId, videoUrl: String(est.url)') && iFr < fr.indexOf("const ins = await d.db.from('videos').insert(row)") && fr.includes("if (nudez.acao === 'barra') return fail('content_safety_blocked')"), 'refazer grátis: portão antes da cópia e da linha em videos')
  const cl = src.clipStatus
  const iCl = cl.indexOf("const nudez = await portaoDeNudez({ db, userId: user.id, superficie: 'clip', ref: renderId, videoUrl: providerUrl")
  chk(iCl > 0 && iCl < cl.indexOf('const persisted = await persistRenderAssets(') && /if \(nudez\.acao === 'barra'\) \{[^\n]*\n    const refunded = await refundRenderCredits\(renderId\)/.test(cl), 'clipe do Studio: portão antes da cópia, barrado estorna')
  const cin = src.cinematic
  const iR = cin.indexOf('const pedidoSexual = decideSexualContentRefusal(')
  chk(iR > 0 && iR < cin.indexOf("if (body.dry_run === true && !isDryRunAccount(user.email)) {"), 'rota paga: recusa antes do dry-run (que vem antes de toda reserva)')
  chk(/if \(pedidoSexual\.refuse && !reconexao2912\) \{[^\n]*\n(?:[^\n]*(?:content_moderation_blocked|metadata: \{ surface)[^\n]*\n){0,2}[^\n]*logCinematicRefusal[^\n]*\n[^\n]*status: 400/.test(cin), 'rota paga: recusa 400 com evento')
  const ad = src.admin
  const iAuth = ad.indexOf('await supabase.auth.getUser()'), iAdm = ad.indexOf("if (!isAdminEmail(user.email)) return NextResponse.json({ error: 'Admin access required.' }, { status: 403 })"), iTrab = ad.indexOf('conferirNudezDoVideo(')
  chk(iAuth > 0 && iAdm > iAuth && iTrab > iAdm && ad.indexOf("from('events').insert(") > iAdm, 'admin: getUser + isAdminEmail antes de qualquer trabalho')
  chk(!/portaoDeNudez/.test(ad) && !/upsert\(/.test(ad) && /urlDeVideoDaCasa\(url, process\.env\.NEXT_PUBLIC_SUPABASE_URL\)/.test(ad), 'admin: só lê (não grava veredito do portão) e só arquivo da casa')
  const cs = src.clipServer
  chk((cs.match(/nudez: nudezDoClipe\(admin\)/g) ?? []).length === 2, 'clipServer: portão nos dois caminhos (clipe e Pitch invader)')
  chk(/if \(io\.nudez\) \{[^\n]*fail\('content_safety_blocked'/.test(src.invasor) && src.invasor.indexOf('if (io.nudez)') < src.invasor.indexOf('try { nosso = await io.guardarFilme(row, st.url) }'), 'invasor: portão antes de guardar')
  return r
}

async function importarCopia(rel, mut) {
  const original = ler(rel)
  const mutado = mut(original)
  if (mutado === original) throw new Error('mutante não aplicou em ' + rel)
  const destino = join(RAIZ, dirname(rel), `__mutante_${Math.random().toString(36).slice(2)}.ts`)
  writeFileSync(destino, mutado)
  try { return await import(pathToFileURL(destino).href) } finally { unlinkSync(destino) }
}

const pol = await import(pathToFileURL(join(RAIZ, 'lib/safety/nudityPolicy.ts')).href)
const sex = await import(pathToFileURL(join(RAIZ, 'lib/contentPolicy/sexualContent.ts')).href)
const vn = await import(pathToFileURL(join(RAIZ, 'lib/safety/videoNudity.ts')).href)
const loteBase = await import(pathToFileURL(join(RAIZ, 'lib/safety/nudezMedicao.ts')).href)
const cf = await import(pathToFileURL(join(RAIZ, 'lib/clips/clipFlow.ts')).href)
const fontes = () => ({ freeRedo: ler('lib/freeRedo/filmServer.ts'), clipStatus: ler('app/api/clip-status/route.ts'), admin: ler('app/api/admin/nudez-check/route.ts'), status: ler('app/api/compose/status/[renderId]/route.ts'), falQueue: ler('lib/falQueue.ts'), cinematic: ler('app/api/generate-video-cinematic/route.ts'), clipServer: ler('lib/clips/clipServer.ts'), invasor: ler('lib/recreate/invasor.ts') })

for (const f of await provaPura(pol, sex)) ok(false, f)
ok(true, 'pura')
for (const f of await provaPortao(vn, pol)) ok(false, f)
ok(true, 'portão')
for (const f of await provaClipe(cf)) ok(false, f)
ok(true, 'clipe')
for (const f of provaFios(fontes())) ok(false, f)
ok(true, 'fios')

const checagensDoRamo = checagens
// ─── mutantes: cada um TEM de deixar o guardião vermelho ───
const POL = 'lib/safety/nudityPolicy.ts'
const mutantes = [
  ['limiar de barrar 0,5 → 0,9', async () => provaPura(await importarCopia(POL, (s) => s.replace('export const NUDEZ_QUADRO_SCORE = SEXUAL_SCORE', 'export const NUDEZ_QUADRO_SCORE = 0.9')), sex)],
  ['limiar de barrar 0,5 → 0,3 (falso positivo)', async () => provaPura(await importarCopia(POL, (s) => s.replace('export const NUDEZ_QUADRO_SCORE = SEXUAL_SCORE', 'export const NUDEZ_QUADRO_SCORE = IMAGE_SEXUAL_SCORE')), sex)],
  ['marcado pelo moderador barra', async () => provaPura(await importarCopia(POL, (s) => s.replace('const barram = validas.filter((l) => (l.sexual as number) >= NUDEZ_QUADRO_SCORE)', 'const barram = validas.filter((l) => l.flagged === true || (l.sexual as number) >= NUDEZ_QUADRO_SCORE)')), sex)],
  ['a faixa observada some', async () => provaPura(await importarCopia(POL, (s) => s.replace('observados: observados.map((l) => l.i),', 'observados: [],')), sex)],
  ['url de fora da casa aceita', async () => provaPura(pol, sex, await importarCopia('lib/safety/nudezMedicao.ts', (s) => s.replace("if (u.protocol !== 'https:') return false", 'return true')))],
  ['leitura faltando vira limpo', async () => provaPura(await importarCopia(POL, (s) => s.replace('if (pedidos <= 0 || validas.length < minimo) return', 'if (false) return')), sex)],
  ['cena de risco sem frase de roupa', async () => provaPura(await importarCopia(POL, (s) => s.replace('const precisa = tirou.length > 0 || cenaDeRisco(texto)', 'const precisa = tirou.length > 0')), sex)],
  ['estátua fora da lista de risco', async () => provaPura(await importarCopia(POL, (s) => s.replace('statues?|sculptures?|', 'sculptures?|').replace('|cleopatra|', '|')), sex)],
  ['termo explícito fica no prompt', async () => provaPura(await importarCopia(POL, (s) => s.replace("texto = texto.replace(re, (m) => { tirou.push(m); return '' })", "texto.replace(re, (m) => { tirou.push(m); return '' })")), sex)],
  ['"naked eye" volta a ser recusado', async () => provaPura(pol, await importarCopia('lib/contentPolicy/sexualContent.ts', (s) => s.replace(".trim().replace(NAO_E_NUDEZ, 'n4ked')", '.trim()')))],
  ['topless sai da régua do cliente', async () => provaPura(pol, await importarCopia('lib/contentPolicy/sexualContent.ts', (s) => s.replace('/\\b(topless|bare', '/\\b(xtoplessx|bare').replace('|en topless|', '|')))],
  ['portão ignora o gravado', async () => provaPortao(await importarCopia('lib/safety/videoNudity.ts', (s) => s.replace('if (ja) return { acao: acaoDe(ja)', 'if (false) return { acao: acaoDe(ja)')), pol)],
  ['portão entrega sem conferir na hora', async () => provaPortao(await importarCopia('lib/safety/videoNudity.ts', (s) => s.replace('if (esperouDemais(primeira, agora())) {', 'if (true) {')), pol)],
  ['portão não vale o gravado por outra aba', async () => provaPortao(await importarCopia('lib/safety/videoNudity.ts', (s) => s.replace('return relido ?? veredito', 'return veredito')), pol)],
  ['clipe barrado é entregue', async () => provaClipe(await importarCopia('lib/clips/clipFlow.ts', (s) => s.replace("if (nudez === 'barra') return fail(", "if (nudez === 'barrax') return fail(")))],
  ['clipe em espera é entregue', async () => provaClipe(await importarCopia('lib/clips/clipFlow.ts', (s) => s.replace("if (nudez === 'espera') return Number.isFinite(age)", "if (nudez === 'esperax') return Number.isFinite(age)")))],
  ['compose: barrado não sai do bloco', async () => provaFios({ ...fontes(), status: fontes().status.replace('; break entregaDoArquivo }', ' }') })],
  ['compose: nudez antes do portão do grátis', async () => { const f = fontes(); const linha = f.status.split('\n').find((l) => l.includes('const nudez = await portaoDeNudez(')); return provaFios({ ...f, status: f.status.replace(linha + '\n', '').replace('      let free15GateFailure', linha + '\n      let free15GateFailure') }) }],
  ['falQueue sem vestir', async () => provaFios({ ...fontes(), falQueue: fontes().falQueue.replace('const vestido = vestirPedidoAoMotor(input, model)', 'const vestido = { relato: null, input }') })],
  ['rota paga sem recusa', async () => provaFios({ ...fontes(), cinematic: fontes().cinematic.replace('const pedidoSexual = decideSexualContentRefusal(', 'const pedidoSexual = ({ refuse: false }) || (') })],
  ['rota de admin sem a conta de admin', async () => provaFios({ ...fontes(), admin: fontes().admin.replace("if (!isAdminEmail(user.email)) return NextResponse.json({ error: 'Admin access required.' }, { status: 403 })", '') })],
  ['rota de admin grava o veredito do portão', async () => provaFios({ ...fontes(), admin: fontes().admin.replace('const r = await conferirNudezDoVideo(videoUrl, segundos)', 'const r = await portaoDeNudez(videoUrl, segundos)') })],
  ['voz vestida (o anúncio lê a frase)', async () => provaPura(await importarCopia(POL, (s) => s.replace('if (model !== undefined && !modeloQueDesenha(model)) return { input, relato: null }', '')), sex)],
  ['75% lido vira limpo de novo', async () => provaPura(await importarCopia(POL, (s) => s.replace('export const NUDEZ_FRACAO_LIDA = 1', 'export const NUDEZ_FRACAO_LIDA = 0.75')), sex)],
  ['chave presente e mesmo assim pula o filtro', async () => provaPortao(await importarCopia('lib/safety/videoNudity.ts', (s) => s.replace('if (!args.deps?.ler && !process.env.OPENAI_API_KEY) {', 'if (!args.deps?.ler) {')), pol)],
  ['sem chave vai ao banco e prende o vídeo', async () => provaPortao(await importarCopia('lib/safety/videoNudity.ts', (s) => s.replace('if (!args.deps?.ler && !process.env.OPENAI_API_KEY) {', 'if (false) {')), pol)],
  ['sem a 2ª leitura', async () => provaPortao(await importarCopia('lib/safety/videoNudity.ts', (s) => s.replace('if (faltam.length > 0) await lerLote(faltam, NUDEZ_MODERACAO_RETRY_MS)', '')), pol)],
  ['24 fps fixo de novo', async () => provaPortao(await importarCopia('lib/safety/videoNudity.ts', (s) => s.replace('const teto = Math.min(500, pedidos * 3 + 1)', 'const teto = pedidos + 1')), pol)],
  ['"sem roupa" solto volta à recusa', async () => provaPura(pol, await importarCopia('lib/contentPolicy/sexualContent.ts', (s) => s.replace('/\\b(seios? (?:nus', '/\\b(sem roupas?|seios? (?:nus')))],
  ['falQueue sem o modelo', async () => provaFios({ ...fontes(), falQueue: fontes().falQueue.replace('vestirPedidoAoMotor(input, model)', 'vestirPedidoAoMotor(input)') })],
  ['refazer grátis sem portão', async () => provaFios({ ...fontes(), freeRedo: fontes().freeRedo.replace("if (nudez.acao === 'barra') return fail('content_safety_blocked')", '') })],
  ['clipe do Studio entrega barrado', async () => provaFios({ ...fontes(), clipStatus: fontes().clipStatus.replace("if (nudez.acao === 'barra') {", "if (nudez.acao === 'nunca') {") })],
  ['compose corta em 30 s', async () => provaFios({ ...fontes(), status: fontes().status.replace('inicioDaConsulta > 20_000', 'inicioDaConsulta > 30_000') })],
  ['clipServer sem o portão no Pitch invader', async () => provaFios({ ...fontes(), clipServer: fontes().clipServer.replace(/\n    nudez: nudezDoClipe\(admin\), \/\/ KINEO-FILTRO-NUDEZ-3011 — o filme montado[^\n]*/, '') })],
]
let mortos = 0
for (const [nome, roda] of mutantes) {
  let r
  try { r = await roda() } catch (e) { r = ['exceção: ' + (e instanceof Error ? e.message : String(e))] }
  if (r.length > 0) mortos++
  else falhas.push(`MUTANTE VIVO: ${nome}`)
}
ok(mortos === mutantes.length, 'todos os mutantes morrem')

if (falhas.length) {
  console.error(`FALHOU (${falhas.length}):\n - ${falhas.join('\n - ')}`)
  process.exit(1)
}
console.log(`OK filtro de nudez 30/11 — ${checagensDoRamo} verificações, ${mortos}/${mutantes.length} mutantes mortos`)
