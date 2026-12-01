# LEIA-ME · Loops de 4 s "tipo Disney" dos personagens do /kids-cartoon · 01/12

**Decisão do dono (01/12, pela CEO): "A".** Os 10 personagens ganham loops de 4 s no Kling 4 720p, até cerca de US$ 9 com refações. Primeiro **1 piloto: o Dino**. O dono aprova antes dos outros 9.
**Quem roda:** a CEO, logada como administradora. A fal só tem chave em produção. A Div. 2 não gastou nada.
**Fonte dos prompts:** doc do Gemini "11 · Vídeo em todas as telas", Parte 3.1 (Mesa do Gemini). Os 10 prompts estão abaixo, com uma troca: "Pixar-style" virou "premium 3D animated feature-film style", porque a regra da casa de 19/11 não manda nome de estúdio ao motor.

## 1. O motor, conferido no schema da fal (01/12)
- `kling/v4/image-to-video` aceita `end_image_url` (o último quadro) e `duration` inteiro de **3 a 30 s**. Os **4 s exatos funcionam**: não precisa de corte nem de ping-pong.
- Mandamos a **mesma foto** no 1º e no último quadro, então o laço fecha sem pulo.
- Preço a 720p: **US$ 0,157/s**, ou seja, **US$ 0,63 por loop**. Os 10 saem por US$ 6,28, e sobram cerca de US$ 2,70 para refazer 4 deles dentro dos US$ 9.
- Foto de entrada: os retratos têm 512×512. O mínimo da fal é 300 px e a proporção vai de 0,4 a 2,5, então passam.

## 2. O caminho para rodar (rota de admin que já existia)
`app/api/admin/engine-test` ganhou o motor `kling4_loop` (`KINEO-LOOP-PERSONAGEM-0112`):
- usa `start_image_url` e `end_image_url` com a mesma foto, 720p, de 3 a 5 s;
- a foto pode vir de `https://www.usekineo.com/kids-cartoon/<nome>.webp`; é a única pasta nova liberada. O nosso storage e a fal já eram aceitos.

**É preciso publicar** a branch `codex/kids-loops-0112`. Ela parte da origin/main e traz só esta rota, os scripts e este LEIA-ME.

### Piloto: o Dino (console do Chrome, logada em usekineo.com como administradora)
```js
const prompt = 'Seamless 4-second premium 3D animated feature-film style character idle loop starting and ending on the exact reference frame. Locked static camera, identical background and lighting. Little green Dino breathes with a soft belly rise, blinks his shiny amber eyes, wiggles his tiny arms happily with a cheerful grin and a slight tail sway, then returns smoothly to the exact starting pose. No camera movement, no jump cut, no text.'
const sub = await fetch('/api/admin/engine-test', { method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ engine: 'kling4_loop', prompt, image_url: 'https://www.usekineo.com/kids-cartoon/dino.webp', seconds: 4 }) }).then((r) => r.json())
console.log(sub) // { model: 'kling/v4/image-to-video', request_id: '…' }
// a cada ~30 s, até COMPLETED:
const st = await fetch(`/api/admin/engine-test?engine=kling4_loop&request_id=${sub.request_id}`).then((r) => r.json())
console.log(st) // { status: 'COMPLETED', video_url: 'https://…fal.media/…mp4' }
```
A URL da fal **expira**. Salve logo (passo 3).

## 3. Salvar no nosso bucket e pós-processar
1. Baixe o mestre:
   ```bash
   curl -L -o /c/kineo/_masters/kids-loops/dino-master.mp4 "<video_url>"
   ```
2. Guarde o mestre no bucket público `renders`, no caminho `kids-loops/dino-master.mp4` (Supabase → Storage → renders → Upload). Esse é o original que fica nosso.
3. Gere os arquivos da tela, a partir da raiz de uma worktree da origin/main, no Git Bash, com o ffmpeg instalado:
   ```bash
   bash scripts/kids-loops/posprocessar-loop.sh dino /c/kineo/_masters/kids-loops/dino-master.mp4
   ```
   O script segue a regra do Gemini:
   - sem áudio (`-an`), 384×384, 24 fps;
   - tira o último quadro, que é igual ao 1º (sem isso, o laço dá uma micro-pausa);
   - gera WebM VP9 e MP4 H.264 main com `+faststart`, cada um até 350 KB (sobe o CRF até caber);
   - gera o pôster: o 1º quadro em WebP, até 25 KB.

   Saída: `public/kids-cartoon/loops/dino.webm`, `dino.mp4` e `dino-poster.webp`.

   Testado em 01/12 com um clipe sintético de 4 s a partir da foto do Dino: 79 KB (WebM), 119 KB (MP4) e 25 KB (pôster).
4. Esses 3 arquivos vão para o repositório (pasta `public/`). Colocar o vídeo na grade é com o **GPT** (tela do /kids-cartoon). A regra está na Parte 2 do doc do Gemini:
   - `<video muted loop playsInline preload="none" poster=…>`, com WebM antes de MP4;
   - IntersectionObserver: no máximo 4 tocando no desktop e 2 no celular;
   - com reduced-motion ou saveData, fica só o pôster.

## 4. A Cora (rota do fundador)
A foto da Cora não está em `public/` (`lib/kidsCartoon/cora.webp`, servida por `/api/kids-cartoon/cora-portrait`).
- Suba a foto em `renders/kids-loops/cora.webp` e use a URL pública desse storage como `image_url`. O storage já é aceito pela rota.
- O loop dela sai em `public/kids-cartoon/loops/cora.*` só se a tela da Cora for pública. Se não for, deixe só no bucket.

## 5. Os outros 9 prompts (depois do sim do dono ao Dino)
Mesmo corpo, trocando `prompt` e `image_url` (`/kids-cartoon/<id>.webp`). Os textos são do Gemini, com "premium 3D animated feature-film style":
- **leo**: …Leo breathes gently, blinks his big green eyes naturally once, tilts his head slightly with a warm curious smile toward the camera, lifts one hand in a small friendly wave, then smoothly lowers his hand back to the exact starting pose…
- **mia**: …Mia breathes softly, blinks her big brown eyes, flashes her playful gap-tooth smile while giving a tiny excited bounce of her pigtails and a gentle head tilt, then settles smoothly back into the exact starting pose…
- **pip**: …Fluffy puppy Pip pants softly with a happy smile, blinks his big blue eyes, perks one floppy brown ear and tilts his head curiously at the camera while his golden collar tag glints lightly, then returns smoothly to the exact starting pose…
- **bibi**: …Little white bunny Bibi breathes gently, twitches her cute nose twice, blinks her big violet eyes, gives a soft wiggle of one long pink-lined ear with a sweet smile, then returns smoothly to the exact starting pose…
- **ollie**: …Baby elephant Ollie breathes gently, blinks warmly, gives one playful flap of his big pink-lined ears and a small cheerful curl-up of his short trunk toward the camera, then relaxes smoothly back into the exact starting pose…
- **preta**: …Charcoal French bulldog Preta breathes softly, blinks her warm honey-amber eyes, gives a subtle playful ear twitch and a gentle affectionate head tilt toward the camera, then returns smoothly to the exact starting pose…
- **guilhermina**: …White-and-grey French bulldog Guilhermina breathes steadily, blinks calmly, lifts her chin slightly with a proud, friendly gaze and a tiny ear perk toward the camera, then returns smoothly to the exact starting pose…
- **amora**: …Small cream French bulldog Amora breathes gently, blinks her big brown eyes, wiggles her huge pink-lined bat ears with a bright joyful smile while her pink wheelchair stays steady, then settles smoothly back into the exact starting pose…
- **cora**: …Brown capybara cartographer Cora breathes calmly, blinks warmly, glances down briefly at the torn paper map peeking from her teal satchel and looks back up at the camera with a gentle knowing smile, returning smoothly to the exact starting pose…

Cada um vai com o mesmo começo e o mesmo fim do prompt do Dino:
- começo: "Seamless 4-second premium 3D animated feature-film style character idle loop starting and ending on the exact reference frame. Locked static camera, identical background and lighting.";
- fim: "No camera movement, no jump cut, no text."

## 6. Como julgar o piloto antes de gastar nos outros 9
- O laço não pode pular: assista 3 voltas seguidas.
- O personagem é o mesmo da foto: cor, olhos e roupa.
- Nada de letra nem de fundo novo.
- O movimento tem que ser vivo, não um tremido.

Se o Dino reprovar por pulo, a alternativa é o MiniMax H3 com 1º e último quadro, que tem mínimo de 5 s; aí corta para 4 s no script com `-t 4` antes do passo 1. Só com o sim do dono.
