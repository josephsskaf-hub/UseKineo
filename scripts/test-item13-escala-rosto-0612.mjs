// KINEO-ITEM13-ESCALA-ROSTO-0612 — guardião offline + 10 mutantes (Item 13 · V4).
// Prova:
//  (A) Bloqueio de "Wide shot." em plano de rosto/expressão (caso real 0312-1520 c3 e 0412-0835 c2/c3):
//      - expressão facial após plano médio vira Close-up, NUNCA Wide shot;
//      - 2º plano médio de rosto seguido vira Close-up, NUNCA Wide shot;
//      - saindo de Close-up para outro rosto/mão vira Medium shot (preserva 657ad797);
//      - "eyes" dentro de "Identity: ..." ou "Mouth closed" na cauda NÃO enganam o detector (corpoDoPlano limpo).
//  (B) arcoDeEscalaOmni0612:
//      - chave ARCO_ESCALA_OMNI_0612 nasce 'internal'; OFF/cliente externo = intacto byte a byte;
//      - ON (casa): fixa só stills[0] (start_image_url do Gemini Omni) e varia planos 2..N (destrava 3 planos médios de 0412-0835).
//  (M) 10/10 mutantes mortos.
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (n, c) => { if (c) { ok++; console.log('  ok  ' + n) } else { falhas.push(n); console.log('  FALHA ' + n) } }

const MOD = 'lib/kling4PlanoVariado.ts'
const carrega = (mut) => createOfflineLoader({ source: (rel, text) => (rel === MOD && mut ? mut(text) : text) })(MOD)
const M = carrega()

const cauda = ' Mouth closed, no speaking.'

// (A1) Caso 0312-1520 c3: plano médio → expressão facial sem escala escrita (sem wide no vizinho) → vira Close-up, NUNCA Wide shot
const caso1520 = [
  'Photoreal film. A medium shot of the detective entering the dusty library.' + cauda,
  'Photoreal film. Her tense expression hardens as she stares at the open ledger.' + cauda,
]
const r1520 = M.planosComEscalaVariada(caso1520, [null, null])
const r1520Off = M.planosComEscalaVariada(caso1520, [null, null], { modoRosto: 'off' })
checa('A1 caso 0312-1520 c3: expressão facial após plano médio vira Close-up (e modo off reproduz o bug Wide shot)',
  r1520.escalas[1] === 'detalhe' &&
  r1520.prompts[1].includes('Close-up.') &&
  !r1520.prompts[1].includes('Wide shot') &&
  r1520Off.escalas[1] === 'aberto' &&
  r1520Off.prompts[1].includes('Wide shot.'))

// (A2) Dois planos médios seguidos onde o 2º é de rosto ("Medium shot of Tom's face") → vira Close-up, NUNCA Wide shot
const doisMediosRosto = [
  'Photoreal film. A medium shot of Tom walking down the wooden pier.' + cauda,
  "Photoreal film. A medium shot of Tom's face reacting to the sudden siren." + cauda,
]
const rMedios = M.planosComEscalaVariada(doisMediosRosto, [null, null])
checa('A2 dois planos médios com rosto no 2º: troca para close-up (nunca wide shot em rosto)',
  rMedios.escalas[1] === 'detalhe' &&
  /a close-up of Tom's face/i.test(rMedios.prompts[1]) &&
  !/wide shot/i.test(rMedios.prompts[1]))

// (A3) Close-up seguido de expressão facial → vira Medium shot (nunca dois closes seguidos e nunca Wide shot)
const doisClosesExpr = [
  'Photoreal film. A close-up of the brass compass needle spinning wildly.' + cauda,
  'Photoreal film. Her startled expression and tearful gaze toward the dark cabin.' + cauda,
]
const rCloses = M.planosComEscalaVariada(doisClosesExpr, [null, null])
checa('A3 close-up seguido de expressão facial vira Medium shot (sem repetir close nem pular para wide)',
  rCloses.escalas[1] === 'medio' &&
  rCloses.prompts[1].includes('Medium shot.') &&
  !rCloses.prompts[1].includes('Wide shot'))

// (A4) Paisagem com ficha mencionando "brown eyes" e cauda "Mouth closed": NÃO dispara regra de rosto
const paisagemComFicha = [
  'Photoreal film. A medium shot of the lighthouse keeper checking the lantern.' + cauda,
  'Photoreal film. Identity: a woman with warm brown eyes and a wool coat. Stormy ocean waves crash against the dark basalt cliff at dusk.' + cauda,
]
const rPaisagem = M.planosComEscalaVariada(paisagemComFicha, [null, null])
checa('A4 "eyes" dentro de Identity: e "Mouth" na cauda não falsificam plano de rosto (paisagem vai a Wide shot)',
  rPaisagem.escalas[1] === 'aberto' && rPaisagem.prompts[1].includes('Wide shot.'))

// (A5) Contraprova da VOLTA: sanduíche [médio, expressão facial sem escala, close-up] e [close-up, expressão, médio] NUNCA caem em Wide shot
const sanduicheMC = [
  'Photoreal film. A medium shot of the detective entering the dusty library.' + cauda,
  'Photoreal film. Her tense expression hardens as she stares at the ledger.' + cauda,
  'Photoreal film. A close-up of the brass key turning in the lock.' + cauda,
]
const sanduicheCM = [
  'Photoreal film. A close-up of the brass key turning in the lock.' + cauda,
  'Photoreal film. Her tense expression hardens as she stares at the ledger.' + cauda,
  'Photoreal film. A medium shot of the detective leaving the library.' + cauda,
]
const rSandMC = M.planosComEscalaVariada(sanduicheMC, [null, null, null])
const rSandCM = M.planosComEscalaVariada(sanduicheCM, [null, null, null])
checa('A5 sanduíches [médio, rosto, close] e [close, rosto, médio] NUNCA emitem Wide shot',
  rSandMC.escalas[1] === 'detalhe' && !rSandMC.prompts[1].includes('Wide shot') &&
  rSandCM.escalas[1] === 'medio' && !rSandCM.prompts[1].includes('Wide shot'))

// (B1) Chave ARCO_ESCALA_OMNI_0612 nasce internal; OFF/cliente externo = intacto byte a byte
const caso0835 = [
  'Photoreal film. A medium shot of Tom Reyes opening the dusty cellar door.' + cauda,
  'Photoreal film. A medium shot of Margaret lifting a glowing glass lantern.' + cauda,
  'Photoreal film. A medium shot of the stone archway collapsing into fog.' + cauda,
]
const stills3 = ['https://v3b.fal.media/s1.jpg', 'https://v3b.fal.media/s2.jpg', 'https://v3b.fal.media/s3.jpg']
const rOmniOff = M.arcoDeEscalaOmni0612(caso0835, stills3, { modo: 'off', casaExata: true })
const rOmniCli = M.arcoDeEscalaOmni0612(caso0835, stills3, { casaExata: false })
checa('B1 ARCO_ESCALA_OMNI_0612 nasce internal e OFF/cliente externo devolvem prompts intactos byte a byte',
  M.ARCO_ESCALA_OMNI_0612 === 'internal' &&
  rOmniOff.trocados.length === 0 && JSON.stringify(rOmniOff.prompts) === JSON.stringify(caso0835) &&
  rOmniCli.trocados.length === 0 && JSON.stringify(rOmniCli.prompts) === JSON.stringify(caso0835))

// (B2) ON (casa) no caso 0412-0835: preserva plano 0 (start_image_url) e varia planos 2 e 3 (sem 3 médios seguidos)
const rOmniOn = M.arcoDeEscalaOmni0612(caso0835, stills3, { casaExata: true })
checa('B2 caso 0412-0835 ON: fixa só plano 1 (start_image_url) e cria arco variado nos planos 2..3 sem escalas vizinhas iguais',
  rOmniOn.prompts[0] === caso0835[0] &&
  rOmniOn.trocados.includes(1) &&
  rOmniOn.escalas[0] !== rOmniOn.escalas[1] &&
  rOmniOn.escalas[1] !== rOmniOn.escalas[2])

// (B3) Caso 0412-0835 sem start_image (stills[0]=null): todos os 3 planos livres e sem repetição vizinha
const rOmniSemStart = M.arcoDeEscalaOmni0612(caso0835, [null, stills3[1], stills3[2]], { casaExata: true })
checa('B3 sem start_image_url: planos 2..3 continuam livres e sem escalas vizinhas repetidas',
  rOmniSemStart.escalas[0] !== rOmniSemStart.escalas[1] &&
  rOmniSemStart.escalas[1] !== rOmniSemStart.escalas[2])

// (M) 10 Mutantes
let mortos = 0
const mutantes = [
  ['M1 PLANO_VARIADO_ROSTO_0612 vira off', (t) => t.replace("PLANO_VARIADO_ROSTO_0612: 'off' | 'all' = 'all'", "PLANO_VARIADO_ROSTO_0612: 'off' | 'all' = 'off'"),
    (X) => X.planosComEscalaVariada(caso1520, [null, null]).escalas[1] !== 'detalhe'],
  ['M2 ARCO_ESCALA_OMNI_0612 nasce public', (t) => t.replace("ARCO_ESCALA_OMNI_0612: ModoPlanoVariado = 'internal'", "ARCO_ESCALA_OMNI_0612: ModoPlanoVariado = 'public'"),
    (X) => X.ARCO_ESCALA_OMNI_0612 !== 'internal'],
  ['M3 remove expression/gaze/stare de ROSTO_EXPRESSAO_0612_RE', (t) => t.replace('|expression|gaze|tears|smile|frown|stare|portrait', ''),
    (X) => X.planosComEscalaVariada(caso1520, [null, null]).escalas[1] !== 'detalhe'],
  ['M4 rosto após médio prefere aberto', (t) => t.replace("['detalhe', 'medio']", "['aberto', 'medio', 'detalhe']"),
    (X) => X.planosComEscalaVariada(doisMediosRosto, [null, null]).escalas[1] !== 'detalhe'],
  ['M5 rosto após detalhe prefere aberto', (t) => t.replace("['medio', 'detalhe']", "['aberto', 'medio', 'detalhe']"),
    (X) => X.planosComEscalaVariada(doisClosesExpr, [null, null]).escalas[1] !== 'medio'],
  ['M11 sanduíche [médio, rosto, close] volta a vazar Wide shot se aberto retorna na lista', (t) => t.replace("['detalhe', 'medio']", "['detalhe', 'medio', 'aberto']"),
    (X) => X.planosComEscalaVariada(sanduicheMC, [null, null, null]).escalas[1] === 'aberto'],
  ['M6 ignora modoRosto off', (t) => t.replace("modoRosto === 'all' && ROSTO_EXPRESSAO_0612_RE", 'ROSTO_EXPRESSAO_0612_RE'),
    (X) => X.planosComEscalaVariada(caso1520, [null, null], { modoRosto: 'off' }).escalas[1] === 'detalhe'],
  ['M7 usa prompt bruto em vez de corpoDoPlano (eyes da Identity vaza)', (t) => t.replace('ROSTO_EXPRESSAO_0612_RE.test(corpoDoPlano(prompt))', 'ROSTO_EXPRESSAO_0612_RE.test(prompt)'),
    (X) => X.planosComEscalaVariada(paisagemComFicha, [null, null]).escalas[1] !== 'aberto'],
  ['M8 arcoDeEscalaOmni0612 ignora chave off', (t) => t.replace('if (!planoVariadoLigado(modo, opcoes?.casaExata === true))', 'if (false)'),
    (X) => X.arcoDeEscalaOmni0612(caso0835, stills3, { modo: 'off', casaExata: true }).trocados.length > 0],
  ['M9 arcoDeEscalaOmni0612 fixa todos os stills (volta a travar 0412-0835)', (t) => t.replace('i === 0 ? (stills[0] ?? null) : null', 'stills[i] ?? null'),
    (X) => X.arcoDeEscalaOmni0612(caso0835, stills3, { casaExata: true }).trocados.length === 0],
  ['M10 arcoDeEscalaOmni0612 solta o plano 0 mesmo com start_image_url', (t) => t.replace('i === 0 ? (stills[0] ?? null) : null', 'null'),
    (X) => {
      const semEscala0 = ['Photoreal film. Tom Reyes opens the dusty cellar door.' + cauda, caso0835[1], caso0835[2]]
      return X.arcoDeEscalaOmni0612(semEscala0, stills3, { casaExata: true }).prompts[0] !== semEscala0[0]
    }],
]

for (const [nome, mut, detecta] of mutantes) {
  const X = carrega(mut)
  const morreu = detecta(X)
  if (morreu) mortos++
  checa(`mutante morto: ${nome}`, morreu)
}

console.log(`\nResumo item13-escala-rosto-0612: ${ok} ok · ${falhas.length} falha(s) · ${mortos}/${mutantes.length} mutantes mortos`)
if (falhas.length > 0 || mortos < mutantes.length) { console.error('Falhas:', falhas); process.exit(1) }
