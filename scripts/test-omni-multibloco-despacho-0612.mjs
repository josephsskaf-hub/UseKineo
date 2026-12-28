// KINEO-OMNI-MULTIBLOCO-DESPACHO-0612 — guardião offline + 10 mutantes (Item 11 · SEM-H3-TOTAL-0612 · TESTE-LONGOS-SEM-H3-0612).
// Prova o despacho paralelo real de 2..4 blocos Gemini Omni Flash v1.2 (30 s, 45 s, 60 s) atrás de OMNI_MULTIBLOCO_0612='internal',
// limpeza de nomes famosos/IP nas folhas, fallback 4xx sem image_urls no próprio Omni (NUNCA H3), falha segura para estorno,
// selo honesto engineUsedDoFilmePadrao='omni' em lib/engineLabel.ts e ligação real em app/api/generate-video-cinematic/route.ts.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (n, c) => { if (c) { ok++; console.log('  ok  ' + n) } else { falhas.push(n); console.log('  FALHA ' + n) } }

const MOD = 'lib/cinematic/omniMultiBlocoDespacho0612.ts'
const EL = 'lib/engineLabel.ts'
const ROUTE = 'app/api/generate-video-cinematic/route.ts'

const carrega = (mut) => createOfflineLoader({ source: (rel, text) => (rel === MOD && mut ? mut(text) : text) })(MOD)
const M = carrega()
const L = createOfflineLoader()(EL)
const ROTA = fs.readFileSync(ROUTE, 'utf8').replace(/\r\n/g, '\n')

const cenasBase = [
  { prompt: 'Detective Clara Mercer steps into a dark 1954 clockmaker workshop at midnight.', voiceover: 'In 1954, Clara Mercer stepped into a quiet workshop.', seconds: 8, stillUrl: 'https://v3b.fal.media/files/b/s1.jpg' },
  { prompt: 'Watchmaker Thomas Vance holds a brass pocket watch stopped at 3:17 under a warm oil lamp.', voiceover: 'Watchmaker Thomas Vance held a brass pocket watch.', seconds: 8, stillUrl: 'https://v3b.fal.media/files/b/s2.jpg' },
  { prompt: 'Clara and Thomas lift a loose wooden plank on the foggy pier revealing a rusted iron key.', voiceover: 'On the foggy pier, they found a rusted iron key.', seconds: 7, stillUrl: 'https://v3b.fal.media/files/b/s3.jpg' },
  { prompt: 'Clara unlocks an old brass chest inside the lighthouse as dawn breaks over the harbor.', voiceover: 'Inside the lighthouse, the chest revealed a silver compass.', seconds: 7, stillUrl: 'https://v3b.fal.media/files/b/s4.jpg' },
]

const refsLimpas = M.extrairReferenciasMultiBloco0612({
  characterReferences: [
    { nome: 'Elon Musk', url: 'https://v3b.fal.media/files/b/ref1.jpg' },
    { nome: 'Thomas Vance', url: 'https://v3b.fal.media/files/b/ref2.jpg' },
    { nome: 'Reprovado', url: 'https://v3b.fal.media/files/b/ref3.jpg' },
  ],
  folhasReprovadas: new Set(['Reprovado']),
  limparNome: (n) => n.replace(/Elon Musk/gi, 'tech founder'),
})

// (A) Chave OFF / cliente externo / fora do escopo = null (0 POSTs, origin/main byte a byte)
let postsOff = 0
const resOff = await M.despacharOmniMultiBloco0612({
  modo: 'off', casaExata: true, ehStandard: true, estrelaAtiva: false, segundosAlvo: 30, aspecto: '9:16',
  cenas: cenasBase, narracaoCompleta: cenasBase.map((c) => c.voiceover).join(' '), referencias: refsLimpas,
  submit: async () => { postsOff++; return { requestId: 'x', model: 'm', submittedAt: '2026-12-06T00:00:00Z' } },
})
const resCliente = await M.despacharOmniMultiBloco0612({
  casaExata: false, ehStandard: true, estrelaAtiva: false, segundosAlvo: 30, aspecto: '9:16',
  cenas: cenasBase, narracaoCompleta: cenasBase.map((c) => c.voiceover).join(' '), referencias: refsLimpas,
  submit: async () => { postsOff++; return { requestId: 'x', model: 'm', submittedAt: '2026-12-06T00:00:00Z' } },
})
const resNaoStd = await M.despacharOmniMultiBloco0612({
  casaExata: true, ehStandard: false, estrelaAtiva: false, segundosAlvo: 30, aspecto: '9:16',
  cenas: cenasBase, narracaoCompleta: cenasBase.map((c) => c.voiceover).join(' '),
  submit: async () => { postsOff++; return { requestId: 'x', model: 'm', submittedAt: '2026-12-06T00:00:00Z' } },
})
const resEstrela = await M.despacharOmniMultiBloco0612({
  casaExata: true, ehStandard: true, estrelaAtiva: true, segundosAlvo: 30, aspecto: '9:16',
  cenas: cenasBase, narracaoCompleta: cenasBase.map((c) => c.voiceover).join(' '),
  submit: async () => { postsOff++; return { requestId: 'x', model: 'm', submittedAt: '2026-12-06T00:00:00Z' } },
})
checa('A1 chave nasce internal e OFF/cliente externo/nao-Standard/estrela devolvem null com 0 POSTs',
  M.OMNI_MULTIBLOCO_0612 === 'internal' &&
  resOff === null && resCliente === null && resNaoStd === null && resEstrela === null && postsOff === 0)

// (B) Extração e limpeza de referências (exclui reprovadas, limita a 2, aplica limparNome)
checa('B1 extrairReferenciasMultiBloco0612 exclui reprovadas, limita a 2 e limpa nome famoso',
  refsLimpas.length === 2 &&
  refsLimpas[0].descricao === 'tech founder' &&
  refsLimpas[1].descricao === 'Thomas Vance' &&
  !refsLimpas.some((r) => r.descricao === 'Elon Musk' || r.descricao === 'Reprovado'))

// (C) Despacho paralelo 30 s (2 blocos), 45 s (3 blocos) e 60 s (4 blocos) com 2 folhas limpas, de quem está em cada bloco (FOTO-SO-ONDE-APARECE-2812)
for (const [dur, esperadoBlocos, segEsperados] of [[30, 2, '15,15'], [45, 3, '15,15,15'], [60, 4, '15,15,15,15']]) {
  const enviados = []
  const r = await M.despacharOmniMultiBloco0612({
    casaExata: true, ehStandard: true, estrelaAtiva: false, segundosAlvo: dur, aspecto: '9:16',
    cenas: cenasBase, narracaoCompleta: cenasBase.map((c) => c.voiceover).join(' '), referencias: [{ ...refsLimpas[0], descricao: 'Clara Mercer' }, refsLimpas[1]],
    submit: async (entrada, model) => {
      enviados.push({ entrada, model })
      return { requestId: `req-${dur}-${enviados.length}`, model, submittedAt: '2026-12-06T00:00:00Z' }
    },
  })
  checa(`C_${dur}s despacho paralelo ${esperadoBlocos} blocos [${segEsperados}] Omni ref2v com 2 folhas limpas e 0 H3`,
    r !== null && r.ok === true &&
    r.blocosQtd === esperadoBlocos &&
    r.clipSeconds.join(',') === segEsperados &&
    r.models.every((m) => m === 'google/gemini-omni-flash/v1.2/reference-to-video') &&
    r.inputs.every((inp) => Array.isArray(inp.image_urls) && inp.image_urls.length === 2 && !String(inp.prompt).includes('Elon Musk')) &&
    !r.models.some((m) => /minimax|h3/i.test(m)))
}

// (D) Recusa 422 em 1 bloco ref2v -> 1 retry limpo sem image_urls no próprio Omni (NUNCA H3)
{
  const chamadas = []
  const rFallback = await M.despacharOmniMultiBloco0612({
    casaExata: true, ehStandard: true, estrelaAtiva: false, segundosAlvo: 30, aspecto: '9:16',
    cenas: cenasBase, narracaoCompleta: cenasBase.map((c) => c.voiceover).join(' '), referencias: refsLimpas,
    submit: async (entrada, model) => {
      chamadas.push({ entrada, model })
      if (chamadas.length === 2 && model.includes('reference-to-video')) {
        const err = new Error('gemini_recusado_no_envio')
        err.http = 422
        throw err
      }
      return { requestId: `req-fb-${chamadas.length}`, model, submittedAt: '2026-12-06T00:00:00Z' }
    },
  })
  checa('D1 recusa 422 em bloco ref2v faz 1 retry no próprio Omni i2v sem image_urls (ZERO H3)',
    rFallback !== null && rFallback.ok === true &&
    rFallback.fallbacksSemRef === 1 && rFallback.posts === 3 &&
    rFallback.models.includes('google/gemini-omni-flash/v1.2/image-to-video') &&
    !rFallback.models.some((m) => /minimax|h3/i.test(m)))
}

// (E) Falha 5xx em bloco -> devolve { ok: false } sem retry cego (NUNCA cai em H3)
{
  let count5xx = 0
  const r5xx = await M.despacharOmniMultiBloco0612({
    casaExata: true, ehStandard: true, estrelaAtiva: false, segundosAlvo: 30, aspecto: '9:16',
    cenas: cenasBase, narracaoCompleta: cenasBase.map((c) => c.voiceover).join(' '), referencias: refsLimpas,
    submit: async () => { count5xx++; throw new Error('gemini_http_503') },
  })
  checa('E1 falha 5xx devolve ok=false sem retry cego (2 POSTs, ZERO H3)',
    r5xx !== null && r5xx.ok === false && count5xx === 2 && r5xx.idsAceitos.length === 0 && r5xx.blocosFalhos.length === 2)
}

// (F) Selo honesto em lib/engineLabel.ts + ligação real em route.ts
checa('F1 engineUsedDoFilmePadrao devolve omni para blocos Omni v1.2 e preserva h3_max_turbo para legados',
  L.engineUsedDoFilmePadrao({ quality: 'cinematic_ai', falModels: ['google/gemini-omni-flash/v1.2/reference-to-video', 'google/gemini-omni-flash/v1.2/reference-to-video'] }) === 'omni' &&
  L.engineUsedDoFilmePadrao({ quality: 'cinematic_ai', falModels: ['minimax/h3-max-turbo/image-to-video'] }) === 'h3_max_turbo' &&
  L.engineUsedDoFilmePadrao({ quality: 'cinematic_ai', falModels: [] }) === null)

checa('F2 route.ts liga despacharOmniMultiBloco0612 sem cair em submitAllScenes quando falha e assina clip_seconds/fal_models',
  ROTA.includes('despacharOmniMultiBloco0612') &&
  ROTA.includes('extrairReferenciasMultiBloco0612') &&
  ROTA.includes('despachoMultiBloco0612?.ok\n        ? { ids: despachoMultiBloco0612.ids, models: despachoMultiBloco0612.models }') &&
  ROTA.includes('ehStandardMultiBloco0612 || usedModel === SEEDANCE_MODEL || retiredVideoModel(usedModel)\n          ? { ids: [], models: [] }') &&
  ROTA.includes('response.clip_seconds = despachoMultiBloco0612.clipSeconds'))

// (M) Mutantes (10/10 devem morrer)
let mortos = 0
const mutantes = [
  ['M1 off vaza para public no despacho', (t) => t.replace('const modo = args.modo ?? OMNI_MULTIBLOCO_0612', "const modo = 'public'"),
    async (X) => (await X.despacharOmniMultiBloco0612({ modo: 'off', casaExata: true, ehStandard: true, estrelaAtiva: false, segundosAlvo: 30, aspecto: '9:16', cenas: cenasBase, narracaoCompleta: 'a b c', submit: async () => ({ requestId: '1', model: 'm', submittedAt: 't' }) })) !== null],
  ['M2 nao-Standard vaza no despacho', (t) => t.replace('if (!args.ehStandard || args.estrelaAtiva) return null', 'if (args.estrelaAtiva) return null'),
    async (X) => (await X.despacharOmniMultiBloco0612({ casaExata: true, ehStandard: false, estrelaAtiva: false, segundosAlvo: 30, aspecto: '9:16', cenas: cenasBase, narracaoCompleta: 'a b c', submit: async () => ({ requestId: '1', model: 'm', submittedAt: 't' }) })) !== null],
  ['M3 estrela vaza no despacho', (t) => t.replace('if (!args.ehStandard || args.estrelaAtiva) return null', 'if (!args.ehStandard) return null'),
    async (X) => (await X.despacharOmniMultiBloco0612({ casaExata: true, ehStandard: true, estrelaAtiva: true, segundosAlvo: 30, aspecto: '9:16', cenas: cenasBase, narracaoCompleta: 'a b c', submit: async () => ({ requestId: '1', model: 'm', submittedAt: 't' }) })) !== null],
  ['M4 folha reprovada vaza nas referencias', (t) => t.replace('if (nomeBruto && reprovadas?.has(nomeBruto)) continue', 'if (false) continue'),
    async (X) => X.extrairReferenciasMultiBloco0612({ characterReferences: [{ nome: 'Reprovado', url: 'https://v3b.fal.media/files/b/r.jpg' }], folhasReprovadas: new Set(['Reprovado']) }).length > 0],
  ['M5 passa mais de 2 folhas', (t) => t.replace('if (out.length >= 2) break', 'if (out.length >= 5) break'),
    async (X) => X.extrairReferenciasMultiBloco0612({ characterReferences: [{ nome: 'A', url: 'https://v3b.fal.media/files/b/1.jpg' }, { nome: 'B', url: 'https://v3b.fal.media/files/b/2.jpg' }, { nome: 'C', url: 'https://v3b.fal.media/files/b/3.jpg' }] }).length > 2],
  ['M6 ignora limparNome (vaza Elon Musk)', (t) => t.replace('const nomeLimpo = nomeBruto && args.limparNome ? String(args.limparNome(nomeBruto) ?? \'\').trim() : nomeBruto', 'const nomeLimpo = nomeBruto'),
    async (X) => X.extrairReferenciasMultiBloco0612({ characterReferences: [{ nome: 'Elon Musk', url: 'https://v3b.fal.media/files/b/1.jpg' }], limparNome: (n) => n.replace(/Elon Musk/gi, 'tech founder') })[0].descricao === 'Elon Musk'],
  ['M7 quebra retry 422 sem image_urls', (t) => t.replace('if (http4xx !== null && temRef && !directed)', 'if (false)'),
    async (X) => {
      let n = 0
      const r = await X.despacharOmniMultiBloco0612({ casaExata: true, ehStandard: true, estrelaAtiva: false, segundosAlvo: 30, aspecto: '9:16', cenas: cenasBase, narracaoCompleta: 'a b c', referencias: refsLimpas, submit: async (_e, m) => { n++; if (n === 1) { const err = new Error('x'); err.http = 422; throw err } return { requestId: 'ok', model: m, submittedAt: 't' } } })
      return r.ok === false
    }],
  ['M8 trata 408 timeout como 4xx e reenvia', (t) => t.replace('if (typeof h === \'number\' && h >= 400 && h < 500 && h !== 408) return h', 'if (typeof h === \'number\' && h >= 400 && h < 500) return h'),
    async (X) => {
      let n = 0
      await X.despacharOmniMultiBloco0612({ casaExata: true, ehStandard: true, estrelaAtiva: false, segundosAlvo: 30, aspecto: '9:16', cenas: cenasBase, narracaoCompleta: 'a b c', referencias: refsLimpas, submit: async () => { n++; const err = new Error('to'); err.http = 408; throw err } })
      return n > 2
    }],
  ['M9 esconde falha parcial como ok=true', (t) => t.replace('if (falhos.length > 0)', 'if (falhos.length > 99)'),
    async (X) => {
      let n = 0
      try {
        const r = await X.despacharOmniMultiBloco0612({ casaExata: true, ehStandard: true, estrelaAtiva: false, segundosAlvo: 30, aspecto: '9:16', cenas: cenasBase, narracaoCompleta: 'a b c', referencias: refsLimpas, submit: async (_e, m) => { n++; if (n === 1) throw new Error('503'); return { requestId: 'ok', model: m, submittedAt: 't' } } })
        return r.ok === true
      } catch { return true }
    }],
  ['M10 fallback sem ref mantem REFERENCES no prompt', (t) => t.replace(".replace(/\\s*REFERENCES:[^\\n]*/g, '')", ''),
    async (X) => {
      const vistos = []
      let n = 0
      await X.despacharOmniMultiBloco0612({ casaExata: true, ehStandard: true, estrelaAtiva: false, segundosAlvo: 30, aspecto: '9:16', cenas: cenasBase, narracaoCompleta: 'a b c', referencias: refsLimpas, submit: async (e, m) => { n++; vistos.push(String(e.prompt)); if (n === 1) { const err = new Error('422'); err.http = 422; throw err } return { requestId: 'ok', model: m, submittedAt: 't' } } })
      return vistos.some((p, idx) => idx > 0 && p.includes('REFERENCES:'))
    }],
  ['M11 aceita claim legado H3 como Omni Multi-Bloco', (t) => t.replace("fm.startsWith('google/gemini-omni-flash/')", 'true'),
    async (X) => X.ehClaimOmniMultiBloco0612({ omni_multibloco_0612: { motor: 'omni' }, fal_model: 'minimax/h3-max-turbo/text-to-video' }) === true],
  ['M12 perde passo 15s em OMNI_MULTIBLOCO_SIGNED_STEPS', (t) => t.replace('14, 15]', '14]'),
    async (X) => !X.OMNI_MULTIBLOCO_SIGNED_STEPS.includes(15)],
]

// (F3) Contrato real com /api/compose: alignSignedClipPlanWith preserva [15,15]/[15,15,15]/[15,15,15,15] e ignora H3 legado
const composeSrc = fs.readFileSync('app/api/compose/route.ts', 'utf8')
const klingShotsMod = createOfflineLoader()('lib/cinematic/klingShots.ts')
const claimOmni30 = {
  fal_model: 'google/gemini-omni-flash/v1.2/reference-to-video',
  omni_multibloco_0612: { versao: 'omni-multibloco-despacho-0612-v1', blocos_qtd: 2, motor: 'omni' },
  clip_seconds: [15, 15],
  clip_word_starts: [0, 37],
  voiceover_script: Array.from({ length: 74 }, (_, i) => `w${i}`).join(' '),
}
const urls2 = ['https://v3.fal.media/b1.mp4', 'https://v3.fal.media/b2.mp4']
const alinhado30 = klingShotsMod.alignSignedClipPlanWith(claimOmni30, urls2, urls2, M.OMNI_MULTIBLOCO_SIGNED_STEPS)
checa(
  'F3 compose/route.ts alinha clip_seconds [15,15] via ehClaimOmniMultiBloco0612 + OMNI_MULTIBLOCO_SIGNED_STEPS sem tocar H3 legado',
  composeSrc.includes('ehClaimOmniMultiBloco0612(cinematicBirthClaim.response)') &&
    composeSrc.includes('OMNI_MULTIBLOCO_SIGNED_STEPS') &&
    M.ehClaimOmniMultiBloco0612(claimOmni30) === true &&
    M.ehClaimOmniMultiBloco0612({ fal_model: 'minimax/h3-max-turbo/image-to-video', clip_seconds: [10, 10] }) === false &&
    alinhado30 !== null &&
    JSON.stringify(alinhado30.seconds) === '[15,15]' &&
    JSON.stringify(alinhado30.wordStarts) === '[0,37]',
)

for (const [nome, mut, detecta] of mutantes) {
  const X = carrega(mut)
  const morreu = await detecta(X)
  if (morreu) mortos++
  checa(`mutante morto: ${nome}`, morreu)
}

console.log(`\nResumo omni-multibloco-despacho-0612: ${ok} ok · ${falhas.length} falha(s) · ${mortos}/${mutantes.length} mutantes mortos`)
if (falhas.length > 0 || mortos < mutantes.length) { console.error('Falhas:', falhas); process.exit(1) }
