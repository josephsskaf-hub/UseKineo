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

**v2: a trava e a folha não devolvem a ficha tirada.** A trava da folha (`garantirFichasNoPrompt`, depois do passe) punha a ficha de volta nas cenas que `cenasDoElenco` atribui. Agora:
- as cenas sem ficha entram no registro `fichaCortada1311.indices`, o mesmo da FICHA-POR-PLANO-2011, e a trava não as toca;
- os trechos de quem não ganha folha (sem protagonista; bicho tipado como gente) entram em `fichaCortada1311.trechos`, e `elencoSemFichaCortada` tira esse personagem da folha;
- a comida personificada vira a ficha do elenco (`elencoDepoisDoPasse`), e a folha do Kevin sai banana.

**Limites.**
- A referência fixa do personagem (@Image1) que já foi desenhada continua indo ao motor no pedido. O passe tira a frase só dos planos sem ele, porque o detector do Kling 4 lê a ficha.
- Ficha de duas pessoas no mesmo trecho: se uma é citada, o trecho fica inteiro (v1).
- O 09 (troca de protagonista em roteiro com "você") não tem elenco: é a N4a, outro conserto.

## Item 3 · Pedido do Gemini Omni: conferido na documentação (30/11)
Páginas lidas:
- fal: https://fal.ai/models/google/gemini-omni-flash/v1.2/reference-to-video/api
- Google, guia do Omni: https://aistudio.google.com/docs/omni
- Google, guia de prompt de vídeo da Vertex: https://docs.cloud.google.com/vertex-ai/generative-ai/docs/video/video-gen-prompt-guide

| O que o Gemini disse | O que a documentação diz | Hoje no nosso pedido | Decisão |
|---|---|---|---|
| duração no parâmetro, não no texto | o valor do parâmetro manda sobre a duração escrita no texto | `duration: 15` já vai no parâmetro; o texto repete "15-second" | sem mudança (o parâmetro já vence) |
| um bloco por plano com faixa de tempo | o guia do Omni mostra faixa de tempo ("[0-5s] …") | já é "0-4 s (shot 1, hard cut): …" | sem mudança |
| ordem câmera, sujeito, ação, contexto, estilo | lista de elementos, sem ordem obrigatória ("You don't need to use all elements") | o plano abre pelo meio e pela ficha | não confirmado; não muda |
| a ficha só com o rosto, o figurino em cada bloco | a referência serve para manter "likeness, attire, and objects" entre os planos | a ficha leva a roupa | **contrário à documentação: não muda.** O terno na cama vem da ficha de gala no plano da cama, e o item 1 já tira a ficha dos planos sem o homem |
| dizer em positivo o que ocupa o quadro | "Not recommended: … words such as 'no' or 'don't'" | "no readable text…", "Mouth closed, no speaking" em todo plano | confirmado; mudar a proteção de texto exige prova própria (é o que segura a letra inventada) |
| último bloco com ação | não consta | o último bloco tem 7 s (8 a 15 s) | proposta abaixo |

O Google também aceita até 3 imagens por personagem, para até 2 personagens. Hoje mandamos 1. Essa é a mesma alavanca do "rosto dos líderes" (memória de 14/11).

## Item 2 · Elemento central ausente: proposta para a CEO (A/B/C)
Causa nos claims: o sujeito do plano é a ação que o NOSSO planejador escreveu, não o elemento que a fala anuncia naquele trecho. A proteção de texto apaga o número que a fala promete (saldo).
- **A (recomendada).** No descritor por seção que já existe (A1/A2 do plano da fala), o elemento anunciado vira o sujeito obrigatório do plano. Para tela com número dito na fala, a proteção libera só esse número. Prova grátis: o juiz do plano nos 10 pedidos, por dry-run. Custo: o dry-run de sempre.
- **B.** Uma regra fixa: o substantivo concreto da fala do trecho entra como "Main subject of this shot: …". Grátis e sem chamada nova, mas erra em fala abstrata.
- **C.** Imagem de referência própria para o elemento (sósia, tela). Mais fiel, mas custa uma imagem por filme (~US$ 0,03) e mexe no limite de referências.


## Volta 3 · os 8 achados do revisor independente (30/11, BLOQUEIA)
| # | Achado | Conserto |
|---|---|---|
| 1 | vermelho novo no test-gemini-na-esteira-2511 (e no test-fala-dos-personagens-2511): o recorte da rota não tem o interruptor | a linha de hoje do pedido do Gemini volta byte a byte; a frase natural troca o texto depois, com guarda `typeof`; a linha do plano em geminiNaEsteira2511 volta byte a byte e a troca é depois |
| 2 | "the apple farmer", "the lion tamer" viravam coisa | a espécie só vale como NÚCLEO do papel; o modificador vale só quando o roteiro diz o núcleo seguido dela ("Le boss ananas") |
| 3 | "Kevin, a banana seller" virava banana | a espécie é o núcleo do aposto: seguida de agente (-er, -or, -eur, -eiro…) é gente |
| 4 | "the hunter saw a bear. It was huge" e "made it the case" viravam bicho | o "it" só vale com o papel como PREDICADO ("made it the top hunter", "it was the …") e sem pronome de gente em inglês no roteiro |
| 5 | bicho protagonista (Hulk) perdia a ficha no plano do "He" | o pronome vale para quem já foi citado pelo nome até ali, bicho incluso |
| 6 | roteiro em "you" virava "sem protagonista" | a 2ª pessoa (you, você, tú, tu, vous, du, sen…) cita o protagonista |
| 7 | dois personagens: "Ela prepara o café" tirava a Joana | o pronome vale para os já citados com o gênero que cabe (sem gênero conhecido, para todos) |
| 8 | render real da casa (vídeos do dia, série dos pets) entrava no passe | o passe só roda com `dry_run: true` ou `direcao_3011: true` no corpo, além da conta exata; a frase natural do Gemini só com `direcao_3011: true` |

O evento `ficha_so_onde_cita_3011` (só a casa) guarda o relato e os prompts das cenas depois do passe. O SQL `direcao-filme-antes-depois-3011.sql` lê o antes (claim do dia) e o depois (evento do dry-run). Guardião: 26 mutantes.

## Volta 4 · revisor, 2ª volta (BLOQUEIA por 1 achado alto)
- **Sobrenome de bicho** ("Megan Fox", "Daniel Wolf") virava não humano. Com nome próprio, a palavra com maiúscula só vale como espécie se for gênero de dinossauro.
- **Frase clivada** ("It was the detective who heard it") não é o papel como predicado. O "who/that/which" depois do papel desliga a regra.
- **"Kevin, the banana guy"** é gente. Entram na lista de agente guy, gal, dude, lady, person, fan, kid, boy, girl, vendor, seller, chef, cook e owner.
- Falsos negativos aceitos, porque deixam a ficha como hoje:
  - documentário com "you" no gancho;
  - "du" em francês;
  - Alossauro com algum "he" no roteiro.
- Os 5 "vermelhos novos" da bateria da volta 3 eram tempo estourado com a máquina carregada. Rodados sozinhos, os 5 passam:
  - cartoon-so-plano-0411, em 413 s;
  - ficha-sem-nome-2511;
  - k4-duracao-pela-voz-1311;
  - llms-filme-gratis-kling4-2910;
  - regua-do-fecho-1911.

## Pacote 2 (branch `codex/direcao-filme-2-3011`, sobre o pacote 1)
Todos os interruptores estão em `'internal'`: só a conta exata e só com `dry_run: true` ou `direcao_3011: true` no corpo. Desligado, tudo fica byte a byte.

| Conserto | Causa no claim | O que muda | Guardião |
|---|---|---|---|
| **Língua pela escrita** (`lib/linguaPelaEscrita3011.ts`) | 01: roteiro em turco, claim com `language: 'en'`. O detector só conhece en/pt/es/fr/de/it, e os marcadores [Pexels] em inglês puxam o texto (também o português) | a fala é lida sem marcadores; escrita não latina pela fórmula da prévia; letras próprias decidem tr, pl, ro, cs, sk, vi e da | `test-lingua-pela-escrita-3011` (6 mutantes) |
| **Ação até o fim** (`lib/acaoAteOFim3011.ts`) | 05 a 09: o último plano leva a sobra do clipe (07 3+3+3+6; 09 2+3+3+7) com uma ação curta | o último plano de 5 s ou mais ganha "The action keeps moving through the final seconds…" antes da proteção do fim (Kling 4 e Omni) | `test-acao-ate-o-fim-3011` (4 mutantes) |
| **Fala sem aspas** (`falaDosPersonagens2511.ts`) | guia do Google [G5]: aspas viram legenda queimada | "X says: texto" | checagem no `test-fala-dos-personagens-2511`, mutante conferido à mão |
| **Frase clivada com vírgula e posse** | achado médio-baixo da revisão, volta 4 | "It was the detective, who…" e "the detective's case" não fazem do papel um bicho | `test-ficha-so-onde-cita-3011` (28 mutantes) |

**Fica para o pacote 3, com proposta:**
- **"No subtitles, no background music" do Kling 4:** não entrou. O áudio do clipe já entra mudo na montagem (volume 0%), e a proteção de texto de hoje cobre a legenda.
- **Frase da referência do Kling 4:** de "Keep the face and outfit" para rosto e cabelo, com a roupa no plano. O guia do Kling pede papel e alcance; a doc do Omni diz que a referência guarda "attire". Pede ensaio pago A/B.
- **H3:** `prompt_expansion_mode` 'disabled' contra 'balanced', e o molde oficial `[Shot N] At 00:SS.mmm`. Pede ensaio, e a diferença está na imagem, não no texto.
- **Elemento central:** opções A/B/C na seção do item 2.
- **Número por extenso:** com a língua certa ('tr'), a voz recebe o pedido na língua do texto. Se o ano ainda sair em inglês, o próximo passo é escrever os números por extenso antes da voz. Prova: uma frase de TTS, menos de US$ 0,01, com o sim da CEO.
