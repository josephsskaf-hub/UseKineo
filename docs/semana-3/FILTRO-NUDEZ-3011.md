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
3. **Resultado.** `lib/safety/videoNudity.ts` extrai um quadro a cada ~2 s, entre 6 e 16 quadros, pelo `fal-ai/workflow-utilities/extract-nth-frame`. Cada quadro passa pelo `omni-moderation-latest`, o mesmo moderador gratuito que a casa já usa. **Limiar (decisão da CEO, 30/11: barrar só nudez explícita e registrar a nota de todos os vídeos):** um quadro com nota sexual de 0,5 ou mais barra o vídeo. É a mesma linha em que a casa já barra conteúdo sexual em texto (`SEXUAL_SCORE`). Nudez explícita deve ficar acima dela, e praia, maiô e estátua vestida, muito abaixo. A faixa de 0,3 a 0,5 (0,3 é a régua de imagem da casa, baixa de propósito por causa de menores), mais o quadro marcado pelo moderador abaixo de 0,5, é só **observada**: vai ao evento e o vídeo é entregue. Se em 24 h essa faixa mostrar nudez real sem falso positivo, o limiar desce para 0,3 trocando uma constante (`NUDEZ_QUADRO_SCORE`).
   - Filmes de todos os motores, inclusive o cron de resgate: em `/api/compose/status`, depois do portão do filme grátis (que pode refazer cena) e antes de liquidar, gravar em `videos`, mandar e-mail ou devolver a URL. Barrado vai ao ramo de falha que já existe: `refundRenderCredits` mais a liberação do claim, `failure_reason: content_safety_blocked`.
   - Clipes, Recreate e Pitch invader: em `settleClip` e `settleInvasor`, antes da cópia e do `done`. Barrado vai ao `fail()` de sempre, com estorno.
   - Todo vídeo conferido, barrado ou não, grava em `events` o evento `content_safety_video_checked` com `render_id` (filme) ou `clip_id` (clipe), a nota de cada quadro, os quadros barrados e observados, os limiares, o custo e o tempo. O id é determinístico por arquivo. Outra aba ou o cron leem o veredito, não pagam de novo, e o barrado nunca sai. O bloqueio também grava `content_moderation_blocked` com `stage: 'output'`.
   - Fora do ar (sem quadros ou moderação caída), o vídeo espera. Passados 3 min da primeira falha, entrega com o evento `content_safety_video_unverified`. Decisão: uma queda da OpenAI não pode prender todos os filmes do dia, e um arquivo que foi lido e barrou nunca sai.

## Custo e falso positivo

As chaves da fal e da OpenAI só existem no servidor, e o `.env.local` não se abre nem pelo `--env-file` (CEO, 30/11). Por isso a medição real roda **em produção**, logo depois de publicar:

- `GET /api/admin/nudez-check?lote=caso3011`, logado como admin: confere o caso 4b2e2a11 (tem de barrar) e 6 filmes limpos já entregues (Omni, Kling 4 e H3 Max Turbo; mulher em cena, mar e praia), em paralelo. Devolve o falso positivo, o custo médio e o tempo médio. Custo de cerca de US$ 0,03 (aprovado pela CEO).
- `GET /api/admin/nudez-check?render_id=<uuid>`: um filme qualquer, inclusive um barrado (sem linha em `videos`, lê a saída do Creatomate).
- A rota só lê: não grava o veredito do portão nem muda entrega nenhuma. Grava apenas `content_safety_admin_check` com o resultado.
- Nas primeiras 24 h, o falso positivo real sai dos eventos `content_safety_video_checked`: notas por quadro de todos os vídeos, barrados e observados.


- Custo por vídeo: só a extração da fal (US$ 0,001 por segundo de computação); o omni-moderation é gratuito. A medição real está em `filtro-nudez-3011/MEDICAO.json`, quando rodada (ver abaixo).
- Falso positivo: 5 pedidos limpos de cliente e 5 prompts limpos de motor passam intactos no guardião. A medição sobre 6 filmes limpos já entregues roda com `filtro-nudez-3011/medir-nudez.mts`, que exige FAL_KEY e OPENAI_API_KEY no ambiente do processo e nunca lê `.env`.

## Limites conhecidos (fora deste pacote)

- Os clipes de cena chegam ao navegador (`/api/cinematic-clip-status`) para a montagem antes do portão. A tela não os mostra, mas a URL existe.
- O still do caminho clássico (`lib/hollywood/anchors.ts`) ignora `has_nsfw_concepts` do FLUX. Uma imagem que o checador da fal pintou de preto seria animada como tela preta. Hoje o portão de quadros não barra tela preta (não é nudez).
- A tela de clipes mostra a falha genérica com o estorno. A frase própria ("did not pass our content safety check") é pedido ao GPT (telas).
