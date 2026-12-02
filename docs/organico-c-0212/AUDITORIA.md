# Fila C · auditoria de descoberta orgânica · 02/12/2026

**EVIDÊNCIA DE PRODUÇÃO.** O plano registra 41 sessões vindas do Google e quatro contas novas em sete dias até 02/12 às 10h40 BRT. A auditoria abaixo é pelo código da base `69b0b878c060cdf5a2e18ce177d3727aaead880b`. [Plano](C:/kineo/docs/semana-3/GPT-ORGANICO-0212.md)

| Verificação local | Antes | Depois |
|---|---:|---:|
| Entradas únicas no sitemap principal | 547 | 547 |
| Entradas sem arquivo de página ou handler correspondente | 0 | 0 |
| Entradas atingidas por redirect incondicional de next.config.js ou bloqueio de robots do grupo geral | 0 | 0 |
| Alternates conflitantes por família examinada de Shorts, Seedance e efeitos | 11 / 11 / 11 | 0 / 0 / 0 |

**TESTADO LOCALMENTE.** `node docs/organico-c-0212/auditar.mjs docs/organico-c-0212/antes.json --base` e `node docs/organico-c-0212/auditar.mjs docs/organico-c-0212/depois.json docs/organico-c-0212/antes.json --assert`. A prova executa sitemap e robots, lê o catálogo estático de slugs, avalia o catálogo de alternates e compara as URLs na mesma ordem. Lê 273 arquivos de página e registra 105 rotas estáticas fora do mapa. Os sitemaps de vídeo dependem de publicação e consentimento. A amostra local cobre o contrato das rotas que os servem e deixa os registros de vídeo de produção como desconhecidos.

| Estado | Evidência, reprodução e impacto |
|---|---|
| Corrigido · hreflang conflitante | O middleware já responde `X-Robots-Tag: noindex, follow` para idiomas fora da política. O HTML anunciava esses endereços. O filtro comum agora remove os destinos, preserva os canonicals e o x-default válido. Confirme `conflicts` e `groups` nos dois JSONs. [Middleware](C:/kineo-wt/organico-c-0212/middleware.ts:182) · [Filtro](C:/kineo-wt/organico-c-0212/lib/seo/linguasPublicas0311.ts:54) |
| Conferido · sitemap e status por código | Rota declarada, redirect incondicional, política de idioma e disallow são verificáveis offline. O CSV era um falso positivo da busca por `page.tsx`; o GET estático devolve um anexo com `X-Robots-Tag: all`. As 201 linhas com possível noindex incluem condições por slug e layout. Exemplo, `/viral-now` declara index true no arquivo da página. Status HTTP servido e estado real do Google permanecem sem medição nesta entrega. [CSV](C:/kineo-wt/organico-c-0212/app/short-form-video-vendor-evaluation.csv/route.ts:9) · [Metadata Viral Now](C:/kineo-wt/organico-c-0212/app/(dashboard)/viral-now/page.tsx:16) |
| Conferido · exceções excluídas do mapa | O catálogo mantém quatro comparações atrás da lista de liberação. A entrada de agências redireciona quando o pacote está desligado. Urdu segue acessível por link com noindex pelo middleware, apesar das seis contas citadas no recorte de sete dias do plano. Reproduza com as flags, não pela contagem de arquivos. [Lista de lançamento](C:/kineo-wt/organico-c-0212/lib/seo/seoLote0112.ts:67) · [Redirect de agências](C:/kineo-wt/organico-c-0212/app/ai-shorts-for-agencies/page.tsx:89) |
| Conferido · canonical | Zero conflitos na leitura literal do sitemap. As rotas dinâmicas exigem a função de metadados por parâmetros. O resolvedor de /vs distingue alias e canonical antes de renderizar. Canonical escolhido pelo Google permanece desconhecido. [Resolução de /vs](C:/kineo-wt/organico-c-0212/app/vs/[pair]/page.tsx:78) · [Base global sem canonical da home](C:/kineo-wt/organico-c-0212/app/layout.tsx:116) |
| Pendente · links de resultado | A busca literal marcou 16 rotas. Os links gerados desmontam pelo menos os falsos positivos de Topview e Zeely. Os dez nichos de 01/12 têm referências pelo catálogo em sitemap e llms. Falta comprovar links HTML entrantes e tráfego por página. A tabela A1 vai determinar quais entradas recebem novas ligações, até dez. Nenhuma entrada será escolhida só por visitas. [Links das comparações](C:/kineo-wt/organico-c-0212/components/AdsComparisonPage.tsx:49) · [Catálogo dos nichos](C:/kineo-wt/organico-c-0212/lib/seo/seoLote0112.ts:63) |

**QUESTÃO PENDENTE.** Quatro guardiões históricos falham com a mesma causa na base e na candidata. Tráfego fixa data anterior. Portas e Motores param no leitor de camada histórica. Citation Engine para em uma âncora histórica. A validação da correção usa a auditoria antes/depois, o guardião de cinco línguas com seis mutantes e os guardiões verdes de handoff e do lote de 01/12.
