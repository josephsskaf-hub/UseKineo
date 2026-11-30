# Prova por dry-run grátis dos 10 pedidos · Direção do filme (itens 1 e 4) · 30/11

**Quando:** depois que a CEO publicar a branch com os interruptores em `'internal'`.
**Onde:** no Chrome do fundador, em usekineo.com, só na conta exata do ensaio (`isDryRunAccount`). Em outra conta, o dry-run não roda e nada muda.
**Custo:** aprovado pela CEO em 30/11, até US$ 0,20 nos 10 pedidos. Cada pedido é o texto de sempre do dry-run, com gpt-4o-mini, cerca de US$ 0,015. `dry_run: true` devolve antes de qualquer imagem, reserva ou POST à fal, e libera o crédito.

## 1. Os 10 roteiros
Rode `docs/semana-3/direcao-filme-dryrun-3011.sql`. É só SELECT e devolve `n`, `gen`, `roteiro`, `engine` e `language`. Cole as linhas como JSON em `linhas`.

## 2. Os 10 dry-runs (console do Chrome do fundador, um por vez)
```js
const linhas = [/* {n, gen, roteiro, engine, language} */]
window.__d3011 = []
for (const l of linhas) {
  const r = await fetch('/api/generate-video-cinematic', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
    prompt: l.roteiro, script_mode: 'verbatim', dry_run: true, k4_gratis_ensaio: true, engine: l.engine ?? undefined, language: l.language ?? undefined,
    duration: 15, quality: 'cinematic_ai', generationId: crypto.randomUUID() }) }).then((x) => x.json()).catch((e) => ({ erro: String(e) }))
  window.__d3011.push({ n: l.n, gen: l.gen, ficha: r.ficha_so_onde_cita_3011 ?? null, erro: r.erro ?? r.error ?? null })
  console.log(l.n, l.gen, JSON.stringify(r.ficha_so_onde_cita_3011?.sem_ficha ?? null), r.erro ?? r.error ?? '')
}
copy(JSON.stringify(window.__d3011))
```

## 3. O antes e o depois
Rode `docs/semana-3/direcao-filme-antes-depois-3011.sql`. É só SELECT.
- **Antes:** sai do claim do dia. São os prompts das cenas, os planos do Kling 4 (`multi_prompt`) e o pedido único do Gemini Omni ou do Seedance.
- **Depois:** sai do evento `ficha_so_onde_cita_3011` que o dry-run grava. Traz os prompts das cenas depois do passe e o relato: quais cenas perderam a ficha e por quê, os não humanos e o sem protagonista.

Os filmes 01, 04, 07 e 09 não têm personagem no elenco, então não ganham evento. O esperado, pelo replay offline com o texto do dia (`scripts/test-ficha-so-onde-cita-3011.mjs`):

| # | O que deve mudar |
|---|---|
| 02 | as 4 cenas sem o guerreiro de jaqueta (sem protagonista) |
| 03 | Kevin e o chefe viram a banana e o abacaxi com rosto; sai a ficha de gente |
| 05 | o homem só na cena que o cita; Bugattis e relógio sem ele |
| 06, 08 | nada (1ª pessoa; "An 18-year-old" e "He") |
| 10 | sai a jaqueta e a calça do dinossauro; o Alossauro fica |

O elenco do dry-run é refeito na hora. Se o leitor do elenco ler diferente do dia, o relato mostra o novo elenco.

## O que o dry-run não mostra
- **A frase natural do Gemini (item 4):** só vai no envio real ao Gemini, com `direcao_3011: true` no corpo e a conta da casa. O dry-run para antes do envio. A prova é o guardião `scripts/test-gemini-ref-natural-3011.mjs` (byte a byte para cliente; texto natural para a casa).
- **O plano por seção do Kling 4 (metade de cena fundida):** é montado no envio. A prova é o guardião.
- Um render de validação de verdade pede o sim da CEO: até US$ 5, com o dry-run em PASS antes.
