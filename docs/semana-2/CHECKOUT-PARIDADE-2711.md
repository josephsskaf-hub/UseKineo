# Compra sem conta · paridade de navegação · 27/11/2026

**TESTADO LOCALMENTE.** No mesmo GET com `kc=1` e sem ativação, o código da base `581620cef` encaminhou Mozilla e UA ausente à rota e devolveu confirmação para Googlebot. A candidata devolveu a mesma confirmação aos três.

| Interação no checkout anônimo | Resultado |
|---|---|
| GET com ativação e marca do lançador | Segue ao handler de compra atual. |
| GET sem prova ou com apenas uma das duas | HTML 200 com formulário, noindex e no-store. |
| HEAD comum | Confirmação sem corpo. |
| Prefetch declarado | GET segue ao tratamento de prefetch existente. O novo POST devolve 204. |
| Confirmação no formulário | POST na própria URL, com o plano, ciclo, atribuição e cookies. A resposta de redirecionamento usa 303 para o destino receber GET. |

**FATO CONFIRMADO.** A regra do GET está em `lib/growth/checkoutRobotGate.ts`, função `decideCheckoutGate`. O formulário HTML da mesma biblioteca funciona com JavaScript desativado. O evento opcional de continuação acompanha o submit. Em `lib/growth/checkoutConfirmation.ts`, o servidor confere o corpo de confirmação e a origem do formulário. Quando Origin está ausente, aceita Referer da mesma origem. Um navegador que retire ambos recebe 403 antes da criação de sessão. O novo POST em `app/api/stripe/checkout/route.ts` delega a compra ao GET existente, inclusive a consulta de preço e os limites.

**TESTADO LOCALMENTE.** Chromium em loopback percorreu quatro combinações de UA e configuração do navegador. Perfil moderno com JS e perfil com JS desligado e Fetch Metadata omitido pelo servidor de ensaio, cada um com Mozilla e AdsBot. Todos leram a confirmação antes de criar uma sessão simulada, preservaram a consulta com valores repetidos e chegaram por GET ao destino com cookie de retorno. O teste do adaptador confirmou duas linhas Set-Cookie, seis confirmações válidas, oito rejeições ou prefetch sem sessão e nove mutantes mortos pelas respectivas asserções.

**Reprodução offline na worktree**

```powershell
node scripts/test-checkout-robo-1510.mjs
node scripts/test-google-faxina-1011.mjs
node scripts/test-checkout-confirmacao-2711.mjs
node scripts/smoke-checkout-form-browser-2711.mjs
node scripts/test-checkout-honesto-2026-10-07.mjs
node scripts/test-checkout-setup-failure-return.mjs
node scripts/test-verified-checkout-purchase.mjs
node node_modules/typescript/bin/tsc --noEmit --incremental false -p .
```

**FATO CONFIRMADO.** O CI de diagnóstico inclui o guardião offline de confirmação. Ele segue o GET até o formulário, lê os campos e exercita o POST da rota com o handler de compra simulado. O smoke explícito exerce o navegador real em loopback. Aceita caminhos por argumentos posicionais (driver, navegador) ou por KINEO_PLAYWRIGHT_CORE_PATH e KINEO_CHROMIUM_PATH. Sem argumentos, procura playwright-core no projeto e no runtime local do Codex. Usa Edge instalado no Windows ou o Chromium instalado do Playwright. Falta de driver ou navegador encerra o smoke com erro.

**TESTADO LOCALMENTE.** Os guardiões históricos de checkout e da auditoria do Google passaram com 20 e 25 mutantes. Os testes adjacentes de medição, retorno de falha e compra verificada passaram. O guardião de garantia avulsa passou nos controles do checkout e falhou em uma asserção sobre a posição da frase em /pricing, também reproduzida na árvore com o checkout da base.

**QUESTÃO PENDENTE / DESCONHECIDO.** A prova cobre a aplicação local e o transporte de pagamento simulado. O efeito em produção e qualquer decisão de revisão da conta Google Ads seguem desconhecidos.
