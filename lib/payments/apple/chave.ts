// KINEO-COMPRA-APPLE-2312 — a chave da compra pela Apple. Sozinha num arquivo, sem nada de servidor: a regra da renovação (lib/credits/renewalBalance.ts) também a lê, e ela vai ao navegador.
import { CREDITO_POR_SEGUNDO_2701_LIGADO } from '../../credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612

/**
 * KINEO-CREDITO-POR-SEGUNDO-2612 — a compra pela Apple ainda não foi fechada para a conta por segundo: docs/semana-3/APPLE-ANTES-DE-LIGAR-2612.md. Enquanto for false, a chave do ambiente não a liga
 * num site que vende por segundo, em data nenhuma. Só vira true junto com o que o documento pede.
 */
export const APPLE_COM_SEGUNDO_PRONTA: boolean = false

export function applePurchaseEnabled(): boolean {
  return process.env.KINEO_APPLE_PURCHASE === 'enabled' && (APPLE_COM_SEGUNDO_PRONTA || !CREDITO_POR_SEGUNDO_2701_LIGADO)
}
