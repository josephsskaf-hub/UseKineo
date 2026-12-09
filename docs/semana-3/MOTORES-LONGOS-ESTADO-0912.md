# Motores longos: estado real em 09/12 (Div. 2)

Sessão MOTORES-LONGOS-0912, 09/12 02:30 a 03:05 BRT (relógio do PC). Worktree `C:\kineo-wt\longos-sem-h3-0912`, branch `codex/longos-sem-h3-0912` (de origin/main 2beb99ffe). Só commit local; nada publicado e nada gravado no banco.

## 1. Dinheiro (US$ 80 aprovados em 08/12 09:01)

| Período | Gasto | Fonte |
|---|---|---|
| 08/12 até 09/12 02:30 (Omni 15 s da casa, ordem MOTORES-9-5) | ~US$ 12,6 a 14,2 | eventos `cinematic_dispatch_result` da casa |
| Esta rodada: 4 renders (15, 35, 45, 60 s) | **US$ 14,07** (1,57 + 3,21 + 4,03 + 5,26) | `omni_multibloco_pagante_35s_0612.custo_previsto_usd` e film15 |
| **Saldo dos US$ 80** | **~US$ 52** | |

Parei em US$ 14,07, abaixo do teto de US$ 25. O conserto está só na branch, sem publicar. Um render novo hoje roda o código da main, então não testa o conserto. Gastar os US$ 11 restantes só repetiria o que já foi medido.

Não consegui ler o saldo da fal: o /admin não mostra o número. Nas últimas 6 h não houve recusa por saldo.

## 2. Por que o H3 ainda pega filme longo de cliente

- **15 a 30 s**: fechado. Zero filme H3 de cliente desde 07/12 21:40 (`decidirBloqueioH3Assinante0712`).
- **35 s**: entra no Gemini (multibloco `public`) só com 9:16, Standard, sem estrela e com voz de narrador. Fora disso (16:9, vozes de personagem ou 0 blocos aceitos, pelo `fallbackH3EmZeroAceitos`), cai em `submitAllScenes` = H3.
- **45, 60 e 90 s**: o multibloco Gemini é `internal` (só a casa). Cliente cai direto no H3.
- Nenhum cliente pediu filme longo desde 08/12, então o defeito está latente.
- O trabalho dos longos travou por três motivos:
  - a automação do Gemini só lê (PRECISO DO DONO 08/12 11:12);
  - os US$ 80 foram para o Omni 15 s;
  - os pedidos do envelope nunca foram validados: formato errado (HOOK/SCENE + [Pexels]), roteiros 50% longos demais, e #13 a #15 dependem de uma rota DUELO que não existe.

## 3. Motor × duração, 14 dias (film_review_notes × videos, cinematic_ai)

| Motor | 15 s | 30/35 s | 45 s | 60 s |
|---|---|---|---|---|
| Omni (Gemini) | n=61 · **7,6** · 14 com 9+ (todos da casa) | sem nota | sem nota | sem nota |
| Kling 4 | n=19 · 6,5 · 0 com 9+ | não roda | não roda | não roda |
| H3 | n=23 · 5,1 | n=7 · **3,9** | n=2 · 3,5 | n=4 · 6,6 |

Duração entregue (render_delivered_measured, 14 dias):

| Pedido | Filmes | Média entregue | Abaixo de 95% do alvo |
|---|---|---|---|
| 35 s | 7 | 38,3 s | 2 |
| 60 s | 9 | 57,7 s | 3 |
| 90 s | 1 | 32,4 s | 1 |

## 4. O que rodou nesta rodada: Gemini Omni, conta da casa, código da main

Cada filme teve ensaio PASS antes. As notas saem da folha de quadros (1 por segundo), na escala 0 a 10, onde 10 = o cliente posta orgulhoso.

| Duração | Filme | Entregue | Nota | Pior defeito | Consertado | Falta para 9 |
|---|---|---|---|---|---|---|
| 15 s | ab71322f | 15,0 s | **7,5** | último segundo: fumaça cobre o rosto do relojoeiro e volta à loja; a chave achada sai de cena | nada (via film15, fora do multibloco) | fecho que segura o objeto da última frase; 5 filmes seguidos |
| 35 s | 341ad8bd | 30,5 s (87%) | **6,5** | curto (o roteiro de 84 palavras foi meu; a voz lê ~2,75 palavras/s); "corria na plataforma" virou mulher parada na rua; o cronômetro vira caixa na mão dela (15 a 20 s) | nada em código; o ensaio não prevê a velocidade real da voz | ensaio reprovar 35 s com menos de ~92 palavras; objeto da cena seguinte herdado |
| 45 s | 1837a759 | 43,1 s | **8** | imagem ~2 s à frente da legenda (querosene enquanto a voz diz "wet sleet") | nada | ritmo plano↔frase |
| 60 s | b1a4c4a0 | 59,4 s | **7** | imagem ~5 s à frente da voz entre 39 e 45 s (baú já aberto enquanto ela "gira a chave"); o cadeado nunca aparece | **sim, na branch**: continuidade pela última ação + desfecho só na última Parte | publicar o conserto e medir de novo; corrigir a deriva plano↔frase |

Pontos fortes nos 4: rosto e figurino estáveis entre as Partes, nenhum filme recicla a abertura no fim (a trava de 06/12 funciona) e a voz não é cortada.

A caixa branca com a data no topo ("At midnight in 1951") é o gancho escrito no 1º quadro (`lib/hookFirstFrame.ts`, `GANCHO_1Q_PUBLIC = false`). Ela só aparece em conta interna, então cliente não vê. Mesmo assim, uma data é um gancho fraco: fica como observação, sem mexer.

Kling 4 em filme longo: não há como forçar. `engine:'hollywood'` vai para Kling 3/O3, e o Kling 4 só existe em 15 s, pelo `kling4Trial`. Para medir, é preciso uma chave da casa "forçar Kling 4", que depende de código + publicação.

## 5. Código (commit local 0a36b0002, sem push)

- `lib/cinematic/omniLongoContinuidade0912.ts` (novo): chave `OMNI_LONGO_CONTINUIDADE_0912 = 'internal'`. Duas mudanças:
  - a linha "CONTINUING IMMEDIATELY AFTER" das Partes 2 em diante passa a levar a última **ação** do plano anterior. Antes levava "Film visual medium… Period setting… Depict this exact action…";
  - só a última Parte ganha a cláusula de desfecho.
- `lib/cinematic/omniMultiBloco0612.ts`: 3 linhas ligam o módulo. O texto do cliente fica byte a byte igual ao de hoje, e o guardião prova isso.
- Guardião `scripts/test-omni-longo-continuidade-0912.mjs`: 25 ok, 8 mutantes pegos. `tsc` limpo. novos-vermelhos (`omni|multibloco|motores|longo|pagante|cinematic`, 40 guardiões): 0 vermelhos novos (18 já vermelhos na main).
- Um vermelho que já existia, sem relação com esta mudança: `scripts/test-abrir-35s-gemini-pagante-0612.mjs` falha `rota_cai_submitAllScenes_em_fallback` também na origin/main limpa.

## 6. Chaves

Nenhuma chave virou `public`. A régua é 5 filmes seguidos com média 9 ou mais e nenhum abaixo de 8. Nesta rodada a média foi 7,25 (4 filmes) e o Omni 15 s tem 14 de 61 com 9+, todos da casa. Os 9 guias `*_0812` e a nova `OMNI_LONGO_CONTINUIDADE_0912` ficam `internal`.

## 7. Decisão do dono

- **A (recomendada)**: CEO publica o commit 0a36b0002, só casa, e a Div. 2 gasta ~US$ 11 do saldo em 2 renders de 45 s e 1 de 60 s com o conserto. Junto vai uma chave da casa "forçar Kling 4" em 35 e 45 s (código pronto em 1 obra).
- **B**: fechar já 45, 60 e 90 s para cliente no H3 (nota 3,5 a 6,6): o pedido longo de cliente vai para o multibloco Gemini `public`, que hoje dá 7 a 8 na casa, em vez do H3.
- **C**: não gastar mais e esperar o 1º cliente longo real.

A melhor jogada é A + B juntas: o B troca um filme nota ~4 por um nota ~7,5 para o próximo cliente que pedir longo, e não custa nada a mais por filme.

## 8. Decisão B executada (CEO 09/12 "aprovado A + B"), commit local b52c561a1

O assinante longo sai do H3 e vai ao Gemini multibloco pela nova porta `pagante_longo_0912` (`lib/cinematic/omniPaganteLongo0912.ts`, chave `OMNI_PAGANTE_LONGO_0912 = 'public'`).

Quem entra: plano pago ativo lido no servidor, Standard, sem Estrela, narrador, 17 a 60 s, em 9:16 ou 16:9. A ordem de prioridade fica casa → pagante_35s → pagante_longo.

Se o Gemini falhar:
- 0 blocos aceitos: o filme segue a reserva de hoje;
- falha parcial: estorno de 100% dos créditos. Nunca filme quebrado ou misturado.

O conserto de continuidade (`OMNI_LONGO_CONTINUIDADE_0912`) passou a `public` e agora vale também para o cliente. Preço e créditos não mudaram.

### Tabela de margem

Crédito valendo US$ 0,225, o do Starter (US$ 9 por 40 créditos, o plano mais barato). Custo = tarifa real da fal medida nos renders de 09/12.

| Duração | Blocos | Créditos cobrados | Receita no Starter | Custo real fal + resto | Margem |
|---|---|---|---|---|---|
| 35 s | 12+12+11 | 21 | US$ 4,73 | US$ 3,21 | **+32%** |
| 45 s | 15+15+15 | 27 | US$ 6,08 | US$ 4,03 | **+34%** |
| 60 s | 15×4 | 35 | US$ 7,88 | US$ 5,26 | **+33%** |
| 90 s | não monta (máx. 60 s) | 53 | | | fica no caminho de hoje |

Nenhuma duração deu margem negativa pela régua da CEO.

**Não dá / dá melhor:** no Creator (US$ 0,127 por crédito) e no Pro (US$ 0,122 por crédito), as mesmas durações saem **negativas, de −15% a −20%**:
- 35 s: US$ 2,66 a 2,56 contra US$ 3,21;
- 60 s: US$ 4,43 a 4,27 contra US$ 5,26.

O 35 s pagante, já `public` desde 06/12, também está nessa conta. Créditos não mudam sem o dono, porque crédito é preço.

### Ficam no caminho de hoje (H3 ou reserva atual)

- 90 s: o multibloco monta no máximo 60 s; esticar para 6 blocos é obra própria.
- "Characters talk": o multibloco lê um narrador só e trocaria as vozes do filme pedido.
- Não-Standard (Kling, Veo, Sora, Hollywood escolhidos pelo cliente) e Estrela: o despacho recusa.
- Conta grátis e trial: sem mudança.
- 0 blocos aceitos no Gemini: reserva de hoje (evento `omni_multibloco_pagante_35s_0612` com `via: pagante_longo_0912`, `caiu_no_h3: true`).

### Provas

- Guardião `scripts/test-omni-pagante-longo-0912.mjs`: 25 ok, 10 mutantes pegos. Ele cobre:
  - assinante longo com o Gemini disponível nunca vai ao H3;
  - reserva só em 0 aceitos, estorno em falha parcial;
  - casa e grátis sem mudança;
  - 90 s e personagens fora;
  - a fiação da rota.
- `test-omni-longo-continuidade-0912` passa a 26 ok.
- tsc limpo. novos-vermelhos ('omni|multibloco|motores|longo|pagante|cinematic|sem-h3|assinante', 49 guardiões): 0 vermelhos novos (19 já vermelhos na main).
- Nenhum render rodou. Os 3 renders (~US$ 11) ficam para depois da publicação: 45 s 9:16, 60 s 9:16 e 45 s 16:9 numa conta de teste pagante, para provar a via `pagante_longo_0912` (a casa passa pela `casa_internal`).

## 9. Renders com o conserto no ar (main 6d50b5196, 09/12 03:23 BRT)

Os 3 ensaios (35/45/60 s) passaram, com roteiros de 97, 121 e 171 palavras. Os três renders somavam US$ 12,46, acima do teto de US$ 11, então rodei só 35 s e 60 s (US$ 8,47). O 45 s fica para a próxima rodada.

Nenhum render foi feito pelo caminho do cliente. Entrar numa conta de teste de assinante pede senha, e isso eu não digito. A casa passa pela `casa_internal`, então a via `pagante_longo_0912` ainda não foi provada em produção.

Gasto desta sessão: US$ 22,54 (14,07 + 8,47). Saldo dos US$ 80: cerca de US$ 43.

As duas notas estão em `film_review_notes`, com `fonte = 'div2_claude'`, junto com as 4 notas da rodada anterior.

| Duração | Filme | Entregue | Nota | Pior defeito |
|---|---|---|---|---|
| 35 s | 4cd04d31 | 34,5 s (98,6%) | **7** | O motor escreveu "1936" no céu entre 22 e 25 s; o prompt da Parte 3 não tem o ano, então a causa não está clara. O final não mostra a decolagem pedida na última frase. |
| 60 s | b15e9404 | 59,4 s (99%) | **7,5** | O mergulhador nunca está de escafandro no fundo: aparece de casaco numa praia seca e sem capacete debaixo d'água. O final não mostra a máquina. |

O que melhorou em relação à rodada da main antiga:
- duração ≥ 95% nas duas;
- imagem e voz em sincronia: nenhuma deriva de 2 a 5 s como a de 45 s e 60 s antes;
- elenco estável;
- nenhuma abertura reciclada.

Conserto na hora: commit `82478da9e`. O ensaio de 60 s mostrou que a linha de continuidade da Parte 2 trazia o fragmento solto do planejador ("wreck, photorealistic, ultra-detailed.") e um ponto duplo. O fragmento agora sai do resumo e a pontuação final é tirada antes do sufixo. Guardião com 31 ok e 3 mutantes novos pegos, tsc limpo, novos-vermelhos 0.

O que falta para chegar a 9:
- **Figurino de ofício preso ao plano**: escafandro debaixo d'água, macacão de piloto. É preciso descobrir por que o elenco veste o personagem com a roupa da 1ª cena em todas as Partes.
- **Final executando a ação da última frase**: a cláusula de desfecho está no prompt, mas o motor parou os personagens. O próximo passo é um plano final só com a ação, sem o elenco parado.

## 10. Causa do final que falta e do figurino errado: a AÇÃO era cortada (CEO 09/12 07h–07h45, no ar 91d466358)

Os prompts reais que foram à fal (`events.cinematic_submission_claim.response.scene_fal_inputs`, 09/12 06:23 UTC) mostraram onde estava o problema:
- **60 s:** as 3 cenas da Parte 1 foram só com a ficha do elenco ("Identity: Marcus Hale, diver…, wearing light shirt and dark pants; origin: …"), sem a ação. Por isso não aparecem o escafandro nem a descida;
- **35 s:** a Parte 2 (o conserto do cano) e o último plano (a decolagem) também foram sem a ação.

**Causa:** o planejador põe a ficha antes da ação, e `vincularReferenciasNoPlano0612` corta o plano em 512 caracteres pela última frase inteira. A frase que cai é a ação.

**Conserto:** chave `OMNI_LONGO_ACAO_PRIMEIRO_0912 = 'public'` (para reverter, `'off'`).
- A ação vem antes da ficha.
- Com referência de imagem, a roupa comum ("wearing …") sai da ficha, e o equipamento que a história veste (escafandro, macacão) pode entrar e continua na roupa.
- A cláusula WARDROBE separa o equipamento herdado das Partes anteriores do equipamento vestido na Parte.
- A época aparece uma vez por plano.
- O último plano leva a última frase narrada, em plano médio-aberto, e nunca passa de 512.

**Provas:**
- guardião `test-omni-longo-acao-primeiro-0912`: 59 ok e 7 mutantes pegos;
- com a chave em `off`, a saída é igual à de c47c31aff byte a byte;
- revisor independente em 3 passadas, até PODE IR (3.000 filmes aleatórios pela montagem real, nenhum plano acima de 512);
- bateria com 0 vermelho novo.

**Renders com o conserto no ar** (casa, US$ 12,50; gasto da sessão de 09/12: US$ 35,04 dos 80):

| Duração | Filme | Entregue | Nota antes | Nota agora | O que mudou | Falta para 9 |
|---|---|---|---|---|---|---|
| 60 s | 8f729758 | 59,4 s | 7,5 | **9** | escafandro do convés ao fundo, descida, naufrágio, cesto, engrenagens; o fecho tira o capacete diante da máquina | — |
| 35 s | 6d15f4a4 | 34,5 s | 7 | **8,5** | o conserto do cano e a decolagem aparecem; nenhum ano escrito no céu | a touca de piloto some na Parte 2; a lanterna não aparece |
| 45 s | 82cb704f | 41 s | — | **8** | salto, paraquedas, aceiro; o fecho ergue o machado para o avião | o capacete muda de modelo entre as Partes; ficou curto |

**Próximo defeito, com causa:** o ensaio estima 2,3 palavras/s, mas a voz lê cerca de 2,8 (60 s: 171 palavras em 59,4 s; 35 s: 97 em 34,5; 45 s: 114 em 41).
- Para 45 s, o ensaio pede 103 palavras e reprova 129, que dariam cerca de 46 s.
- Um roteiro escrito para a conta do ensaio sai com cerca de 82% da duração, abaixo da régua de 95%.
- Pede conserto no `expected_words` do ensaio e do escalador, que vale para todos os motores. É obra própria, com guardião e bateria.
