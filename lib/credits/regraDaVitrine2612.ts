// KINEO-CREDITO-VITRINE-2612 — a regra do crédito do que é público: a de quem chega agora (visitante, conta nova, quem vai comprar).
//
// No servidor, e na publicação que monta as páginas prontas, ela sai da hora em que este módulo carrega. No navegador o relógio da pessoa não decide nada:
// vale a marca que o servidor escreveu no <html> (app/layout.tsx), e os dois lados mostram o mesmo número. Na regra de hoje não há marca nenhuma.
import { lerRegraDoCredito, regraDeQuemChega, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701'

// No servidor a moldura e as telas carregam este módulo cada uma na sua hora. A primeira decide e a outra segue: uma página nunca sai com dois números.
const processo = globalThis as typeof globalThis & { kineoRegraDaVitrine?: RegraDoCredito }

export const REGRA_DA_VITRINE: RegraDoCredito = typeof document === 'undefined'
  ? (processo.kineoRegraDaVitrine ??= regraDeQuemChega(Date.now()))
  : lerRegraDoCredito(document.documentElement?.dataset?.creditRule)

/** O que a moldura do site põe no <html>. Vazio na regra de hoje: a página sai igual, byte a byte. */
export const MARCA_DA_VITRINE: { 'data-credit-rule'?: 'segundo' } = REGRA_DA_VITRINE === 'segundo' ? { 'data-credit-rule': 'segundo' } : {}
