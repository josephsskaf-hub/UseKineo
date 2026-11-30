# Direção do filme · causa por etapa e conserto · Div. 2 · 30/11/2026

Missão: `docs/semana-3/MISSAO-DIV2-DIRECAO-DO-FILME-3011.md`. Fonte: os claims (`cinematic_submission_claim`) dos 10 filmes da auditoria 1 do Gemini, cruzados por `videos.render_id`. Só leitura no banco, sem gasto.

| # | claim | motor que recebeu | elenco que a rota montou |
|---|---|---|---|
| 01 | 8080f7e8 | Kling 4 (3 planos) | nenhum |
| 02 | f08cbcdf | Kling 4 (4 planos) | "the sentinelese warrior", humano, determinístico |
| 03 | 50a39117 | H3 Max Turbo (3 cenas) | "Kevin" humano (autor) + "the pineapple boss" humano (determinístico) |
| 04 | d02f83e9 | Kling 4 | nenhum |
| 05 | 07a146d4 | Gemini Omni (3 blocos) | "the wealthy man", humano, autor |
| 06 | cc5ad26a | Gemini Omni | "the woman", humano, determinístico |
| 07 | 4c1666be | Kling 4 | nenhum |
| 08 | da4bd182 | Gemini Omni | "the young man", humano, determinístico |
| 09 | 007f5539 | Kling 4 | nenhum |
| 10 | a9257c1f | Seedance 1.5 (3 cenas) | "the top hunter", humano, autor |

## Item 1 · Ficha inventada: três causas
1. **A ficha vai a todo plano.**
   - `protagonistaEmTodaCena` (`lib/filmes/filme15Elenco.ts`) põe a ordem "The only person in this shot is the same main character (…)" em toda cena que não cita o elenco.
   - No Kling 4, a metade de cena fundida (`promptDaSecao`) herda "Identity: …" da cena-mãe.
   - O pedido do Gemini Omni sai do mesmo pedido do Kling 4 (`geminiDoKling4`), byte a byte.
   - Exemplos: o plano aéreo da ilha (02), os Bugattis e o relógio (05) e o museu de fósseis (10) foram ao motor com a ficha do homem.
2. **Roteiro sem protagonista ganha ficha.** No 02, "Home to the Sentinelese tribe" virou "the sentinelese warrior": sem nome próprio, sem pronome de pessoa no roteiro, com jaqueta azul nos 4 planos.
3. **Ser não humano tipado como humano.**
   - "Kevin la banane" (03): o leitor do elenco falhou (`casting: falhou`), e o aposto francês não é lido.
   - "the top hunter" (10) é o Alossauro, em "Its agility … made it the top hunter".
   - Os dois levaram ficha de gente, e a jaqueta e a calça da ficha foram parar no dinossauro.

**Conserto (`KINEO-FICHA-SO-ONDE-CITA-3011`, `lib/cinematic/fichaSoOndeCita3011.ts`).** É um passe final, depois de toda injeção de ficha. Roda em dois pontos da rota:
- nas cenas, antes do dry-run e da imagem-chave, para que o still também saia sem a ficha;
- nos planos do Kling 4, que são também o pedido do Gemini Omni.

As regras:
- a ficha de um personagem só fica no plano cujo texto do AUTOR o cita;
- o texto do autor é a fala do plano e o marcador `[Pexels: …]`;
- conta como citação o nome próprio, o núcleo do papel, o pronome de pessoa, a pessoa sem nome ("An 18-year-old", "Someone") ou a 1ª pessoa do narrador;
- roteiro sem protagonista: a ficha sai de todo plano;
- não humano pelo roteiro (aposto em 5 línguas, comida no papel, "it" com a espécie na frase): sai a ficha de gente, e a comida personificada ganha a ficha da coisa com rosto;
- cego por língua (ninguém citado e ficha do autor): nada muda;
- nada de "no protagonist": o plano fica com a ação que já tinha.

Interruptor `FICHA_SO_ONDE_CITA_3011 = 'internal'` (só a conta exata do ensaio). `'all'` só com revisor independente, prova e o sim da CEO.

**Prova offline.** O guardião é `scripts/test-ficha-so-onde-cita-3011.mjs`: 9 checagens e 14 mutantes mortos. Casos com o texto que foi ao motor:

| Filme | Antes | Depois |
|---|---|---|
| 02 | 4 de 4 planos com "Identity: the sentinelese warrior … dark blue jacket" | 0 de 4; ação, feições e proteção ficam |
| 05 | ficha do homem nos 3 blocos | só no bloco 1 (que cita "A wealthy man"); o detector do Kling 4 deixa de pôr "Keep the face and outfit of @Image1" nos Bugattis e no relógio |
| 03 | homem de jaqueta de couro nos 3 planos; o chefe de terno | Kevin "anthropomorphic banana" nos 3; o chefe abacaxi no 3 |
| 10 | homem de jaqueta verde e calça cáqui nos 3 planos | nenhuma ficha de gente; o Alossauro fica |
| 08, 06, cego | — | nada muda (pronome, 1ª pessoa, língua) |

**Limites.**
- A referência fixa do personagem (@Image1) que já foi desenhada continua indo ao motor no pedido. O passe tira a frase só dos planos sem ele, porque o detector do Kling 4 lê a ficha.
- Ficha de duas pessoas no mesmo trecho: se uma é citada, o trecho fica inteiro (v1).
- O 09 (troca de protagonista em roteiro com "você") não tem elenco: é a N4a, outro conserto.

## Item 2 · Elemento central ausente: causas vistas nos claims
- **05, saldo:** a proteção de texto ("no readable text…", "Every screen glows with soft abstract light and colour") proíbe o número que a fala anuncia. O conflito está na regra, não no motor.
- **06, sósia:** o plano "live camera feed" foi escrito como monitor de corredor, e "It was me, identical" não virou sujeito. Pede a referência do protagonista dentro da tela.
- **01 (arquivo da CIA) e 10 (mordida):** a seção virou plano fundido ou fóssil parado.

Proposta: o sujeito do plano é o elemento que a fala daquele trecho anuncia, pelo descritor por seção que já existe (A1/A2). Para tela com número dito, entra uma exceção na proteção de texto, mostrando só o número da fala. Ainda não construído.

## Item 3 · Pedido do Gemini Omni: o que o claim do 05 mostra
- Já é um bloco por plano ("0-4 s (shot 1, hard cut): …"), e a duração já vai no parâmetro (`duration: 15`). O texto repete "15-second vertical 9:16 film".
- A ficha leva o figurino ("wearing dark suit and tie") em todo bloco, e por isso ele acorda de terno.
- O último bloco tem 7 s (8 a 15 s) e uma ação parada (relógio na almofada).
- Antes de mudar: conferir a documentação do Google (guia de prompt do Gemini/Veo) sobre a duração no texto e a ordem câmera, sujeito, ação, contexto e estilo.
