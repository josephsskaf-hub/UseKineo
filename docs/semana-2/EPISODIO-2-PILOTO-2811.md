# Episódio 2 · diagnóstico e piloto Creator · 28/11/2026

## EVIDÊNCIA DE PRODUÇÃO · as três tentativas

Consulta de 28/11, pessoas externas distintas que acionaram `next_episode_generate_clicked` entre 01/11 00:00 e 27/11 11:47 (Brasília). Numeração por ordem de tentativa. Os eventos seguintes são da mesma conta, não um identificador ponta a ponta de render. A consulta reproduzível acompanha este arquivo em EPISODIO-2-CONSULTAS-2811.sql.

| Clique em Create (BRT) | Pedido | Primeira saída observada | Resultado até o corte de 27/11 |
|---|---:|---|---|
| 04/11 22:36 | 15 s | Saldo de 1 crédito. A oferta apareceu em 2 s. | Nenhum vídeo novo ou evento de pagamento. |
| 21/11 21:33 | 90 s | Saldo zero. Abriu o checkout 8 s depois do clique. | Nenhum vídeo novo ou evento de pagamento. O filme concluído antes do clique não é o episódio 2. |
| 25/11 13:31 | 15 s | O servidor encaminhou à prévia no mesmo segundo e registrou custo de 9 créditos para o filme. | Nenhum vídeo novo ou evento de pagamento. Sem prova de que a pessoa chegou a assistir à prévia. |

A releitura dos vídeos em 28/11 tampouco encontrou filme concluído com registro criado após esses cliques. Apenas a primeira conta tinha os 14 dias completos para observar um novo filme entre D+7 e D+14 no corte de 28/11 às 00:00. Essa conta não entregou filme na segunda semana. Isso mede produção de vídeo, não visitas.

## FATO CONFIRMADO · correção local

Na base 998a36938 a tela do Studio escreve o identificador do filme anterior na passagem ao Create. O redirecionamento para a prévia omite essa origem e a retomada da prévia reconstrói o endereço do Studio sem ela. O replay sintético falhou na base com UUID esperado e valor nulo recebido. Ver app/(dashboard)/studio/StudioClient.tsx:1031, app/(dashboard)/studio/create/page.tsx:224 e lib/scenePreview.ts:340 (linhas da base). Isso demonstra perda de vínculo no caminho atual. A causa pessoal do abandono histórico é DESCONHECIDA.

TESTADO LOCALMENTE · Na branch codex/episodio2-retomada-2811, a entrada e a saída da prévia carregam o filme anterior. Na retomada da assinatura, os componentes executados offline preservaram roteiro e vínculo para a mesma prévia e a mesma conta. Uma prévia diferente não herdou o episódio e uma segunda conta não recebeu o aviso da primeira. A geração continua exigindo ação da pessoa. O ensaio não executou pagamento, render, avaliação visual de continuidade, nem o percurso de compra do filme avulso. O caminho requer revisão e publicação para chegar a clientes.

## EVIDÊNCIA DE PRODUÇÃO · disponibilidade para o piloto

Em 28/11, seis perfis externos tinham o plano Creator (códigos basic ou creator) e sinal de pagamento has_paid. Desses seis, quatro tinham filmes concluídos em dois ou mais dias distintos de 29/10 00:00 a 28/11 00:00 BRT. Entre esses quatro, um acionou um dos três eventos explícitos de continuação consultados. A situação no perfil não é comprovante de mensalidade atual ou de publicação de uma série fora da Kineo. Joseph confirmou em 28/11 que ninguém aceitou o piloto. Participantes com aceite: **0 de 5**.

## SUGESTÃO · primeiro ensaio com material do próprio criador

Começar por quem já tem o episódio 1 pronto, confirmou que publica a série e aceitou usar o Creator atual. A pessoa escolhe um filme próprio e identifica um personagem, uma referência visual e um fato da história que precisam continuar verdadeiros. Define em uma frase o acontecimento novo do episódio 2. Ao abrir a continuação, conferir que o filme de origem, o roteiro aceito e o custo exibido chegaram ao editor. Se faltar saldo, registrar a saída e o valor exibido. Só a pessoa decide se vai gerar.

O episódio 2 conta como entregue com um novo vídeo concluído ligado ao primeiro. Registrar separadamente se o autor o considera publicável, se publicou e qual correção foi exigida. A mesma régua vale para cada uma das cinco vagas. Material pessoal, endereço e contato ficam fora do placar agregado. Nenhum convite foi disparado.

| Medida do piloto | Estado em 28/11 | Como verificar |
|---|---|---|
| Criadores com aceite | 0/5 | Aceite + identificador interno do primeiro projeto. |
| Episódios 2 entregues / aprovados pelo criador | Sem participantes | Recibo do novo vídeo + resposta separada do criador. |
| Retorno para produzir na semana seguinte | Ainda sem janela | Conta externa única com nova ação de produção entre D+7 e D+14. Registrar entrega em separado. |
| Segunda mensalidade paga | Ainda sem vencimento do piloto | Segunda cobrança mensal liquidada da mesma assinatura, deduplicada e líquida de estorno. Anuais em separado. |
| Margem de contribuição da coorte | Desconhecida | Receita líquida reconhecida no período menos custos variáveis atribuíveis (todos os renders, refações, armazenamento, processamento, taxas e atendimento variável). Contabilizar cada custo uma vez. Se faltar recibo de custo, marcar desconhecido. |

**SUGESTÃO para Joseph e a CEO** · Fazer primeiro uma sessão acompanhada com o criador que topar. Conferir o episódio original, a continuação e a avaliação de quem publica antes de ampliar para as cinco vagas. A observação mais importante é se ele volta para o episódio seguinte por iniciativa própria. Segunda mensalidade e margem positiva exigem uma janela de cobrança completa.
