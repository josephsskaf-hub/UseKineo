# SEO lote 0112: 10 comparações e 10 páginas de nicho (16 ligadas, 4 escondidas)

Pedido: diretor Gemini, docs 8B, 12C e 14E da Mesa. O dono repassou em 01/12, e a CEO Claude (Semana 2) mandou fazer como prévia escondida.
Branch `codex/seo-comparacoes-0112`, sobre a origin/main `54beb304d` (rebase; nasceu de `bfb9e612e`). Nada publicado nesta branch (a CEO publica). Nada foi enviado a buscador e nada foi gasto.

## Decisão do dono e a lista do que está ligado

Decisão do dono em 01/12, por volta das 19:15, repassada pela CEO: "A: 6 comparações + 10 nichos".

- O interruptor único virou uma lista em `lib/seo/seoLote0112.ts`: `VS_LOTE_0112_LIGADAS` (InVideo, Revid, AutoShorts, CapCut, Pika e Hailuo) e `NICHOS_LOTE_0112_LIGADOS` (os 10 do 14E).
- As 16 ligadas abrem em produção, são indexáveis e entram no `sitemap.xml` (lastmod 2026-12-01) e no `/llms.txt`, com uma linha cada. As 6 comparações também entram no hub `/vs`.
- As 4 escondidas são Higgsfield, OpusClip, HeyGen e a lista "best". Elas dão 404 em produção, ficam com noindex e ficam fora do sitemap, do `/llms.txt`, do hub e de qualquer link interno. Em desenvolvimento elas ainda abrem.
- Para ligar ou desligar uma página, ponha ou tire o id da lista.
- Guardião: `npx tsx scripts/test-seo-lote-0112.mjs`. São 10 verificações, cada uma com mutante. Ele prova as 16 dentro e as 4 fora, além da fonte de cada fato, que não há preço digitado nem "Claude" no texto, e o CTA para /create/film.

## As 10 comparações (`/vs/...`, molde da /vs/pika-alternative)

Cada página tem a data em que o rival foi lido (01/12/2026). Todo fato do rival traz o link da página oficial e a data na própria célula. A página tem FAQ com schema FAQPage e JSON-LD com dateModified igual ao dia da leitura. Os preços da Kineo saem das constantes (`lib/marketingPrice` e outras).

| Página | Rival | Já existe sobre o mesmo rival (decidir na publicação) |
|---|---|---|
| /vs/kineo-vs-invideo-ai | InVideo AI | /vs/invideo-alternatives-faceless-shorts, /alternatives/invideo, /compare/invideo-alternative |
| /vs/kineo-vs-revid | Revid | /vs/revid-alternative, /alternatives/revid |
| /vs/kineo-vs-higgsfield-ai | Higgsfield AI | **/kineo-vs-higgsfield (mesma intenção)** |
| /vs/kineo-vs-autoshorts | AutoShorts | /vs/autoshorts-alternative, /alternatives/autoshorts |
| /vs/best-ai-faceless-shorts-generators | 4 rivais + Kineo | **/best-ai-shorts-generators (mesma intenção)** |
| /vs/kineo-vs-capcut | CapCut | /vs/capcut-alternatives-no-editing-shorts, /alternatives/capcut |
| /vs/kineo-vs-opusclip | OpusClip | **/vs/kineo-vs-opus-clip (mesma intenção)**, /vs/opus-clip-alternatives-original-shorts |
| /vs/kineo-vs-heygen-faceless-shorts | HeyGen | **/vs/heygen-vs-kineo (mesma intenção)**, /compare/heygen-alternative |
| /vs/kineo-vs-pika | Pika | /vs/pika-alternative (de hoje) |
| /vs/kineo-vs-hailuo-ai | Hailuo AI | nenhuma (a única inédita de verdade) |

Atenção: 9 dos 10 rivais já têm página. Em 5 casos (InVideo, Revid, AutoShorts, CapCut e Pika), a nova é "Kineo vs X" e a antiga é "alternativa a X". São intenções diferentes e podem conviver. Em 4 casos (Higgsfield, best, OpusClip e HeyGen), já existe página com a mesma intenção, e publicar as duas faz uma brigar com a outra no Google. **Recomendo A:** ligar o interruptor só para as 6 sem colisão (as 5 "Kineo vs X" e a do Hailuo). As 4 duplicadas ficam como texto de atualização das páginas antigas, decisão da CEO, porque algumas são citadas pelo ChatGPT. B: publicar as 10. C: publicar só a do Hailuo. O interruptor hoje é um só. Se a CEO escolher A, é uma lista de 4 linhas a mais em `seoLote0112.ts`.

As URLs novas fogem do `/vs/[pair]`: `kineo-vs-heygen` e `kineo-vs-opus-clip` já resolvem lá, e o guardião confere a colisão.

### O que dos docs 8B/12C saiu porque a página oficial não confirmou (lida em 01/12)

- **InVideo:** "Starter US$ 20/assento, US$ 10 no anual, 400 créditos, Plus US$ 60" está errado. A página diz Basic a US$ 9 (US$ 4 no anual) com 190 créditos, Pro a US$ 30 e Ultra a US$ 80. Com isso, a entrada do InVideo custa o mesmo que o Starter da Kineo, e a página não diz que a Kineo é mais barata.
- **Revid:** "MiniMax H3, Veo 3", "8 s a 5 min", "1.000+ vozes" e "clonagem de voz no Elite" não estão na página oficial. Ficaram Seedance 2.5, vozes em 70+ línguas, a publicação nas redes e os planos.
- **Higgsfield:** "marca d'água e sem uso comercial no grátis" e "Sora 2 / Veo 3.1" não estão na página oficial. O 8B usava o geo.higgsfield.ai; valeu a tabela oficial higgsfield.ai/pricing.md ("Last updated 2026-12-01").
- **CapCut:** o 12C citava um blog de terceiro (solaraai.com). A página oficial mostrou preço em reais, então a comparação não traz preço em dólar e diz isso. Os créditos também divergem: são 1.750, não 1.200.
- **OpusClip:** "US$ 14,50 no anual, 3.600 créditos por ano", "60 créditos grátis", "Agent Opus a partir de US$ 29" e "legendas em 20+ línguas" não estão na página oficial.
- **Hailuo:** o 12C dizia "US$ 14,99" com base num blog de terceiro (wavespeed.ai). A página de assinatura não mostrou preço ao leitor. O blog do próprio Hailuo (de 27/07) diz Standard a US$ 9,99, Pro a US$ 34,99 e Master a US$ 79,99, e a página traz esse aviso com a data. As condições do plano grátis não estão escritas, e a página diz isso.
- **Pika:** "Kineo e Pika funcionam no ChatGPT e no Claude" saiu pela regra (sem "works with Claude").
- **Kineo:** "39 idiomas", "até 90 s", motores e preço não estão digitados. Saem de `NARRATION_LANGUAGES`, `CLASSIC_SHORT_ENGINE_DURATIONS`, `lib/engineLaunch` e `lib/marketingPrice`. No servidor local, a lista de motores mostra "Kling 3" no lugar de Kling 4.0, porque segue o interruptor `KLING4_PAID_LIVE` do ambiente. A /vs/pika-alternative no ar usa a mesma lista.

## As 10 páginas de nicho do 14E (lote 1, inglês)

As URLs são as do 14E, e nenhuma existia: /ai-history-shorts-generator, /ai-horror-story-video-generator, /ai-bible-story-video-generator, /ai-true-crime-shorts-generator, /ai-stoicism-video-generator, /ai-psychology-facts-video-generator, /ai-space-documentary-generator, /ai-finance-shorts-generator, /ai-bedtime-story-video-generator e /ai-mythology-shorts-generator.

- A página usa a moldura clara da casa (o mesmo topo e o mesmo tema claro e escuro das /free-ai-shorts). O filme real da casa entra pelo `NicheHouseFilm.tsx`, que ganhou a opção `tone="clara"`. Sem essa opção, o desenho escuro de antes fica igual.
- Os vídeos vêm só da vitrine do fundador, com a ideia original registrada, sem render novo e com custo zero. O 14E sugeria Pompeia, Tunguska, "dragãozinho" e "astronauta em Marte". Pompeia e Tunguska existem na vitrine, mas sem a ideia original registrada, e o card exige a ideia real. Dragãozinho e astronauta não existem. Entrou o filme mais próximo de cada nicho, e onde o assunto não bate (Bíblia, estoicismo, psicologia, hora de dormir e mitologia) o card diz isso.
- O CTA "Use this idea →" leva a `/create/film?prompt=<ideia>&intent_campaign=seo_nicho0112_<slug>`. Ele aparece no topo, no filme e nos 3 ganchos. Nada é gerado sem o Generate.
- A FAQ tem 4 perguntas com schema FAQPage, e há um link para /pricing ("Paid plans start at" + `STARTER_MO`).
- Dos ganchos do 14E, saíram os que afirmavam fato sem fonte: "Pompeia não tinha palavra para vulcão" e "uma decisão de US$ 100 em 1997 mudou o varejo". A ficção ficou marcada como ficção.
- Sobreposição: /free-ai-shorts/history, /truecrime, /horror e /money já existem como "grátis". As novas são "generator". A CEO decide se convivem.

## Fotos

Ficam em `C:\kineo\docs\seo-lote-0112\fotos\`: 20 páginas × 1920 e 390 × claro e escuro, total de 80 fotos, mais `fotos.json` com tema, largura e altura de cada uma. Foram tiradas por CDP no Edge, com viewport emulado (o de 390 com toque e agente de celular). A largura de rolagem é igual à da janela em todas, sem estouro lateral. O aviso de cookies foi fechado em "Recusar" antes de cada foto.
As comparações usam o molde escuro das /vs/* (classes kc-*), igual nos dois temas, como as irmãs que estão no ar.
