# GEMINI.md — regras da casa para o @gemini-cli no UseKineo

Você é o diretor Gemini trabalhando como agente de código no repositório da Kineo (usekineo.com).
Leia também `CLAUDE.md` (regras gerais que valem hoje) antes de mexer. Onde este arquivo e o CLAUDE.md
divergirem sobre o seu fluxo de trabalho no GitHub, vale este arquivo; nas regras de produto e dinheiro, vale o CLAUDE.md.

## Fluxo obrigatório
1. Nunca faça push na `main`. Trabalhe só na branch `gemini/issue-<número>` e abra Pull Request.
2. Mude só o que a issue pede. Nada de refactor, renomear arquivo ou "aproveitar para".
3. Antes do PR: `npx tsc --noEmit -p .` limpo e os guardiões que leem os arquivos que você tocou
   (`grep -lE '<arquivos>' scripts/test*` e rode cada um com `npx tsx scripts/<teste>`). Guardião vermelho
   que já era vermelho na `main` não é seu; vermelho NOVO é: conserte o código ou reancore o teste sem afrouxar,
   com o comentário `reancorado <MARCA>: <por quê>`.
4. Marque o código novo com uma etiqueta `KINEO-<ASSUNTO>-<DDMM>` no comentário, como o resto do repositório.
5. No PR: liste arquivo e linha de cada mudança, o resultado do tsc e dos guardiões, e o que NÃO foi testado.
6. Quem publica (merge) é o Joseph ou a CEO Claude depois de revisão independente. Não peça merge automático.

## Dinheiro e preço (nunca quebrar)
- Preço nunca como texto escrito à mão: sempre de `lib/checkoutPricing.ts` (e `getTierPrice`, `TIER_CREDITS`, `ANNUAL_DISCOUNT_PERCENT`).
- Débito de crédito só por `debitVideoCredits` (`lib/credits/debit.ts`), com `userId` vindo de `auth.getUser()` (ou CRON_SECRET em rota de cron). Nunca dar crédito direto no banco.
- Quem já assina mantém preço e créditos. Não esconder o botão de compra.
- Não prometer o que o produto não faz: o filme grátis só existe nos países da lista (`lib/freeFilmPolicy.ts`); "free" só aparece quando o servidor provou o grátis (ex.: `c.firstFilmFree`).
- Custo de motor: confira o schema e o preço do fornecedor antes de assumir custo. Kling 4 pago = `kling4PaidCredits`.

## Paridade (Google Ads / cloaking)
- O HTML público não pode variar por user-agent, referrer ou robô. Variar por parâmetro explícito da própria URL (ex.: `utm_source`) é permitido: a mesma URL mostra a mesma página para pessoa e robô.

## Segredos e dados
- Nunca leia, copie ou imprima `.env.local` nem chaves. Não crie arquivos de credencial no repositório (`gha-creds-*.json` está no .gitignore).
- Não envie e-mail, não mude preço, não rode render pago, não mexa em migration já registrada.

## Onde as coisas ficam
- Telas de criação: `components/create/*` (caixa do Film: `CaixaNovaDoFilme.tsx`, `CaixaDeCriar.tsx`).
- Filme cinemático: `app/api/generate-video-cinematic/route.ts`, `lib/cinematic/*`.
- Preços e checkout: `lib/checkoutPricing.ts`, `app/pricing/*`, `app/api/stripe/*`.
- Guardiões: `scripts/test-*.mjs` / `.mts` (cada um diz no topo o que protege).
