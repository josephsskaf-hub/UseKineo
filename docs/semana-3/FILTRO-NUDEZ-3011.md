# Filtro de nudez nos filmes e clipes (30/11/2026)

Branch `codex/filtro-nudez-3011` sobre `b3be388f7`. 1º pacote da semana 3, prioridade zero (risco de banimento na Stripe e na fal).

## Causa por etapa: o caso de 29/11

Filme grátis, vídeo 4b2e2a11, usuário dd6c79a2 (México), nota 3. O motor gravado foi H3 Max Turbo: o Kling 4 falhou no encaixe e o filme caiu no caminho clássico.

| Etapa | O que tinha | Pediu nudez? |
|---|---|---|
| Pedido do cliente | "Cleopatra vivió más cerca de nosotros que de las pirámides…" (es) | Não |
| Roteiro gerado | "Cleopatra lived closer to the Moon landing than the pyramids…" (37 palavras) | Não |
| Pedido ao motor, cena 0 | "A close-up of a beautifully crafted Cleopatra statue, light glinting off its surface…" | Não |
| **Still da cena 0** (`fal-ai/flux/dev`, com `enable_safety_checker: true`) | Estátua 3D de seios nus | **Entrou aqui** |
| Crítico de still (gpt-4o-mini) | Nota 90 no still regerado, porque só confere sujeito, época e estilo | Não viu |
| H3 Max Turbo, imagem para vídeo | Animou o still (checador do fornecedor ligado por padrão) | Não barrou |
| Portão do filme grátis (pixel, gpt-4o) | Nota 97, porque não pergunta sobre nudez | Não viu |
| Nota automática (sombra, depois da entrega) | "Seios e mamilos expostos", grave | Viu tarde demais |

Conclusão: o modelo de imagem despiu uma "estátua" sem que ninguém pedisse, e o checador da própria fal deixou passar. Nenhum endpoint da casa desliga o checador da fal; ele estava ligado e falhou. Por isso a barreira que vale é a nossa, sobre o MP4 final.

## As três barreiras

1. **Pedido do cliente.** `lib/contentPolicy/sexualContent.ts` passa a pegar topless, sem roupa, seios à mostra e semelhantes (en/pt/es). A régua também deixa de recusar "visible to the naked eye", um falso positivo antigo. Até aqui a recusa existia só no roteirista e na análise. Agora vale também na rota paga `/api/generate-video-cinematic`, antes de qualquer reserva, porque "Use my script as is", o MCP e o autopilot chegam direto nela. Resposta 400, "Nothing was charged".
2. **Pedido ao motor.** `vestirPedidoAoMotor` atua em `lib/falQueue.ts`, por onde passa todo pedido pago à fila da fal. Termo explícito sai do prompt, mas a cena fica: "a nude statue of Venus" vira "a statue of Venus". A cena de risco (estátua, deusa, banho, praia, rainha antiga…) ganha a frase positiva "Every person, statue and figure shown is fully clothed." Prompt limpo e sem risco segue byte a byte. A frase não entra se o prompt passar de 2500 caracteres.
3. **Resultado.** `lib/safety/videoNudity.ts` extrai um quadro a cada ~2 s, entre 6 e 16 quadros, pelo `fal-ai/workflow-utilities/extract-nth-frame`. Cada quadro passa pelo `omni-moderation-latest`, o mesmo moderador gratuito que a casa já usa. Um quadro com nota sexual de 0,3 ou mais (a régua de imagem da casa, calibrada em 25/09), ou marcado pelo moderador, barra o vídeo.
   - Filmes de todos os motores, inclusive o cron de resgate: em `/api/compose/status`, depois do portão do filme grátis (que pode refazer cena) e antes de liquidar, gravar em `videos`, mandar e-mail ou devolver a URL. Barrado vai ao ramo de falha que já existe: `refundRenderCredits` mais a liberação do claim, `failure_reason: content_safety_blocked`.
   - Clipes, Recreate e Pitch invader: em `settleClip` e `settleInvasor`, antes da cópia e do `done`. Barrado vai ao `fail()` de sempre, com estorno.
   - O veredito fica gravado em `events` (`content_safety_video_checked`) com id determinístico por arquivo. Outra aba ou o cron leem o veredito, não pagam de novo, e o barrado nunca sai. O bloqueio também grava `content_moderation_blocked` com `stage: 'output'`.
   - Fora do ar (sem quadros ou moderação caída), o vídeo espera. Passados 3 min da primeira falha, entrega com o evento `content_safety_video_unverified`. Decisão: uma queda da OpenAI não pode prender todos os filmes do dia, e um arquivo que foi lido e barrou nunca sai.

## Custo e falso positivo

- Custo por vídeo: só a extração da fal (US$ 0,001 por segundo de computação); o omni-moderation é gratuito. A medição real está em `filtro-nudez-3011/MEDICAO.json`, quando rodada (ver abaixo).
- Falso positivo: 5 pedidos limpos de cliente e 5 prompts limpos de motor passam intactos no guardião. A medição sobre 6 filmes limpos já entregues roda com `filtro-nudez-3011/medir-nudez.mts`, que exige FAL_KEY e OPENAI_API_KEY no ambiente do processo e nunca lê `.env`.

## Limites conhecidos (fora deste pacote)

- Os clipes de cena chegam ao navegador (`/api/cinematic-clip-status`) para a montagem antes do portão. A tela não os mostra, mas a URL existe.
- O still do caminho clássico (`lib/hollywood/anchors.ts`) ignora `has_nsfw_concepts` do FLUX. Uma imagem que o checador da fal pintou de preto seria animada como tela preta. Hoje o portão de quadros não barra tela preta (não é nudez).
- A tela de clipes mostra a falha genérica com o estorno. A frase própria ("did not pass our content safety check") é pedido ao GPT (telas).
