# FLUXO-0312 · Story, Horror e Instagram Reels

## F3 · O que mudou

**EVIDÊNCIA DE PRODUÇÃO, 03/12, diagnóstico da CEO Claude.** Pelo recorte ChatGPT, Story foi de 33 sessões e 21 contas (14 em país comprador) para 11 sessões e 3 contas (2 em país comprador). Horror foi de 23 sessões e 6 contas (1 compradora) para 2 sessões e 1 conta (0 compradoras). São os intervalos de 09–22/11 e 23/11–03/12, desiguais e com o último dia parcial. “País comprador” segue a classificação do diagnóstico. Não identifica um pagamento. A origem é conhecida para as sessões atribuídas, mas o país de todas as visitas ainda depende de F1.

**FATO CONFIRMADO, comparação local.** Referência de 15/11 em `b2b840c8b`, atual em `b3bb49596`. O guardião executa o produtor do sitemap com as fontes dos dois recortes e confere o canonical das duas rotas. Datas abaixo em UTC.

| Sinal | Story · `/ai-video-generator/for/story-videos` | Horror · `/free-ai-shorts/horror` |
|---|---|---|
| Title e H1 | “AI Story videos Generator \| Kineo” e “AI story videos generator” nas duas referências. | “Free AI Horror Shorts Generator — Kineo” e “Free AI Horror Shorts Generator” nas duas referências. A candidata retira “Free” desses rótulos. |
| Primeira dobra | Em 15/11 já havia resposta, cartões genéricos e só depois “Prepare this story”. A versão atual ganhou a pergunta/decisão de consistência e a distinção do filme de 15 s. A candidata coloca o CTA Story antes dos cartões, com a mesma ideia e campanha. | Em 15/11 já havia a resposta de Horror, seguida dos cartões. A versão atual antepõe a resposta adicional de comprador e mantém formulário/compra depois dos cartões. A candidata acrescenta uma âncora para o formulário antes dos cartões e neutraliza os CTAs e metadados próprios que prometiam grátis fixo. |
| Redação citável | O texto desde 15/11 descreve ideia ou roteiro, cenas, voz, legendas e música. Hoje o custo e a FAQ usam a oferta canônica atual e retiram a descrição antiga do motor de reserva. A candidata preserva introdução, FAQ, tabela e esquema dessa versão. | A frase “Kineo turns a horror idea or creepy legend into a faceless vertical Short…” sobreviveu. A expressão do motor mudou conforme a fonte canônica, e o bloco do comprador acrescentou uma resposta sobre roteiro e revisão. A candidata preserva esses blocos e mantém a ressalva de países atendidos no texto de trial. |
| Lastmod do sitemap | 09/11 12:00 → 03/12 08:23 → candidata 03/12 16:30. | 05/11 12:00 → 02/12 12:00 → candidata 03/12 16:30. |
| Canonical | Autorreferente em `www.usekineo.com`. | Autorreferente em `www.usekineo.com`. |

**DESCONHECIDO.** Sem respostas históricas ou logs de citação, o trecho efetivamente citado pelo ChatGPT e a causa da queda de referências permanecem desconhecidos. O código comprova a continuidade do texto citável e dos destinos. A ordem dos cartões já existia em 15/11, então é uma oportunidade de reduzir atrito para quem chega, sem evidência de ser a causa da queda. As revisões de motor de 02–03/12 também são posteriores ao início do segundo intervalo.

## Seis usos para validar

**HIPÓTESE.** Os 64% são 21/33 sessões no primeiro recorte. Story tem intenção de produção clara: quem chega com uma ideia ou roteiro vê o resultado, os limites, um exemplo e um link com a ideia pronta para revisão. O comparativo recente de 3/11 não sustenta tratar o resultado inicial como taxa estável. O teste é aplicar a mesma estrutura sem alterar preço e acompanhar sessões ChatGPT, contas externas e primeiro filme entregue por país de conta.

| Idioma | Uso proposto | Pergunta a responder | Ponto de partida |
|---|---|---|---|
| EN | História animada narrada | How do I turn a short script into an animated story video? | Reaproveitar `/ai-video-generator/for/animated-story-videos`. Exemplo do robô do farol. |
| EN | História com personagem animal | Can I make a narrated animal story with my own character? | Reaproveitar `/ai-video-generator/for/animal-story-videos`. Exemplo da barraca do gato. |
| DE | Conto curto a partir de roteiro | Wie mache ich aus meinem Drehbuch ein kurzes Erzählvideo? | Cruzar o handoff em DE com a candidata A2 de história alemã antes de escolher URL. |
| FR | História para dormir | Comment transformer un conte du soir en vidéo narrée en français ? | Avaliar uma adaptação do molde Story com exemplo próprio em francês e personagem único. |
| ES | Lenda de terror | ¿Cómo convierto una leyenda de terror en un Short narrado en español? | Reaproveitar `/generador-de-videos-de-teror`, irmã já ligada em Horror. |
| PT-BR | História sem aparecer | Como transformar minha história em um Short narrado em português? | Comparar com a candidata A2 de filme faceless em português e a entrada PT existente. |

**SUGESTÃO.** Priorizar as páginas existentes. Validar o sinal de cada pergunta por origem e país quando F1 estiver disponível. Para qualquer nova rota, aplicar o molde de resposta, exemplo próprio, distinção ideia/roteiro, botão de revisão antes dos cartões e fotos de aprovação. Idioma do roteiro e país elegível são campos distintos. Botões ficam neutros até decisão positiva de país. A oferta real é revalidada no servidor.

## F4 · Instagram Reels

**FATO CONFIRMADO.** `0714e7e66` é ancestral da base atual. A página já tem um formulário Film no modo público. A candidata mostra primeiro a resposta integral uma vez e em seguida a caixa existente. O modo OFF conserva o formulário inferior. A âncora intermediária encontra o mesmo ID em ambas as posições. O editor recebe a campanha `starter_reels_pay` pela rota `/api/citations/film-entry`, cujo guardião já cobre sessão simulada e transporte de modo.

**IMPLEMENTADO, medição.** Variante `reels_pay_film_after_answer_0312` em `organic_film_box_0212_exposed` e `organic_topic_submitted`. A exposição usa o observador existente e carrega apenas variante e rota no evento fechado. A rota de eventos local ignora persistência por desenho. A caixa permanece sujeita à chave e ao estado da página.

**Apuração da CEO.** Começar no primeiro evento público do SHA publicado. Usar sete dias completos e um intervalo anterior de igual duração na mesma rota. Separar todas as sessões ChatGPT de entrada das sessões que tiveram exposição visível. Cruzar pelo `session_id` com a primeira `landing_session_started`, filtrar referrer ou UTM explícitos de ChatGPT, excluir robôs e contas conhecidas da casa. Submissões são um passo do funil. Para os resultados, deduplicar novas contas externas por primeira entrada e contar primeiro filme entregue em até 72 h após a conta, com a janela final madura. Classificar país desconhecido à parte e começar o acompanhamento pelo primeiro cadastro atribuível. As 79 sessões e 0 contas do diagnóstico são contexto histórico. A cobertura do novo evento ainda depende de confirmação em produção. A especificação de vínculo e deduplicação detalhada fica em `B1-CAIXAS-ORGANICAS-0212.md` e no A1 canônico interno.

**EM OBRA independente.** Pontas da frente anterior continuam em `codex/pronto-frente3-0312` (`c0821ab09`, VOLTA de país em Urdu às 11:48) e `codex/pronto-a2-0312` (`94268d089`, fotos pendentes). Esta candidata trata F3/F4.

## CITACOES-ACHADO-0312 · Pedido das 15:47

**EVIDÊNCIA DE PRODUÇÃO.** O Pedido AM registrou 0 citações Kineo em seis consultas anônimas de compra em 03/12. Páginas encontradas nessa amostra mostravam respostas diretas e limites do teste em tabelas datadas. Em Git, a introdução cautelar entrou em 21/11 e a pré-geração de Story ficou interrompida por 17h38 entre 23 e 24/11. O efeito de cada mudança sobre citações continua desconhecido.

**IMPLEMENTADO.** Story e Horror abrem com a resposta afirmativa e o CTA do tema. Os dois blocos de ressalva de `BuyerBatch2Lead` permanecem integrais após a seção inicial. A tabela separa o teste regional com marca d’água, o Standard pago de 15 s vertical e os filmes pagos de outras durações. O pacote é editorial. Preço mensal e créditos Starter vêm de `checkoutPricing.ts`, o custo do filme vem de `creditCostForDuration` e a restrição regional segue `FREE_FILM_POLICY`.

**FATO CONFIRMADO NO CÓDIGO.** O Standard pago de 15 s em 9:16 sem foto de estrela tenta Gemini Omni Flash 1.2 antes de Kling 4.0. A própria política ainda prevê MiniMax H3 Turbo como última reserva e o FAQ canônico o distingue também em 15 s horizontal e 60 s. A abertura deixa de vendê-lo como motor único. A candidata preserva essas ressalvas reais e o selo dos exemplos históricos. Fora do recorte de 15 s vertical, o editor mostra o modelo e o formato selecionados.

**ESCOPO.** Mesmo molde nas URLs existentes DE, FR e ES, com as portas de ideia e roteiro intactas. A cópia distingue o alvo de 35 s do teste regional separado de 15 s. Removido nessas três rotas o pop-up de saída com selos legados de grátis e Seedance. O sitemap mantém os canonicals e avança as cinco URLs editoriais e Reels para 15:47 BRT, horário da revisão. IndexNow em produção depende do cron após a publicação. Nenhuma alteração em HI, UR ou na oferta de geração.

## CITACOES-VOLTA-0312 · Pedido das 17:36

**IMPLEMENTADO.** O envio de ideia em FR usa “Créer mon Short”. O guardião renderiza os botões de envio em DE, FR, ES e Horror e falha ao reintroduzir o rótulo francês antigo. A asserção do handoff em ES exige os 35 s do roteiro, a prova de 15 s separada e a elegibilidade regional, sem o fallback Fast legado.

**TESTADO LOCALMENTE.** A abertura Editorial e a descrição nova de Story ficam no ramo público. Em OFF/internal são restaurados exatamente os textos históricos da descrição, da entrada e do FAQ de motor. Os dois guardiões do selo conservam os mesmos retratos e mutantes. A atualização editorial do sitemap é independente do selo e inclui Reels nos três estados, com exatamente seis datas alteradas contra `3e53b0ff7`.
