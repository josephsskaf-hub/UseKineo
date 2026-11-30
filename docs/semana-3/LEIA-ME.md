# Semana 3 (30/11 a 07/12): leia-me

## Pacotes desta pasta

- `FILTRO-NUDEZ-3011.md`: filtro de nudez no pedido, no pedido ao motor e nos quadros do vídeo antes da entrega. Está no ar.
- `VELOCIDADE-3011.md`: por que o filme demora e os cinco consertos de tempo (1, 2, 4, 5 e 6), cada um com o seu interruptor.
- `DIRECAO-DO-FILME-*.md`: a direção do filme, da Div. 2.

## Próximas jogadas

### Webhook do Creatomate (`webhook_url`). Decisão da CEO, 30/11: NÃO agora.

- **O quê:** o Creatomate chamaria uma rota nossa quando a montagem termina. Hoje alguém (a aba ou o cron) precisa perguntar.
- **Por que não agora:** com a cutucada dupla (1) e a cutucada cedo (2), a montagem do filme do cron cai de 120 s para cerca de 35 a 70 s.
- **Quando volta:** só se, medida depois de (1) e (2), a montagem ainda doer.
- **O que falta saber antes de construir:**
  - a documentação (`creatomate.com/llms/api.md` e `llms/quick-start.md`, lidas em 30/11) diz só "pass webhook_url to be called on completion";
  - não diz o método, o corpo, se chama na falha, se tem assinatura ou se repete a chamada.
  - Provar exige um render pago (abaixo de US$ 1, com o sim da CEO), apontado para uma caixa de pedidos.
- **Como seria seguro:** a rota nova só cutucaria `/api/compose/status` em modo serviço. Essa rota relê o status no próprio Creatomate, com a nossa chave, então um webhook falso não entrega nada.
