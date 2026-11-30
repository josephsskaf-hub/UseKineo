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

## Os consertos (`lib/velocidade3011.ts`, interruptor `'internal'`)

1. **Cutucada dupla no cron, nas fases 2 e 3:**
   - Quando a 1ª cutucada volta com `quality_review` (o juiz rodou agora) ou com `safety_review` (corte do filtro de nudez), o cron cutuca a 2ª vez na hora. Ela lê o veredito guardado e entrega.
   - Nunca há uma 3ª cutucada, e acerto de crédito (`reconcile`) não dispara a 2ª.
   - O erro da 1ª sobe como antes; o da 2ª não derruba a rodada.
   - O religamento continua com uma cutucada só.
   - Custo: o mesmo número de GET no Creatomate, só que mais cedo. O teto deles é de 30 a cada 10 s.
   - Ganho esperado: −60 s nos 72% dos filmes montados pelo cron (de 120 s para cerca de 75 a 85 s).
2. **Folha adiantada no generate-video-cinematic:**
   - O mesmo pedido da folha (prompt, sufixo, semente, janela e quadro, campo a campo) sai no começo do pool de fotos-base.
   - No bloco da folha, uma sombra local do gerador usa a promessa em voo, desde que a chave bata byte a byte. Se não bater, gera como sempre.
   - A linha da folha ficou byte a byte igual.
   - Ganho esperado: −10 a −20 s nos 61% dos filmes que têm folha.

Para ligar para todos, troque `'internal'` por `'all'` nas duas constantes, depois de medir nas contas da casa.

- **Como medir:**
  - A cutucada dupla aparece como entrega por volta de N+1 em `compose_stage_timing` → `render_delivered_measured`, nos filmes com `service: true`.
  - A folha adiantada aparece como queda de `cinematic_character_sheet.ms`.

## Propostas que ficam para a CEO

| # | Mudança | Ganho | Risco |
|---|---|---|---|
| 2 | 2ª cutucada logo depois do compose do cron (aos ~35 s, em vez de N+1) | −25 s | médio: segura a rodada do cron |
| 3 | Webhook do Creatomate (`webhook_url`) | montagem = render real | corpo, falha e assinatura não documentados (llms/api.md); só se prova com render pago |
| 5 | Fotos com folha: 8 de uma vez (era 4) | −10 a −15 s | concorrência da fal |
| 6 | Filtro de nudez pede à fal só os quadros usados | −5 s (15 s); −25 s (90 s) | baixo |

Fica de fora: o tempo de cena do motor (Kling 4 leva 5,4 min) e o render do Creatomate.

Guardião: `scripts/test-velocidade-3011.mjs`.
