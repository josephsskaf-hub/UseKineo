// KINEO-COMPRA-APPLE-2312 — a chave da compra pela Apple. Sozinha num arquivo, sem nada de servidor: a regra da renovação (lib/credits/renewalBalance.ts) também a lê, e ela vai ao navegador.

/**
 * KINEO-COMPRA-APPLE-2712 — a chave mora aqui, não numa variável do servidor. true = as duas portas respondem, a rotina do dia corre e a renovação do site avisa o banco da cota que entrou. Para
 * fechar, false e publicar: quem já comprou fica com o plano, e o que chegar enquanto estiver fechada é reenviado pelo app e pela Apple.
 */
export const COMPRA_PELA_APPLE_LIGADA: boolean = true

export function applePurchaseEnabled(): boolean {
  return COMPRA_PELA_APPLE_LIGADA
}
