// ═══ KINEO-HOME-TEXTOS-2026-10-12 — as frases da home que diziam coisa falsa ═══════════════════════════════════════
// POR QUÊ (fundador 12/10, "tudo sim" à auditoria da home): a FAQ prometia a faixa de minutos do "Fast Mode"
// (o Kineo 1/"Fast Mode" não é oferecido a conta nova desde 29/09; o filme de verdade é Seedance 1.5 com cenas geradas
// por IA) e que a IA "achava" o vídeo (quem procurava banco de imagens era o Kineo 1; hoje cada cena é GERADA).
// A mesma FAQ é espelhada VERBATIM no FAQPage JSON-LD (components/StructuredData.tsx) — o Google exige que o schema
// repita o texto visível. Para as duas superfícies nunca mais divergirem, as respostas moram AQUI e as duas importam.
// O tempo NÃO é digitado: vem da mesma fonte do /ai-video-index (lib/seo/measuredRenderTime.ts → PRODUCT_TIME, o
// motor-manchete com renders de cliente, hoje Seedance 1.5 com mediana medida de 5.9 min). Edição nova do índice
// atualiza a home sozinha. Sem motor-manchete, a frase cai numa versão sem número (nunca inventa).
import { renderTimeAnswer } from '@/lib/pricing/confiancaPricing3011' // KINEO-PRICING-CONFIANCA-3011

export const HOME_TEXTOS_MARK = 'KINEO-HOME-TEXTOS-2026-10-12'

/** "Do I need any editing skills?" — a IA GERA cada cena (não procura vídeo de banco). */
export const HOME_FAQ_EDITING_ANSWER =
  'None. You type one idea and the AI writes the script, records the voice, generates every scene and adds captions.'

/** "How long does one video take?" — o tempo medido do filme de verdade (Seedance 1.5), não a faixa do Kineo 1. */
// KINEO-PRICING-CONFIANCA-3011 — o "Seedance 1.5, mediana de 5,9 min" era a edição de outubro do índice, com um motor que não faz mais o
// filme grátis. Hoje: a medida de 56 filmes de cliente (24–30/11) por motor, a mesma frase do FAQ da /pricing. O índice segue sendo a
// fonte das páginas de motor (PRODUCT_TIME); a home e o JSON-LD dela leem esta resposta.
export const HOME_FAQ_TIME_ANSWER = renderTimeAnswer()
