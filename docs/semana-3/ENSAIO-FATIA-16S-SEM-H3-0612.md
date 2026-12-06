# Ensaio sem gasto · Fatia 1: filmes ≤ 16 s fora do `h3_max_turbo` (`gemini/fatia-16s-sem-h3-0612`)

**Data:** 06/12/2026 · **Autor:** Faixa 2 · Gemini Vídeo · **Faixa:** 3 (revisor nomeado: **Gemini Kineo Ceo**, prazo 1 h) · **Base:** `origin/main` = `1335829cce70bf0554cf566f56415f0cae97f337`  
**Ordem atendida:** CEO Claude (`FILA-GEMINI-VIDEO.md`, 06/12 11:03 BRT): *"Corte a primeira fatia do 'filme de cliente sem H3' e entregue hoje, sozinha: o caminho que ainda manda filme de até 16 s para o `h3_max_turbo` (8 dos 29 filmes em H3 dos últimos 7 dias tinham até 16 s; a nota do H3 é 3,68 contra 7,08 do Omni). Faixa 3, revisor Gemini Kineo Ceo, 1 hora, com ensaio sem gasto e o texto curto de cada cena. Abrir a cliente decido eu com a prova."*

---

## 1. Resumo da mudança e trava de segurança (**FATO CONFIRMADO**)

- **Chave:** `FATIA_16S_SEM_H3_0612 = 'internal'` em `lib/cinematic/fatia16sSemH30612.ts:17`.
  - Com `'off'` ou `'internal'` para qualquer cliente externo (`casaExata === false`): devolve `null` / `{ tentar: false }` — comportamento **`1335829cc` byte a byte**.
  - **Abrir a cliente** (`'public'`) fica 100% na decisão da CEO com a prova.
- **Intocados:** preço, créditos, trial, antifraude (`kling4GratisPassaNaTrava` / `kling4GratisDentroDoTeto` / `barradoNaTrava`), e razão do filme grátis (`kling4_trial_films` — a fatia usa `reservaDaPorta0212()` e o teto `reservarKling4DaPorta0212()`).
- **Os 3 vazamentos ≤ 16 s que ainda mandavam filmes ao `h3_max_turbo`:**
  1. **`15 s` em `16:9`:** `portaDoFilme15s0212` exigia `aspecto === '9:16'`, mas o schema do Gemini Omni Flash v1.2 aceita `'9:16'` e `'16:9'` (`lib/cinematic/trialOmni0212.ts:10`). Agora `portaFatia16s0612` + `adaptarEntradaGemini16x9_0612` despacham `15 s` em `16:9` para Omni v1.2 (`reference-to-video`, `image-to-video` ou `text-to-video`) com `aspect_ratio: '16:9'` e trava `Camera upright, level horizontal horizon.`.
  2. **`15 s` `/kids-cartoon` pago ou da casa:** `portaDoFilme15s0212` excluía `desenhoInfantil`; agora `portaFatia16s0612` admite `15 s` infantil **somente** para conta paga ou da casa (nunca para grátis nem barrado na trava antifraude), tanto em `9:16` quanto em `16:9`.
  3. **Fala medida entre `15,6 s` e `16,5 s` (`narration_over_kling4_15s`):** filmes que arredondam para `16 s` e caíam direto no H3 (inclusive `porta0212 && verbatim`, onde o texto nunca pode ser reescrito). Agora `tentarRitmoFatia16s0612` autoriza 1 re-medição a **`1,08x`** (`16,5 / 1,08 = 15,28 s <= 15,5 s`) **sem apagar nem reescrever uma única palavra do roteiro**; quando couber no Omni/Kling 4, `speed: 1.08` vai assinado no claim (`route.ts:9249`) para que o `/api/compose` use exatamente a mesma narração/cache TTS. Acima de `16,5 s` ou já acelerado (`> 1,0x`), não tenta.
- **Custo unitário do bloco Omni 15 s (720p):** `US\$ 1,2285` (`15 × 0,0819`, mesmo valor já provado no Omni 02/12).

---

## 2. Ensaio offline sem gasto — texto curto de cada cena (executado em 06/12/2026)

Todos os textos curtos abaixo foram gerados **executando o código real** (`promptDaCenaKling4` em `lib/cinematic/cenaKling4.ts` + `buildKling4TrialInput` / `buildKling4ReferenceInput` em `lib/kling4Trial.ts` + `portaFatia16s0612` / `tentarRitmoFatia16s0612` / `adaptarEntradaGemini16x9_0612` / `relatoEnsaioFatia16s0612` em `lib/cinematic/fatia16sSemH30612.ts`), com **`US\$ 0,00`** gastos e sem rede.

### Cenário 1 — Vazamento 1: `15 s` em `16:9` (documentário histórico *Mary Celeste*, i2v)
- **Antes (`1335829cc`):** `portaDoFilme15s0212` devolvia `null` (`aspecto !== '9:16'`) → filme ia direto ao `h3_max_turbo`.
- **Com a fatia (`internal`, casa exata):**
  - `portaFatia16s0612`: `porta = 'casa'`, `aspecto = '16:9'`, `motivo_antes_h3 = 'aspecto_16x9_fora_da_porta0212'`.
  - `adaptarEntradaGemini16x9_0612`: modelo `google/gemini-omni-flash/v1.2/image-to-video`, `aspect_ratio: '16:9'`, `duration: 15`, `resolution: '720p'`, `prompt` total `856` chars (inclui `15-second widescreen 16:9 film, 3 shots with hard cuts. Camera upright, level horizontal horizon.`).
- **Texto curto de cada cena (`promptDaCenaKling4`, teto `512` chars):**
  - **Cena 1 (`240` chars):** `Photoreal film. Wide shot of the 1872 wooden sailing brigantine Mary Celeste drifting through dense Atlantic fog at dawn, canvas sails slack, no readable text. no readable text, letters, numbers, labels or signage Mouth closed, no speaking.`
  - **Cena 2 (`190` chars):** `Photoreal film. Medium tracking shot across the empty weathered wooden deck of the 1872 sailing ship with slack ropes and empty lifeboat davits, misty ocean waves. Mouth closed, no speaking.`
  - **Cena 3 (`196` chars):** `Photoreal film. Dim 1872 wooden captain cabin with brass compass, oil lamp, open blank logbook and untouched meal on the wooden table as faint vapor rises from the hold. Mouth closed, no speaking.`

### Cenário 2 — Vazamento 2: `15 s` `/kids-cartoon` pago/casa em `16:9` (personagem *Pickles*, reference-to-video)
- **Antes (`1335829cc`):** `portaDoFilme15s0212` devolvia `null` (`desenhoInfantil: true`) → filme pago/casa ia direto ao `h3_max_turbo`.
- **Com a fatia (`internal`, casa exata; e com `pago: true` em `'public'` — nunca grátis):**
  - `portaFatia16s0612`: `porta = 'casa'` (ou `'pago'`), `motivo_antes_h3 = 'desenho_infantil_16x9_fora_da_porta0212'` (ou `'desenho_infantil_fora_da_porta0212'` em `9:16`).
  - `adaptarEntradaGemini16x9_0612`: modelo `google/gemini-omni-flash/v1.2/reference-to-video`, `aspect_ratio: '16:9'`, `image_urls: ['https://v3b.fal.media/files/b/pickles.jpg']`, `prompt` total `957` chars (inclui `REFERENCES: the first reference image shows Pickles; keep each appearance consistent across every shot.`).
  - **Guarda do grátis provado:** em `modo: 'public'`, `casaExata: false`, `pago: false`, `admitidoGratis: true`, `desenhoInfantil: true` → devolve `null` (nunca toca filme grátis).
- **Texto curto de cada cena (`promptDaCenaKling4`, look `animated3d`, teto `512` chars):**
  - **Cena 1 (`177` chars):** `3D animated film. Sunny backyard lawn where small round fluffy puppy Pickles in a red bandana chases a bouncing blue rubber ball under a wooden fence. Mouth closed, no speaking.`
  - **Cena 2 (`158` chars):** `3D animated film. Pickles skids across green grass, ears flapping, catching the blue ball mid-air beside a bright yellow flowerbed. Mouth closed, no speaking.`
  - **Cena 3 (`157` chars):** `3D animated film. Pickles sits proudly on the sunny porch holding the blue ball, tail wagging happily as butterflies flutter past. Mouth closed, no speaking.`

### Cenário 3 — Vazamento 3: fala medida de `16,0 s` (`narration_over_kling4_15s`, `verbatim: true`)
- **Antes (`1335829cc`):** `fala.seconds = 16.0` > `15,5 s` e `porta0212 && verbatim` retornava direto → filme caía no `h3_max_turbo`.
- **Com a fatia (`internal`, casa exata):**
  - `tentarRitmoFatia16s0612`: `{ tentar: true, novoSpeed: 1.08, motivo_antes_h3: 'fala_15_6_a_16_5s_caiu_no_h3' }`.
  - Duração estimada pós-ritmo `1,08x`: `16,0 / 1,08 = 14,81 s <= 15,5 s` (cabe no único bloco de 15 s do Gemini Omni sem apagar nenhuma palavra; `speed: 1.08` assinado no claim).
  - Acima de `16,5 s` (`16,6 s`) ou quando `scriptSpeedAtual > 1.0`: `{ tentar: false }` (não força velocidade artificial; o caso `> 16,5 s` pertence ao Omni Multi-Bloco).
- **Texto curto de cada cena (`promptDaCenaKling4`, teto `512` chars):**
  - **Cena 1 (`146` chars):** `Photoreal film. Wide twilight shot of a quiet coastal stone lighthouse beam sweeping across calm dark blue ocean water. Mouth closed, no speaking.`
  - **Cena 2 (`173` chars):** `Photoreal film. Medium shot of an elderly lighthouse keeper in a dark wool coat inspecting the glowing brass Fresnel lens inside the lantern room. Mouth closed, no speaking.`
  - **Cena 3 (`170` chars):** `Photoreal film. Close-up of his weathered hand setting an antique brass pocket watch beside the warm lantern glass as distant waves roll below. Mouth closed, no speaking.`

---

## 3. Verificações executadas e `Não provado`

- **Guardião novo (`scripts/test-fatia-16s-sem-h3-0612.mjs`):** `21 ok · 0 falha(s) · 10/10 mutantes mortos` (`EXIT 0`), provando `OFF = 1335829cc` byte a byte, bloqueio de cliente externo em `'internal'`, guarda antifraude (`barradoNaTrava`), bloqueio de `1:1`/`4:5`, bloqueio de `/kids-cartoon` grátis, limite `16,5 s` do ritmo `1,08x`, payload real `16:9` no schema Omni v1.2 e ligação real em `app/api/generate-video-cinematic/route.ts`.
- **Regressão dos guardiões vizinhos:**
  - `scripts/test-trial-omni-0212.mjs`: **PASS (`49/49` mutantes mortos)**.
  - `scripts/test-gemini-na-esteira-2511.mjs`: **PASS (`58/58` mutantes mortos)**.
  - `scripts/test-sharing-safety.mjs`: **PASS (`71 checks`)**.
- **Não provado:**
  1. Render pago real na fal.ai com `aspect_ratio: '16:9'` no Gemini Omni Flash v1.2 (sem gasto/login nesta faixa; schema `'16:9'` confirmado no código/ficha em `lib/cinematic/trialOmni0212.ts:10`).
  2. Medição real de TTS no `/api/compose` a `1,08x` com áudio real (sem chamada externa OpenAI TTS).
  3. Qual parcela exata dos 8 filmes H3 `<= 16 s` dos últimos 7 dias caiu por `16:9`, `/kids-cartoon`, `narration_over_kling4_15s` (`15,6–16,5 s`) ou `barradoNaTrava` — depende do retorno da query `Q1` (em `PEDIDOS DE DADO` da `FILA-GEMINI-VIDEO.md`) pela CEO Claude.
