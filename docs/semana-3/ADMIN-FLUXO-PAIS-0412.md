# Fluxo de país comprador por dia

**IMPLEMENTADO · coorte A para avaliação da CEO.** Em /admin, abrir “Fluxo de país comprador por dia” consulta os 21 dias de São Paulo até o corte indicado. O cartão reutiliza a tabela do relatório e o cache privado de cinco minutos. Apenas o administrador autenticado recebe agregados. Falha de consulta permite tentar outra vez.

**FATO CONFIRMADO.** As visitas são sessões de `landing_session_started` com carimbo humano. A primeira chegada observada conta uma vez. Sessões associadas a identificadores internos ficam de fora. Para sessões completamente anônimas não há como identificar o titular. País de pouso usa exclusivamente o país do evento a partir de 03/12 16h11 BRT. O denominador de cobertura inclui as visitas do dia inteiro. A taxa geral divide contas externas por sessões do dia, sem pressupor que um cadastro veio de uma determinada sessão.

**FATO CONFIRMADO.** Os cadastros são perfis externos distintos, com país de entrada em `profiles.signup_country`. São Paulo define o dia da inscrição. Cada linha acompanha até o corte apenas os cadastros daquele dia em países de `PAISES_FILME_GRATIS`. Conta filmes concluídos com arquivo e modalidade de filme reconhecida, contas com download vinculado a um desses filmes, contas com checkout Stripe identificado e contas com primeira assinatura paga confirmada. Registros repetidos da mesma conta não multiplicam pessoas. O download e o checkout são observados independentemente. Dias recentes dispõem de menos tempo para assinar.

**EVIDÊNCIA DE PRODUÇÃO fornecida pela CEO · 04/12 00h44–00h45.** As médias históricas de cadastro incluíam o fundador. Esse total e a coorte externa da tela têm definições diferentes. A conciliação deve usar as mesmas datas civis, exclusões e horário de corte. O ensaio desta entrega usa dados fictícios.

**Critério da missão 5× · BG, 04/12 01h13.** Base fixa nas sessões humanas de países da lista em 04/12 completo. Alvo igual a cinco vezes essa base. Comparação pela média dos sete últimos dias civis completos com cobertura desde 04/12. Antes do fechamento, a base e o alvo ficam pendentes. A primeira média pode ser exibida em 11/12. A base continua consultável quando sair da janela de 21 dias.

**Limite da assinatura.** Somente recibos Stripe com modo de produção explicitamente confirmado qualificam. A fatura histórica de conversão de trial sem esse sinal fica desconhecida; sem outro recibo confirmado da mesma conta, ela fica fora da contagem. O painel pode subcontar essas conversões.
