# Primeira garantia do Film e moeda do Starter

**FATO CONFIRMADO · 04/12.** Antes, a primeira garantia sugeria que o clique em Generate poderia cobrar até no primeiro filme elegível. Depois, quem tem o benefício vê “No payment needed for your first 15-second film”. Ela ocupa a mesma linha porque explica a ação do botão imediatamente acima. A segunda e a terceira garantias permanecem iguais.

**FATO CONFIRMADO.** A régua pública exige país conhecido e presente na lista, que inclui o Brasil. O editor calcula a oferta para a duração e o motor atuais. A garantia usa o benefício calculado e espera a verificação da conta, a disponibilidade do botão e a ausência de acréscimo. Fora dessas condições, a linha continua “No charge until you press Generate”. Fontes em `lib/freeFilmPolicy.ts:32`, `lib/freeFilmPolicy.ts:81`, `components/studio/StudioSimples.tsx:312` e `components/create/CaixaNovaDoFilme.tsx:195`.

### Por que a Stripe mostrou US$ 8,25

**EVIDÊNCIA DE PRODUÇÃO · auditoria AX, 03/12.** Na visita com IP brasileiro e navegador en-US, a página mostrou Starter mensal a US$ 9 e informou cobrança em reais de R$ 44,90/mês. No checkout hospedado, o seletor BRL/USD exibiu 1 BRL = 0,1837 USD. R$ 44,90 × 0,1837 = US$ 8,24813, que a tela arredondou para US$ 8,25 por mês. A própria tela identificou o período como mensal. [Auditoria, etapa 4](AUDITORIA-CAMINHO-DA-COMPRA-0312.md).

**FATO CONFIRMADO · base fabe8e7f1.** O preço de lista USD do Starter mensal está em `lib/checkoutPricing.ts:182` e o anual em `lib/checkoutPricing.ts:291`. No caminho de visitante, o plano vem de `tier=starter` e o ciclo anual exige `billing=annual`. A rota passa o ciclo, o país e as condições de moeda para a função de liquidação. Com IP BR, sem moeda forçada, a tabela seleciona 4490 centavos em BRL para o mensal. Esses parâmetros alimentam a moeda, o valor e o intervalo da sessão. Fontes em `app/api/stripe/checkout/route.ts:1246`, `app/api/stripe/checkout/route.ts:3323`, `lib/settlementCurrency.ts:86`, `lib/settlementCurrency.ts:144` e `lib/stripe/guestCheckout.ts:199`.

**QUESTÃO PENDENTE / DESCONHECIDO.** O identificador completo da sessão e sua requisição não constam no recibo público. O cálculo explica exatamente o valor observado. A auditoria não permite identificar a sessão, os parâmetros opcionais efetivamente recebidos nem um pagamento concluído. O valor observado não exige hipótese de desconto ou divisão da anuidade.
