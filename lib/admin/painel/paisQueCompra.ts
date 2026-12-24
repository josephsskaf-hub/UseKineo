// KINEO-ADMIN-NOVO-2312 — "país que compra" na tela /admin.
// É a lista do filme grátis sem os países em teste e sem os de compra ainda não provada. Só conta gente no painel:
// não abre nem fecha nada para o cliente. O guardião test-admin-painel-2312 confere que ela cabe em PAISES_FILME_GRATIS.
import { PAISES_ROBO_SEM_ORIGEM } from '@/lib/requestIdentity'

export const PAISES_QUE_COMPRAM: ReadonlySet<string> = new Set([
  'US', 'CA', 'GB', 'IE', 'AU', 'NZ',
  'AT', 'BE', 'DK', 'FI', 'FR', 'DE', 'IT', 'LU', 'NL', 'PT', 'ES', 'SE',
  'NO', 'IS', 'LI', 'CH',
  'JP', 'KR', 'SG', 'HK', 'TW',
  'AE', 'SA', 'QA', 'KW', 'BH', 'OM', 'IL',
])

const sigla = (pais: string | null | undefined) => (pais ?? '').trim().toUpperCase()

export function paisQueCompra(pais: string | null | undefined): boolean {
  return PAISES_QUE_COMPRAM.has(sigla(pais))
}

/** China, Singapura e Hong Kong mandam muita visita automática. A conta criada de lá vale; a visita não entra. */
export function visitaSuspeita(pais: string | null | undefined): boolean {
  return PAISES_ROBO_SEM_ORIGEM.has(sigla(pais))
}
