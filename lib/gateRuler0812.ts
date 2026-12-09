// KINEO-REGUA-DO-PORTAO-0812 — a régua que o portão de narração usou na recusa viaja até a expansão.
// O portão (/api/generate-video-cinematic) mede a fala na voz da persona escolhida no servidor; a expansão
// (/api/expand-script) só conhecia a família do motor (3,1 pal/s nos clássicos). Com réguas diferentes a
// expansão dizia "ainda curto" para um texto que o portão aceitaria (caso 66c9f9ed, 08/12 20:58).
// Faixa aceita: as vozes medidas da casa vão de ~2,0 a 3,1 pal/s; 1,5–3,5 cobre velocidade escrita sem
// aceitar lixo. Fora da faixa, ou sem alvo: null, e a expansão segue com a régua de sempre.
export const GATE_RULER_MIN_WPS = 1.5
export const GATE_RULER_MAX_WPS = 3.5

export function gateRulerFor(targetSeconds: unknown, gateWordsPerSecond: unknown): number | null {
  const alvo = Number(targetSeconds)
  const wps = Number(gateWordsPerSecond)
  if (!Number.isFinite(alvo) || alvo <= 0) return null
  if (typeof gateWordsPerSecond !== 'number' || !Number.isFinite(wps)) return null
  if (wps < GATE_RULER_MIN_WPS || wps > GATE_RULER_MAX_WPS) return null
  return Math.round(wps * 100) / 100
}
