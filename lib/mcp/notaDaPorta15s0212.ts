// KINEO-ROTULO-PORTA-15S-0212 · KINEO-PLUGIN-MOTOR-HONESTO-0312 [CEO 03/12: tirar o import circular chatgptContract → studioMcp → kineoMcp → chatgptContract]
// Módulo-FOLHA da porta do filme padrão de 15 s vertical: a regra (portaPublica15s0212), a ordem real dos motores (rotuloDaPorta15s0212) e a nota da oferta
// (notaDaPorta15s0212). Movido de lib/mcp/studioMcp.ts sem mudar um byte de saída: studioMcp importa e reexporta daqui; o app do ChatGPT (chatgptContract)
// importa só daqui. NUNCA importar lib/mcp/kineoMcp, lib/mcp/studioMcp nem lib/mcp/chatgptContract (guardião: scripts/test-plugin-motor-honesto-0312.mjs, (C)).
// Nomes de motor só de lib/engineLabel e da régua única de lib/gptHandoff (rotuloDoMotorNaData).
import type { HandoffEngine } from '@/lib/gptHandoff'
import { FILME_15S_SEM_H3_0212, type ModoFilme15sSemH30212 } from '@/lib/cinematic/filme15sSemH30212'
import { engineLabelFor } from '@/lib/engineLabel'

// ═══ KINEO-ROTULO-PORTA-15S-0212 [CEO 02/12: selo honesto com a porta 'public'] — o filme padrão de 15 s vertical ('seedance', formato film) entra na porta
// lib/cinematic/filme15sSemH30212: Gemini Omni Flash 1.2 primeiro, Kling 4.0 na queda, MiniMax H3 Turbo só como última reserva. Com a chave 'public', a oferta e o
// "render iniciado" dizem essa ordem; com 'internal' (só a casa) ou 'off', o texto é o de antes, byte a byte.
export function portaPublica15s0212(i: { engine: string; seconds: number; aspect: string; format?: string | null }, modo: ModoFilme15sSemH30212 = FILME_15S_SEM_H3_0212): boolean {
  return modo === 'public' && i.engine === 'seedance' && i.seconds === 15 && i.aspect === '9:16' && (i.format ?? 'film') === 'film'
}
/** A ordem real da porta, com os nomes públicos de lib/engineLabel. */
import { nomePadrao0201 } from '@/lib/cinematic/motorPadrao0201'
export function rotuloDaPorta15s0212(): string {
  const omni = engineLabelFor(null, 'omni')!
  if (nomePadrao0201(omni) !== omni) return `${nomePadrao0201(omni)} when eligible (falls back to ${omni})`
  return `${engineLabelFor(null, 'omni')} (falls back to ${engineLabelFor(null, 'kling4')})`
}
// KINEO-ROTULO-PORTA-15S-0212 [revisão 03/12, achado 2] — a OFERTA (kineo_account e tools/list) diz a porta: com a chave 'public', o motor 'seedance' leva a nota de
// que o filme de 15 s vertical (9:16) tenta o Gemini primeiro; 35 s, 16:9 e os outros motores seguem o rótulo do motor. Com 'off'/'internal', nada muda (sem nota).
// O rótulo do resto é rotuloDoMotorNaData(engine) sem data, o MESMO que studioEngineLabel(engine) devolvia aqui antes da mudança de lugar.
export function notaDaPorta15s0212(engine: HandoffEngine, modo: ModoFilme15sSemH30212 = FILME_15S_SEM_H3_0212): string | null {
  if (!portaPublica15s0212({ engine, seconds: 15, aspect: '9:16', format: 'film' }, modo)) return null
  return `the 15s vertical (9:16) film tries ${rotuloDaPorta15s0212()} when available`
}
