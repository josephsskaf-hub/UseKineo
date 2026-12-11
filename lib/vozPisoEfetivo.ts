// KINEO-VOZ-PISO-EFETIVO-1112 [CEO 11/12 17:36: "a mesma constante da KINEO-VOZ-NAO-ARRASTA-2026-09-15, extraída para um lugar comum"]
//
// O piso único da voz EFETIVA: velocidade pedida à TTS × velocidade da persona (lib/compose generateTTS multiplica as duas).
// Abaixo disso a voz arrasta e o cliente ouve (Kling 976eb60d, 15/09: 0,795 × 0,92 = 0,73). Vale para o corretivo do compose
// (KINEO-VOZ-NAO-ARRASTA-2026-09-15) e para a voz lenta do multibloco (KINEO-VOZ-LENTA-1112). Módulo puro.
export const VOZ_PISO_EFETIVO = 0.85
