# Checkout abandonado · antes do lembrete · 26/11/2026

**EVIDÊNCIA DE PRODUÇÃO · somente SELECT.** Quatro semanas completas de criação `[26/10/2026 00h00, 23/11/2026 00h00)` BRT. Observação até 26/11 às 15h47 BRT. Das **61 pessoas** com abertura identificada de checkout recorrente Stripe, **55** ainda estavam sem pagamento registrado às 24 h da abertura, **45** também sem nova sessão. **59** tinham expiração conciliada até o limite de 24 h. Entre as **51** com janela completa de sete dias, **6** pagaram. Esta é a linha de base sob o fluxo legado. Os 45 medem checkout sem resolução observada, antes dos vetos de envio.

A unidade é a caixa normalizada do perfil, deduplicada antes de atribuir semana e país do primeiro checkout no recorte. Exclui padrões internos. A abertura usa o evento de servidor `checkout_started` associado a perfil, ID Stripe live, plano e ciclo reconhecidos. A expiração é uma junção de sessão exata, medida à parte. O relógio usa 24 horas corridas desde a abertura; pagamento ou nova sessão no instante do limite já contam como resolução. O destino é checkout recorrente de Starter, Creator ou Studio. Convidados, compras avulsas, linha sem plano/ciclo, sessões sem usuário e sem ID ficam fora. País de cadastro ou último país conhecido, com UNKNOWN para desconhecido. Pagamento vem de `payment_success` ligado às contas da caixa, com veto a valores não positivos e Dodo test. Pagamento por fonte ausente ou em atraso é desconhecido. Nova sessão após a abertura inclui antes ou depois do limite e não mede reabertura da URL antiga. Carimbo legado indica registro local e não leitura ou causalidade. Comparar taxa de pagamento D7 por primeira abertura e contagem de duplicatas antes/depois, depois de maturar sete dias. [SELECT por semana e país](../queries/CHECKOUT-LEMBRETE-ANTES-2611.sql)

| Semana BRT | País | Abertura | Expirou | Expirou ≤24h | Sem pagamento às 24h | Sem pagamento/nova sessão às 24h | Recuperação antiga registrada | Nova sessão | Pagou após expirar | Pagou D7 / maduros |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| TOTAL | ALL | 61 | 59 | 59 | 55 | 45 | 56 | 15 | 0 | 6/51 |
| 2026-10-26 | ALL | 20 | 19 | 19 | 18 | 16 | 18 | 4 | 0 | 2/20 |
| 2026-10-26 | BR | 2 | 2 | 2 | 2 | 2 | 2 | 0 | 0 | 0/2 |
| 2026-10-26 | FR | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/1 |
| 2026-10-26 | GB | 2 | 2 | 2 | 2 | 2 | 2 | 0 | 0 | 0/2 |
| 2026-10-26 | IL | 1 | 1 | 1 | 0 | 0 | 0 | 1 | 0 | 1/1 |
| 2026-10-26 | IN | 2 | 2 | 2 | 2 | 2 | 2 | 0 | 0 | 0/2 |
| 2026-10-26 | NG | 2 | 2 | 2 | 2 | 2 | 2 | 1 | 0 | 0/2 |
| 2026-10-26 | NL | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/1 |
| 2026-10-26 | PK | 3 | 3 | 3 | 3 | 3 | 3 | 0 | 0 | 0/3 |
| 2026-10-26 | PL | 1 | 1 | 1 | 1 | 0 | 1 | 1 | 0 | 0/1 |
| 2026-10-26 | QA | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1/1 |
| 2026-10-26 | US | 3 | 3 | 3 | 3 | 3 | 3 | 0 | 0 | 0/3 |
| 2026-10-26 | ZA | 1 | 1 | 1 | 1 | 0 | 1 | 1 | 0 | 0/1 |
| 2026-11-02 | ALL | 8 | 8 | 8 | 8 | 8 | 8 | 0 | 0 | 0/8 |
| 2026-11-02 | BR | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/1 |
| 2026-11-02 | FR | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/1 |
| 2026-11-02 | IL | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/1 |
| 2026-11-02 | IN | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/1 |
| 2026-11-02 | PK | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/1 |
| 2026-11-02 | UNKNOWN | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/1 |
| 2026-11-02 | US | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/1 |
| 2026-11-02 | ZA | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/1 |
| 2026-11-09 | ALL | 14 | 14 | 14 | 13 | 8 | 13 | 6 | 0 | 1/14 |
| 2026-11-09 | BR | 1 | 1 | 1 | 1 | 0 | 1 | 1 | 0 | 0/1 |
| 2026-11-09 | CA | 1 | 1 | 1 | 1 | 0 | 1 | 1 | 0 | 0/1 |
| 2026-11-09 | DE | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/1 |
| 2026-11-09 | FR | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/1 |
| 2026-11-09 | GB | 2 | 2 | 2 | 1 | 0 | 1 | 2 | 0 | 1/2 |
| 2026-11-09 | KE | 2 | 2 | 2 | 2 | 2 | 2 | 0 | 0 | 0/2 |
| 2026-11-09 | MW | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/1 |
| 2026-11-09 | PK | 1 | 1 | 1 | 1 | 0 | 1 | 1 | 0 | 0/1 |
| 2026-11-09 | RO | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/1 |
| 2026-11-09 | UNKNOWN | 2 | 2 | 2 | 2 | 2 | 2 | 0 | 0 | 0/2 |
| 2026-11-09 | ZM | 1 | 1 | 1 | 1 | 0 | 1 | 1 | 0 | 0/1 |
| 2026-11-16 | ALL | 19 | 18 | 18 | 16 | 13 | 17 | 5 | 0 | 3/9 |
| 2026-11-16 | AU | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1/1 |
| 2026-11-16 | BE | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/1 |
| 2026-11-16 | BR | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/0 |
| 2026-11-16 | CR | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/0 |
| 2026-11-16 | EG | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/1 |
| 2026-11-16 | FR | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/1 |
| 2026-11-16 | GB | 1 | 1 | 1 | 1 | 0 | 1 | 1 | 0 | 0/0 |
| 2026-11-16 | IN | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/0 |
| 2026-11-16 | IQ | 1 | 1 | 1 | 1 | 0 | 1 | 1 | 0 | 0/1 |
| 2026-11-16 | KR | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/0 |
| 2026-11-16 | MA | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/0 |
| 2026-11-16 | MK | 1 | 1 | 1 | 0 | 0 | 1 | 1 | 0 | 1/1 |
| 2026-11-16 | NG | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/1 |
| 2026-11-16 | PK | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/0 |
| 2026-11-16 | UNKNOWN | 2 | 2 | 2 | 2 | 1 | 2 | 1 | 0 | 0/1 |
| 2026-11-16 | US | 2 | 2 | 2 | 1 | 1 | 1 | 1 | 0 | 1/1 |
| 2026-11-16 | ZA | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0/0 |
