// IMAGEM-APROVADA-2212 — a abertura que o juiz aprovou não é trocada por imagem que ninguém aprovou.
// O passo do personagem põe o quadro refeito no lugar do original. Quando o juiz desse quadro cai por tempo (filme ea8f85af) ou quando a
// cena recebe um quadro novo sem juiz (4d684a6e), a conferência do envio recusa a troca e o motor recebia só texto.
// Regra: volta a abertura ORIGINAL só se ela tem PASS do juiz e o substituto não foi reprovado (FAIL). Reprovação de personagem continua
// valendo; imagem de outra cena nunca vira abertura; nenhuma imagem nova é gerada.
// A original nasceu ANTES da folha do personagem. Por isso não volta quando outra cena segue com quadro refeito aprovado (o motor reserva
// receberia dois personagens diferentes) nem quando a rota avisa que o personagem é fixo: do cliente, do desenho, do episódio ou com a ficha mudada.
import { approvedKling4TrialStills } from '@/lib/kling4Trial'

type Relatos = NonNullable<Parameters<typeof approvedKling4TrialStills>[1]>
type Extras = NonNullable<Parameters<typeof approvedKling4TrialStills>[2]>

export type AberturaAprovada2212 = { url: string | null; voltou: boolean; motivo: 'ja_aprovada' | 'original_sem_aprovacao' | 'substituta_reprovada' | 'personagem_fixo' | 'outra_cena_refeita' | 'voltou' }

export function aberturaAprovada2212(a: {
  atual: string | null | undefined
  original: string | null | undefined
  relatosDoOriginal: Relatos
  relatosDoPersonagem: Relatos
  extras?: Extras
  personagemFixo: boolean
  /** Todas as cenas, na ordem: o quadro de agora e o de antes da folha. */
  cenasAtuais: readonly (string | null)[]
  cenasOriginais: readonly (string | null)[]
}): AberturaAprovada2212 {
  const atual = a.atual ?? null, original = a.original ?? null, extras = a.extras ?? []
  const vale = (url: string | null, relatos: Relatos) => approvedKling4TrialStills([url], relatos, extras)[0] !== null
  if (vale(atual, [...a.relatosDoOriginal, ...a.relatosDoPersonagem])) return { url: atual, voltou: false, motivo: 'ja_aprovada' }
  if (!original || !vale(original, a.relatosDoOriginal)) return { url: atual, voltou: false, motivo: 'original_sem_aprovacao' }
  const reprovada = a.relatosDoPersonagem.some((r) => r.cena === 1 && r.tentativas.some((t) => t.veredito === 'FAIL')) ||
    extras.some((e) => e.cena === 1 && e.veredito === 'FAIL')
  if (reprovada) return { url: atual, voltou: false, motivo: 'substituta_reprovada' }
  if (a.personagemFixo) return { url: atual, voltou: false, motivo: 'personagem_fixo' }
  const aprovadas = approvedKling4TrialStills(a.cenasAtuais, [...a.relatosDoOriginal, ...a.relatosDoPersonagem], extras)
  if (aprovadas.some((url, i) => i > 0 && url !== null && url !== a.cenasOriginais[i])) return { url: atual, voltou: false, motivo: 'outra_cena_refeita' }
  return { url: original, voltou: true, motivo: 'voltou' }
}
