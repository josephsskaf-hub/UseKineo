// KINEO-SUPERFICIE-PLACA-ALERTA-0612 — guardião offline + mutantes (Missão 10x · 06/12: 0512-1833 Kapa).
// Prova executando o código real de lib/cinematic/superficieSemTexto.ts:
//   (A) chave OFF = comportamento idêntico à base (plain block of colour);
//   (B) warning/danger/caution/hazard/forbidden sign usa pictograma geométrico sem palavras (nunca bloco liso vazio);
//   (C) placas comuns/neon seguem "Every sign is a plain block of colour." byte a byte;
//   (D) negação ("no warning signs") continua vazia e semSuperficieAlheia0412 limpa herança alheia em metade fundida;
//   (M) 6/6 mutantes morrem.
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (n, c) => { if (c) { ok++; console.log('  ok  ' + n) } else { falhas.push(n); console.log('  FALHA ' + n) } }

const F = 'lib/cinematic/superficieSemTexto.ts'
const carrega = (mut) => createOfflineLoader({ source: (rel, text) => (rel === F && mut ? mut(text) : text) })(F)

const ON = carrega()
const OFF = carrega((t) => t.replace('export const SUPERFICIE_PLACA_ALERTA_0612: boolean = true', 'export const SUPERFICIE_PLACA_ALERTA_0612: boolean = false'))

const P_KAPA = 'A traveler points at a yellow warning sign on the rocky cliff edge overlooking the waves.'
const P_DANGER = 'Close-up of a weathered danger sign near the crashing surf.'
const P_FORBIDDEN = 'A rusted forbidden sign stands beside the jungle trail.'
const P_NEON = 'Neon signs above the street at night.'
const P_BAR = 'A neon sign above the bar flickers.'
const P_NEG = 'A peaceful cliff path with no warning signs in sight.'

// (A) Chave OFF = comportamento anterior byte a byte
checa('A1 OFF: warning sign volta para plain block of colour byte a byte',
  OFF.fraseUnicaDeSuperficie(P_KAPA) === 'Every sign is a plain block of colour.')

// (B) ON: warning/danger/forbidden sign ganha pictograma geométrico sem palavras (sem bloco vazio)
const fKapa = ON.fraseUnicaDeSuperficie(P_KAPA)
const fDanger = ON.fraseUnicaDeSuperficie(P_DANGER)
const fForb = ON.fraseUnicaDeSuperficie(P_FORBIDDEN)
checa('B1 ON: 0512-1833 Kapa warning sign usa pictograma geométrico sem palavras',
  fKapa.includes('geometric hazard triangle or exclamation icon with no words') && !fKapa.includes('plain block of colour'))
checa('B2 ON: danger sign e forbidden sign usam pictograma sem palavras',
  fDanger.includes('geometric hazard triangle') && fForb.includes('geometric hazard triangle'))

// (C) Placas comuns / neon intocadas byte a byte
checa('C1 ON: placas comuns e neon continuam plain block of colour byte a byte',
  ON.fraseUnicaDeSuperficie(P_NEON) === 'Every sign is a plain block of colour.' &&
  ON.fraseUnicaDeSuperficie(P_BAR) === 'Every sign is a plain block of colour.')

// (D) Negação e semSuperficieAlheia0412
checa('D1 negação ("no warning signs") não injeta nada', ON.frasesDeSuperficie(P_NEG).length === 0)
const metadeAlheia = 'Wide shot of calm ocean waves at sunset, no readable text. Every warning sign displays only a bold simple geometric hazard triangle or exclamation icon with no words. Mouth closed, no speaking.'
checa('D2 semSuperficieAlheia0412 remove pictograma herdado em metade sem placa',
  !ON.semSuperficieAlheia0412(metadeAlheia).includes('geometric hazard triangle'))
const metadePropria = 'A traveler points at a yellow warning sign on the cliff, no readable text. Every warning sign displays only a bold simple geometric hazard triangle or exclamation icon with no words. Mouth closed, no speaking.'
checa('D3 semSuperficieAlheia0412 preserva pictograma quando a própria metade cita warning sign',
  ON.semSuperficieAlheia0412(metadePropria).includes('geometric hazard triangle'))

// (M) Mutantes — todos devem morrer
let mortos = 0
const mutantes = [
  ['M1 chave desligada', (t) => t.replace('export const SUPERFICIE_PLACA_ALERTA_0612: boolean = true', 'export const SUPERFICIE_PLACA_ALERTA_0612: boolean = false'),
    (M) => !M.fraseUnicaDeSuperficie(P_KAPA).includes('geometric hazard triangle')],
  ['M2 deixa plain block of colour junto', (t) => t.replace('if (idx >= 0) base[idx] = PLACA_ALERTA_ICONE_0612', 'if (false) base[idx] = PLACA_ALERTA_ICONE_0612'),
    (M) => M.fraseUnicaDeSuperficie(P_KAPA).includes('plain block of colour')],
  ['M3 remove danger da regex', (t) => t.replace('warning|danger|caution', 'warning|caution'),
    (M) => !M.fraseUnicaDeSuperficie(P_DANGER).includes('geometric hazard triangle')],
  ['M4 remove forbidden da regex', (t) => t.replace('prohibited|forbidden|no', 'prohibited|no'),
    (M) => !M.fraseUnicaDeSuperficie(P_FORBIDDEN).includes('geometric hazard triangle')],
  ['M5 dispara em neon sign comum', (t) => t.replace('if (SUPERFICIE_PLACA_ALERTA_0612 && PLACA_ALERTA_0612.test(p))', 'if (SUPERFICIE_PLACA_ALERTA_0612 && /sign/i.test(p))'),
    (M) => M.fraseUnicaDeSuperficie(P_NEON) !== 'Every sign is a plain block of colour.'],
  ['M6 semSuperficieAlheia0412 esquece PLACA_ALERTA_ICONE_0612', (t) => t.replace('...(SUPERFICIE_PLACA_ALERTA_0612 ? [PLACA_ALERTA_ICONE_0612] : []),', ''),
    (M) => M.semSuperficieAlheia0412(metadeAlheia).includes('geometric hazard triangle')],
]
for (const [nome, mut, check] of mutantes) {
  const M = carrega(mut)
  const morreu = check(M)
  if (morreu) mortos++
  checa(`mutante morto: ${nome}`, morreu)
}

console.log(`\nResumo superficie-placa-alerta-0612: ${ok} ok · ${falhas.length} falha(s) · ${mortos}/${mutantes.length} mutantes mortos`)
if (falhas.length) { console.error('Falhas:', falhas); process.exit(1) }
