A primeira dobra apresenta Film e Cartoon e permite escrever a ideia para o filme.
Ao tocar em **Get Starter**, o visitante vê os planos mensais com Starter selecionado e seu preço antes de abrir o checkout.
O atalho vem depois do campo e dos exemplos, alinhado à caixa. A criação continua sendo a primeira ação.

## Decisão de produto

**IMPLEMENTADO.** A chave `CAMINHO_DA_COMPRA_0312` nasce em `off`. A home usa a lista existente do primeiro filme grátis e o país confirmado no cabeçalho do servidor. O link leva a `/pricing?from=home_plans`. A entrada direta em `/pricing` recomenda Creator. Visitantes de país desconhecido ou fora da lista e usuários identificados seguem pelo fluxo existente. Links especiais com oferta ou destino próprio conservam a seleção original.

**IMPLEMENTADO.** A comparação reutiliza a tabela de preços canônica na moeda e no período selecionados. A escolha chega no HTML inicial. Get abre o checkout existente, onde a pessoa confere e confirma o pagamento. Após voltar sem pagar, a tela mantém o plano e o período. A regra do primeiro filme continua tendo precedência quando a conta tem um trial elegível.

## Leitura da medição

`home_plans_button_shown` conta exposição com pelo menos metade do botão na tela e a aba visível. `home_plans_button_clicked` registra o toque. Ambos levam país confirmado e variante `home_plans`. Em `checkout_started`, o campo `taps_to_checkout` conta escolhas de plano após chegar a preços, incluindo o Get que abriu a sessão. O valor 1 corresponde a aceitar a seleção inicial. A navegação da home e os toques na Stripe ficam fora dessa contagem. A contagem é informada pelo navegador. A origem `pricing` mede a escolha inicial. `cancelled` mede apenas o toque de retomada. Reabrir a mesma sessão da Stripe não constitui um novo início. Uma sessão sem contagem observada continua sem esse campo.

**EVIDÊNCIA DE PRODUÇÃO, 03/12.** A CEO registrou 38 inícios de checkout nos sete dias anteriores à solicitação. O número conta inícios; o total de pessoas distintas e o efeito desta mudança ainda são desconhecidos. Fonte: FILA-DO-GPT, 20:00 BRT. Para comparar as janelas, separar países, origem e sessões com exposição real. Para compras, contar pessoas externas com pagamento confirmado.
