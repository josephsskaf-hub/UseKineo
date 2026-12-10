// KINEO-LIMPEZA-FINAL-V8-1012 [Item 16, Lista de 10 · V8] — guardião + mutantes.
// Garante que lib/acaoAteOFim3011.ts limpa câmera parada ("slow pull-back", "static shot", "fades to black")
// e enchimento contemplativo morto (", evoking…", ", capturing the vastness…") no último plano, atrás da chave
// LIMPEZA_FINAL_V8_1012 = 'internal', preservando ações físicas (contraprovas do kineo 3d: jar+spirit, bird,
// lantern light, actor holds still), pontuação limpa (zero "., " / ";," / espaço duplo) e teto de 512 cp.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/acaoAteOFim3011.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const carrega = (trocas = {}) => {
  const ld = createOfflineLoader({
    evaluationTimeoutMs: 120000,
    source: (rel, text) => (trocas[rel] ? trocas[rel](lf(text)) : text),
  })
  return { A: ld('@/' + MOD), K: ld('@/lib/kling4Trial.ts') }
}

const P = (x) => `Photoreal film. ${x}, no readable text, letters, numbers, labels or signage anywhere in the frame. Mouth closed, no speaking.`

function checagens({ A, K }, rotaSrc) {
  const f = []
  let okCount = 0
  const ok = (c, m) => { if (c) okCount++; else f.push(m) }

  // 1. Chave nasce 'internal'; cliente externo e 'off' = byte a byte
  ok(A.LIMPEZA_FINAL_V8_1012 === 'internal', `V8-1 chave deveria nascer 'internal' (veio ${A.LIMPEZA_FINAL_V8_1012})`)
  ok(A.limpezaFinalV8Ligada('internal', true) === true, 'V8-1 internal + casa deveria ligar')
  ok(A.limpezaFinalV8Ligada('internal', false) === false, 'V8-1 internal + cliente externo não pode ligar')
  ok(A.limpezaFinalV8Ligada('off', true) === false, 'V8-1 off + casa não pode ligar')
  ok(A.limpezaFinalV8Ligada('public', false) === true, 'V8-1 public + cliente deveria ligar')

  const planoComPullBack = P('A weathered lighthouse keeper raises a brass lantern on the cliff edge, slow pull-back')
  const planosCurto = [P('Opening shot with slow pull-back across the harbor'), planoComPullBack]
  const semOpcao = A.comAcaoAteOFim(planosCurto, [4, 4])
  ok(semOpcao[1] === planoComPullBack, 'V8-2 cliente externo (default internal) mudou o último plano')
  const offCasa = A.comAcaoAteOFim(planosCurto, [4, 4], { contaDaCasa: true, modoLimpezaV8: 'off' })
  ok(offCasa[1] === planoComPullBack, 'V8-2 modo off mudou o último plano')

  // 2. Câmera parada removida no último plano curto (< 5 s), planos anteriores intactos, sem injetar FRASE_ACAO_ATE_O_FIM
  const casaCurto = A.comAcaoAteOFim(planosCurto, [4, 4], { contaDaCasa: true })
  ok(casaCurto[0] === planosCurto[0], 'V8-3 plano anterior mudou (só o último deve limpar)')
  ok(!/slow pull-?back/iu.test(casaCurto[1]) && casaCurto[1].includes('raises a brass lantern on the cliff edge'), `V8-3 slow pull-back não saiu: ${casaCurto[1]}`)
  ok(!casaCurto[1].includes(A.FRASE_ACAO_ATE_O_FIM), 'V8-3 plano curto (4 s) não deveria ganhar FRASE_ACAO_ATE_O_FIM')
  ok(casaCurto[1].includes('no readable text') && casaCurto[1].endsWith('Mouth closed, no speaking.'), 'V8-3 perdeu proteção final')

  // 3. Padrões de câmera parada variados
  const parados = [
    ['slow pull back', P('A runner crosses the finish tape under stadium floodlights, slow pull back')],
    ['camera slowly pulls back', P('A sailor unties the heavy rope at dawn, camera slowly pulls back')],
    ['static shot', P('The clockmaker turns the brass gear with tweezers, static shot')],
    ['static final frame', P('The blacksmith plunges glowing iron into water, static final frame')],
    ['locked-off camera', P('A train glides past snow-covered pines, locked-off camera')],
    ['still frame', P('Raindrops strike the tin roof in silver rings, still frame')],
    ['frozen frame', P('A dancer leaps over sunlit dust motes, frozen frame')],
    ['camera holds still', P('The painter sweeps cobalt blue across canvas, camera holds still')],
    ['shot lingers quietly', P('The lantern swings in the sea wind, shot lingers quietly')],
    ['fades to black', P('The expedition crosses the stone bridge at dusk, fades to black')],
  ]
  for (const [rotulo, entrada] of parados) {
    const out = A.limparDesfechoEstaticoV8(entrada, { ativo: true })
    ok(out !== entrada && !new RegExp(rotulo.replace(/\s+/g, '\\s+'), 'iu').test(out) && out.includes('no readable text'), `V8-4 não limpou "${rotulo}": ${out}`)
  }

  // 4. Enchimento contemplativo morto removido (incluindo capturing/reflecting claramente abstratos)
  const abstratos = [
    [P("A solitary astronaut looks out over curved blue horizon, capturing the vastness of creation's beauty"), /capturing the vastness/iu],
    [P('The hiker climbs the snowy ridge at sunrise, evoking quiet awe'), /evoking quiet awe/iu],
    [P('The lantern glows above the harbor, symbolizing resilience'), /symbolizing resilience/iu],
    [P('Waves crash against black basalt cliffs, creating a sense of wonder'), /creating a sense of wonder/iu],
    [P('The pioneer drives the wooden wagon west, capturing the spirit of adventure'), /capturing the spirit of adventure/iu],
    [P('A lone wolf walks across moonlit snow, reflecting the deep solitude of winter'), /reflecting the deep solitude/iu],
    [P('Columns rise into mist, highlighting the sheer grandeur of the temple'), /highlighting the sheer grandeur/iu],
  ]
  for (const [entrada, re] of abstratos) {
    const out = A.limparDesfechoEstaticoV8(entrada, { ativo: true })
    ok(!re.test(out) && out.includes('no readable text'), `V8-5 enchimento abstrato ficou: ${out}`)
  }

  // 5. CONTRAPROVAS DO kineo 3d (ações físicas e reflexos visuais PRESERVADOS 100%)
  const contraprovas = [
    ['spirit na jarra', P('She seals the glass jar, capturing the spirit inside it')],
    ['pássaro na rede', P('He swings the woven net, capturing the bird mid-flight')],
    ['águia sem contenção', P('The photographer leans forward, capturing the golden eagle perched on the cliff')],
    ['reflexo de lanterna', P('The wet cobblestones shimmer, reflecting the lantern light in the alley')],
    ['reflexo de neon', P('Rain puddles gleam, reflecting the neon sign above the street')],
    ['ator parado escondido', P('The scout crouches behind the mossy boulder and holds still while the wolf walks past')],
    ['ação concreta com highlighting', P('The navigator points across the deck, highlighting the red route on the parchment map')],
  ]
  for (const [rotulo, entrada] of contraprovas) {
    const out = A.limparDesfechoEstaticoV8(entrada, { ativo: true })
    ok(out === entrada, `V8-6 contraprova física "${rotulo}" foi alterada: ${out}`)
  }

  // 6. Higiene de pontuação (zero "., " / ";," / ".." / espaço duplo) e proteção no COMEÇO preservada
  const pontoAntes = 'Photoreal film. Wide shot of a wooden boat crossing the bay. Slow pull-back, no readable text anywhere. Mouth closed, no speaking.'
  const limpoPonto = A.limparDesfechoEstaticoV8(pontoAntes, { ativo: true })
  ok(!/slow pull-?back/iu.test(limpoPonto) && !/\.,|\.;|;,|\.\s*\.|\s{2,}/u.test(limpoPonto) && limpoPonto.includes('no readable text anywhere'), `V8-7 pontuação quebrou: ${limpoPonto}`)

  const pontoAntesComPonto = 'Photoreal film. Wide shot of a wooden boat crossing the bay. Slow pull-back., no readable text anywhere. Mouth closed, no speaking.'
  const limpoPonto2 = A.limparDesfechoEstaticoV8(pontoAntesComPonto, { ativo: true })
  ok(!/slow pull-?back/iu.test(limpoPonto2) && !/\.,|\.;|;,|\.\s*\.|\s{2,}/u.test(limpoPonto2) && limpoPonto2.includes('bay. no readable text anywhere'), `V8-7 junção ". ," quebrou: ${limpoPonto2}`)

  const protComeco = 'Photoreal film, no readable text anywhere. A long tracking shot follows the runner up the hill, slow pull-back.'
  const limpoComeco = A.limparDesfechoEstaticoV8(protComeco, { ativo: true })
  ok(limpoComeco.startsWith('Photoreal film, no readable text anywhere. A long tracking shot follows the runner up the hill') && !/slow pull-?back/iu.test(limpoComeco), `V8-7 proteção do começo quebrou: ${limpoComeco}`)

  // 7. Orçamento: último plano longo perto do teto (442 cp) só cabe FRASE_ACAO_ATE_O_FIM depois que V8 limpa o enchimento
  const pertoDoTeto = P('A weathered wooden tall ship cuts through dark Atlantic swells under a copper sunset while the crew hauls wet canvas sails across the deck, capturing the vastness of quiet ocean solitude, evoking timeless wonder, slow pull-back')
  const semLimpeza = A.comAcaoAteOFim([planosCurto[0], pertoDoTeto], [5, 8], { contaDaCasa: false })
  const comLimpeza = A.comAcaoAteOFim([planosCurto[0], pertoDoTeto], [5, 8], { contaDaCasa: true })
  ok(!semLimpeza[1].includes(A.FRASE_ACAO_ATE_O_FIM), `V8-8 caso controle deveria estar acima do teto sem limpeza (${Array.from(pertoDoTeto).length} cp)`)
  ok(comLimpeza[1].includes(A.FRASE_ACAO_ATE_O_FIM) && !/slow pull-?back/iu.test(comLimpeza[1]) && Array.from(comLimpeza[1]).length <= A.TETO_COM_A_FRASE_3011, `V8-8 limpeza deveria liberar espaço para FRASE_ACAO_ATE_O_FIM: ${comLimpeza[1]}`)

  // 8. Nunca apaga "slow push-in" da própria FRASE_ACAO_ATE_O_FIM + idempotência + guarda de mínimo de 12 letras
  const idemp = A.comAcaoAteOFim(comLimpeza, [5, 8], { contaDaCasa: true })
  ok(idemp[1] === comLimpeza[1] && idemp[1].includes('slow push-in'), 'V8-9 não é idempotente ou apagou slow push-in')
  const curtoDemais = 'Slow pull-back, no readable text. Mouth closed, no speaking.'
  ok(A.limparDesfechoEstaticoV8(curtoDemais, { ativo: true }) === curtoDemais, 'V8-9 guarda de mínimo de 12 letras falhou')

  // 9. planosComAcaoAteOFim propaga opcoes.contaDaCasa e funciona com 'public' sem opcoes
  const falas = ['First short line.', 'Second longer sentence that takes the final six seconds of this film to complete the action clearly.']
  const t = { voiceovers: falas, wordsPerSecond: 2.5 }
  const viaCasa = A.planosComAcaoAteOFim(planosCurto, t, { contaDaCasa: true })
  const viaCliente = A.planosComAcaoAteOFim(planosCurto, t)
  ok(!/slow pull-?back/iu.test(viaCasa[1]) && viaCasa[1].includes(A.FRASE_ACAO_ATE_O_FIM), `V8-10 planosComAcaoAteOFim(casa) falhou: ${viaCasa[1]}`)
  ok(/slow pull-?back/iu.test(viaCliente[1]), 'V8-10 planosComAcaoAteOFim(cliente) não deveria limpar em internal')

  // 10. PROVA NO CHAMADOR REAL (kling4PorSecao + k4EnsaioRelato dry-run -> buildKling4TrialInput)
  const planos3 = [
    P('A sailor lights the brass lantern on deck'),
    P('Dark waves roll past the wooden bow at dusk'),
    P('A weathered lighthouse keeper raises a brass lantern on the cliff edge, evoking timeless solitude, slow pull-back'),
  ]
  const timing3 = { voiceovers: ['Night falls fast.', 'The tide turns cold.', 'He lifts the lantern high against the rising gale until the distant ship answers.'], wordsPerSecond: 2.5 }
  const payloadCasa = K.buildKling4TrialInput(A.planosComAcaoAteOFim(A.planosComLimpezaFinalV8(planos3, { contaDaCasa: true }), timing3), [], timing3).input
  const payloadExt = K.buildKling4TrialInput(A.planosComAcaoAteOFim(A.planosComLimpezaFinalV8(planos3, { contaDaCasa: false }), timing3), [], timing3).input
  const payloadBase = K.buildKling4TrialInput(A.planosComAcaoAteOFim(planos3, timing3), [], timing3).input
  const ultCasa = payloadCasa.multi_prompt[payloadCasa.multi_prompt.length - 1].prompt
  ok(!/slow pull-?back|evoking timeless solitude/iu.test(ultCasa) && ultCasa.includes(A.FRASE_ACAO_ATE_O_FIM) && ultCasa.includes('no readable text') && ultCasa.endsWith('Mouth closed, no speaking.') && Array.from(ultCasa).length <= 512, `V8-11 payload casa falhou: ${ultCasa}`)
  ok(JSON.stringify(payloadExt) === JSON.stringify(payloadBase), 'V8-11 payload cliente externo diferiu byte a byte da base')
  ok(/r\.prompts = planosComLimpezaFinalV8\(r\.prompts, \{ contaDaCasa: contaDaCasaExata2511\(user\.email\) \}\)/.test(rotaSrc), 'V8-11 rota (kling4PorSecao) não repassa contaDaCasa para planosComLimpezaFinalV8')
  ok(/motor1411\.kling4 = planosComLimpezaFinalV8\(motor1411\.kling4, \{ contaDaCasa: contaDaCasaExata2511\(user\.email\) \}\)/.test(rotaSrc), 'V8-11 rota (dry-run k4EnsaioRelato) não repassa contaDaCasa para planosComLimpezaFinalV8')

  return { f, okCount }
}

const rotaBase = lf(fs.readFileSync(ROTA, 'utf8'))
const base = checagens(carrega(), rotaBase)
if (base.f.length) {
  console.error('FAIL\n' + base.f.join('\n'))
  process.exit(1)
}
console.log(`ok · ${base.okCount} checagens passam na ponta`)

const MUT = [
  ['M1 chave nasce public em vez de internal', (s) => s.replace("export const LIMPEZA_FINAL_V8_1012: ModoLimpezaFinalV8 = 'internal'", "export const LIMPEZA_FINAL_V8_1012: ModoLimpezaFinalV8 = 'public'")],
  ['M2 internal liga para cliente externo', (s) => s.replace("modo === 'public' || (modo === 'internal' && contaDaCasa === true)", "modo === 'public' || modo === 'internal'")],
  ['M3 limpeza desplugada de comAcaoAteOFim', (s) => s.replace('out[k] = limparDesfechoEstaticoV8(out[k], { ativo: true })', 'void 0')],
  ['M4 PARADO_FINAL_V8_RE desativada', (s) => s.replace('.replace(PARADO_FINAL_V8_RE, \'\')', '')],
  ['M5 ENCHIMENTO_SEMPRE_ABSTRATO_V8_RE desativada', (s) => s.replace('.replace(ENCHIMENTO_SEMPRE_ABSTRATO_V8_RE, \'\')', '')],
  ['M6 ENCHIMENTO_EDITORIAL_V8_RE desativada', (s) => s.replace('.replace(ENCHIMENTO_EDITORIAL_V8_RE, \'\')', '')],
  ['M7 ENCHIMENTO_CAPTURING_V8_RE desativada', (s) => s.replace('limpa = limparSeguro(ENCHIMENTO_CAPTURING_V8_RE)(limpa)', '')],
  ['M8 ENCHIMENTO_REFLECTING_V8_RE desativada', (s) => s.replace('limpa = limparSeguro(ENCHIMENTO_REFLECTING_V8_RE)(limpa)', '')],
  ['M9 capturing volta a engolir spirit/bird físicos', (s) => s.replace('const ENCHIMENTO_CAPTURING_V8_RE = new RegExp(', 'const ENCHIMENTO_CAPTURING_V8_RE = /,\\s*capturing\\b[^,.]*/giu; const _unusedCap = new RegExp(')],
  ['M10 reflecting volta a engolir lantern light', (s) => s.replace('const ENCHIMENTO_REFLECTING_V8_RE = new RegExp(', 'const ENCHIMENTO_REFLECTING_V8_RE = /,\\s*reflecting\\b[^,.]*/giu; const _unusedRef = new RegExp(')],
  ['M11 quebra junção ". ," antes da proteção', (s) => s.replace("if (/[.!?]$/u.test(limpa) && /^,/u.test(prot)) return `${limpa} ${prot.replace(/^,\\s*/u, '')}`", '')],
  ['M12 remove guarda de mínimo de 12 letras', (s) => s.replace("|| limpa.replace(/[^\\p{L}]+/gu, '').length < 12", '')],
  ['M13 planosComAcaoAteOFim ignora opcoes', (s) => s.replace('if (opcoes) return comAcaoAteOFim(planos, segundos, opcoes)', '')],
  ['M14 ignora guarda de proteção do começo', (s) => s.replace('.find((x) => soProtecaoFim(plano.slice(x.index ?? 0)))', '.find(() => true)')],
  ['M15 planosComLimpezaFinalV8 não limpa o último plano', (s) => s.replace('if (k < 0 || !limpezaFinalV8Ligada(opcoes?.modoLimpezaV8 ?? LIMPEZA_FINAL_V8_1012, opcoes?.contaDaCasa === true)) return out', 'return out')],
]

let vivos = 0
for (const [nome, troca] of MUT) {
  const src = lf(fs.readFileSync(MOD, 'utf8'))
  if (troca(src) === src) {
    console.error('MUTANTE NÃO APLICOU: ' + nome)
    vivos++
    continue
  }
  const r = checagens(carrega({ [MOD]: troca }), rotaBase)
  if (!r.f.length) {
    console.error('MUTANTE VIVO: ' + nome)
    vivos++
  } else {
    console.log('morto · ' + nome)
  }
}

const MUT_ROTA = [
  ['M16 rota remove planosComLimpezaFinalV8 no envio (kling4PorSecao)', (r) => r.replace("r.prompts = planosComLimpezaFinalV8(r.prompts, { contaDaCasa: contaDaCasaExata2511(user.email) })", 'void 0')],
  ['M17 rota remove planosComLimpezaFinalV8 no dry-run (k4EnsaioRelato)', (r) => r.replace("motor1411.kling4 = planosComLimpezaFinalV8(motor1411.kling4, { contaDaCasa: contaDaCasaExata2511(user.email) })", 'void 0')],
]
for (const [nome, troca] of MUT_ROTA) {
  const m = troca(rotaBase)
  if (m === rotaBase) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  const r = checagens(carrega(), m)
  if (!r.f.length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}

if (vivos) {
  console.error(`FAIL · ${vivos} mutante(s) vivo(s)`)
  process.exit(1)
}
console.log(`PASS · ${base.okCount} ok · ${MUT.length + MUT_ROTA.length}/${MUT.length + MUT_ROTA.length} mutantes mortos`)
process.exit(0)
