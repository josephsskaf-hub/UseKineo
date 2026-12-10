# Medição dos 18 links internos · etapa Chegar

**FATO CONFIRMADO.** O envio `027875df3` (10/12 às 17h29 BRT) publicou as âncoras. Elas não tinham os atributos de telemetria do menu. `landing_session_started` registra o começo da sessão e não permite contar cliques internos. Para o período anterior à instrumentação, o total de cliques permanece desconhecido.

**IMPLEMENTADO LOCALMENTE.** A candidata emite `buyer_related_link_clicked` com a origem no campo padrão `path` e a rota de destino em `metadata.destination`. A âncora HTML e a navegação nativa continuam iguais. O teste cobre clique principal, botão do meio, botão direito sem evento, render sem evento e lista pública OFF.

**JANELAS.** Para comparar pousos externos das 18 páginas antes e depois da criação das ligações, usar 09/12 17h29–10/12 17h29 e 10/12 17h29–11/12 17h29 BRT. Falta fechar o segundo intervalo. [Consulta da comparação de pousos](./pousos-links-18-1012.sql). Para medir cliques, registrar um novo T0 quando o evento estiver no ar e confirmado. Comparar pares origem–destino em uma janela fechada de 24h após esse novo T0.

A [consulta parametrizada](./medida-links-18-1012.sql) é para a primeira janela após instrumentação. Preencher os pares a partir do [mapa editorial](./LINKS-PARA-AS-18-1012.md) e o filtro de internos a partir de `lib/internalAccounts.ts`. Separar cliques, sessões e pousos de ChatGPT explícito. Não reatribuir pousos de uma sessão nem tratar origem inferida como ChatGPT. Nesta entrega não houve consulta de produção.
