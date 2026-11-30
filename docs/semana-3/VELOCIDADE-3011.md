# Velocidade do filme · 30/11

Pedido do dono (30/11): "videos estao demorando muito tambem, o que podemos fazer pra serem mais rapidos?". A missão veio da CEO. Este pacote é só código: sem render pago e sem mudar motor nem qualidade.

## O que medi (banco, 7 dias, e o carimbo do arquivo do Creatomate)

### 1. Montagem de 2,0 min = espera nossa, não render

- 41 de 57 filmes são montados pelo cron `finish-stranded-renders`, em modo serviço, porque a aba não está viva. Esses saem com mediana de 120,0 s e p90 de 121 s depois do compose. Os 16 que a própria aba monta saem com mediana de 65 s.
- O Creatomate entrega o filme de 15 s em 25 a 30 s. Foram 7 medidos pelo `X-Bz-Upload-Timestamp` do arquivo: +25, +26, +28, +29, +29, +30 e +30 s.
- **A causa:** `lib/free15GateServer.ts` devolve `pending` de propósito na consulta em que o juiz do filme grátis roda (`if (checked) return { status: 'pending' }`). A ideia é que a cópia ganhe um pedido próprio.
  - A aba consulta de novo 2,5 s depois.
  - O cron só consulta no minuto seguinte. No minuto N+1 o juiz roda (11 a 23 s) e o portão passa entre 70 e 80 s. A entrega fica para N+2, aos 120 s.
  - Prova: em todos os filmes do cron, o portão passa entre 70 e 119 s e a entrega sai a 120 s. Na aba, a entrega sai cerca de 5 s depois do portão.
- **Filme do dono (92 s, render 2f341ff3):**
  - O Creatomate levou 385 s de render real, por causa dos 92 s de filme e dos 17 elementos.
  - O dono saiu para /affiliate às 19:51 e voltou às 19:54:03.
  - O filtro de nudez acrescentou mais 45 s: a 1ª extração de 49 quadros estourou os 20 s.

### 2. Os 2 min antes da 1ª cena = a folha de personagem em série

- Preparo, do dispatch até a 1ª cena aceita, mediana por motor: sem folha, 38 a 55 s; com folha, 71 a 103 s. A etapa da folha (`folha_ms`) tem mediana de 36 a 64 s.
- No filme do dono, dentro de um único POST de 121 s:

  | Etapa | Tempo |
  |---|---|
  | Elenco e origem | 7 s |
  | Plano e sujeito | 16 s |
  | Fotos-base FLUX das 10 cenas + crítico (pool de 3) | 22 s |
  | Só então: a folha, as 8 fotos refeitas com ela (nano-banana edit, pool de 4) e o crítico | 76 s |

- As 7 chamadas com `planned=0` são a aba batendo de novo enquanto o claim está em voo. São inofensivas.

### 3. 60 s → 92 s (só diagnóstico; o roteiro é da Div. 2)

- O `script_written` mostra o piso de 169 palavras (`roteiro_no_tamanho_0111`).
- A 1ª versão tinha 148 palavras e foi reprovada. A refeita veio com 229, e não há teto.
- A 2,5 palavras por segundo, 229 palavras dão 92 s, e a regra de não cortar o fim manteve tudo.
- Proposta à Div. 2: um teto de cerca de 1,15× o alvo na refação.

## O pacote: cinco consertos (decisão da CEO, 30/11), cada um com o seu interruptor em `lib/velocidade3011.ts`

Todos nasceram em `'internal'` (só a lista exata da casa). **Virada 30/11 (CEO; o revisor deu PODE IR e as correções estão em 191d91f2a):** 1, 2 e 6 estão em `'all'`. 4 e 5 seguem em `'internal'` até 2 filmes reais da casa sem queda de nota. A CEO faz um dry-run e vira para `'all'` os que não mudam qualidade (1, 2 e 6). O 4 e o 5 viram depois de 2 filmes reais da casa sem queda de nota.

| # | Interruptor | O que faz | Ganho esperado | Muda qualidade? |
|---|---|---|---|---|
| 1 | `CUTUCADA_DUPLA_3011` | Cron, fases 2 e 3: se a 1ª cutucada volta com `quality_review` ou `safety_review`, a 2ª sai na hora | −60 s nos 72% montados pelo cron | não |
| 2 | `CUTUCADA_CEDO_3011` | Cron, fim da rodada e já sem a trava: cutuca o filme que acabou de montar 35 s depois do compose | entrega aos ~65–70 s do compose, contra 120 s hoje | não |
| 4 | `FOLHA_ADIANTADA_3011` | A folha de personagem sai junto com as fotos-base (mesmo pedido, lido por chave byte a byte) | −10 a −20 s nos 61% com folha | não (mesmo pedido), mas vira depois de 2 filmes |
| 5 | `FOTOS_COM_FOLHA_3011` | Fotos com folha: 8 vagas (eram 4); envio que falha (429/limite) devolve as vagas 4–7 | −10 a −15 s | risco: cena que cai no limite fica com o FLUX |
| 6 | `NUDEZ_AO_LADO_3011` | O portão de nudez roda ao lado do juiz do grátis, com a mesma chave; a consulta seguinte lê os dois prontos | −10 a −45 s no filme grátis | não |

### Detalhes e travas

- **(1)** Nunca há uma 3ª cutucada, e acerto de crédito (`reconcile`) não dispara a 2ª. O erro da 1ª sobe como antes; o da 2ª não derruba a rodada. O religamento continua com uma cutucada só. O número de GET no Creatomate é o mesmo, só que mais cedo (o teto deles é de 30 a cada 10 s).
- **(2)** Trava da CEO: a rodada nunca passa de metade do `maxDuration` do cron (300 s → 150 s).
  - Cada cutucada só sai se o tempo da rodada mais o pior caso dela (60 s, o `maxDuration` da rota de status) couber em 150 s. Senão fica para a rodada seguinte, como hoje.
  - O guardião lê os dois `maxDuration` nos arquivos e sorteia 500 rodadas no pior caso. A pior fechou em ≤ 150 s.
  - A trava da rodada é solta antes da cauda, então a rodada seguinte não é pulada. A cauda só cutuca status, e isso é idempotente: o portão usa compare-and-set e `videos_render_id_unique` impede linha dupla.
- **(4)** A linha da folha ficou byte a byte igual. Uma sombra local do gerador no bloco da folha usa a promessa em voo, desde que a chave (o objeto inteiro do pedido) bata; senão gera como sempre.
- **(5)** O guardião usa um dublê de 429 com a forma real (`envioFalhou`, de `personagemAjusteServer`). Depois do limite, só as vagas 0–3 pegam cena nova, e todas as cenas ainda são feitas.
- **(6)** A proposta original, "pedir à fal só os quadros usados", não ganha nada: os filmes do Creatomate saem a 24 fps (ffprobe: 391 quadros em 16,3 s; 2201 em 91,7 s), e o pedido de hoje já volta só com o necessário. O que custava era a ordem: o filtro rodava depois do juiz, em série. Agora roda ao lado dele. Se o juiz refaz a cena, a url muda e o filtro confere de novo.

### Como medir

- **(1) e (2):** `compose_stage_timing` → `render_delivered_measured` nos filmes com `service: true`. No log, aparece `[stranded] KINEO-VELOCIDADE-3011 cauda: …` com o tempo da rodada.
- **(4):** queda de `cinematic_character_sheet.ms`.
- **(5):** no log, `recuo para 4 vagas` quando bate no limite.
- **(6):** em filme grátis, `content_safety_video_checked` nasce no mesmo segundo do `free15_delivery_gate`.

## Fica de fora

- **(3) Webhook do Creatomate:** NÃO agora (CEO 30/11). Está como próxima jogada em `docs/semana-3/LEIA-ME.md`.
- **60 s → 92 s:** vai à Div. 2.
- O tempo de cena do motor (Kling 4 leva 5,4 min) e o render do Creatomate.

Guardião: `scripts/test-velocidade-3011.mjs`.
