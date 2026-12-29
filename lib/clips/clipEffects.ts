// KINEO-ENQUADRAMENTO-0911 — mídia desta lista que entra na vitrine (home e /made-with-kineo) passa antes por node scripts/enquadra.mjs <id> e ganha linha em lib/vitrineEnquadramento.ts (fundador 09/11: "a gente não pode errar isso"); sem ela, scripts/test-enquadramento-vitrine-0911.mjs fica vermelho.
// KINEO-CLIPS-PRIMEIRO-2026-10-05 — EFEITOS DE 1 CLIQUE (a porta de entrada no estilo dos concorrentes de clipe).
//
// Decisão do fundador (04/10): a Kineo passa a ter 2 produtos — PRODUTO 1 = CLIPES (entrada), PRODUTO 2 = FILME NARRADO
// (premium, o que já existe). O que fez os concorrentes de clipe crescerem foi o efeito de 1 clique: foto → clipe em ~1 min,
// compartilhável. Cada efeito aqui = a foto da pessoa + um prompt FIXO por trás + motor e duração definidos. A pessoa não
// escreve nada; o pedido vai pela MESMA rota do /clips (app/api/clips: moderação de entrada, débito, estorno, moderação no
// fim), então o preço é o do clipe de sempre (lib/clips/clipPricing.ts clipCreditCost) — nenhuma tabela nova.
//
// PRÉVIAS HONESTAS: só aponta um clipe da casa quando ele de fato mostra o efeito; senão `preview: null` e a tela mostra um
// placeholder marcado. NADA de render pago para criar prévia (regra da sessão). O selo é o motor real.
//
// MÓDULO PURO (só imports relativos de módulos puros: ./clipCatalog e ./clipPricing): a tela do /clips, a variante
// "clips-first" da home, a rota e o guardião (scripts/test-clip-efeitos-2026-10-05.mjs) leem o MESMO catálogo.
//
// KINEO-CLIP-EFEITOS-2026-10-05 — o SERVIDOR resolve o efeito: o navegador manda só `effect` (chave) + a foto; prompt,
// motor, duração e formato saem daqui (resolveClipEffectRequest) e o resto do pedido segue o submitClip de sempre
// (moderação de entrada, saldo, débito, estorno, MP4 no nosso bucket). Interruptor antes de tudo: efeito com
// CLIP_EFFECTS_PUBLIC=false e conta de fora → 404, nada lido nem cobrado.
//
// KINEO-EFEITOS-NOVOS-2026-10-13 — EFEITO-MODELO (template do fornecedor). Fundador (13/10, "tudo sim", depois de ver os
// renders reais da sonda app/api/admin/effect-probe fx_wings/fx_dollar_rain/fx_muscle): 3 efeitos que NÃO são foto + prompt
// nosso, e sim um efeito PRONTO do modelo (Kling 1.6 standard effects e PixVerse 5.5 effects — o efeito é um valor de enum,
// sem prompt). O campo `template` diz o endpoint e a entrada fixa (a foto é o ÚNICO valor de fora — mesmos parâmetros da sonda
// que produziu os renders aprovados). O resto do caminho é o MESMO do efeito de sempre: o navegador manda só `effect` + foto,
// o servidor resolve aqui, e o submitClip faz posse da foto, moderação, saldo, débito, envio e estorno — sem caminho paralelo
// de dinheiro. `engine` de um efeito-modelo é o TRILHO de acesso (portão de plano, pausa e a coluna `engine` da tabela
// `clips`, que só aceita os 7 motores): os 3 andam no trilho 'kling'. O selo honesto vem de template.label ("Kling 1.6",
// "PixVerse 5.5") e o modelo REAL fica gravado em clips.model (é dele que o pollFal lê o resultado).
import { CLIP_ENGINES, clipPhotoAspectLimited, type ClipEngineKey, type ClipRequestInput } from './clipCatalog'
import { clipCreditCost, clipTemplateCreditCost } from './clipPricing'
import { clipMeasurementVersion } from './clipMeasurement'

/** Interruptor dos efeitos. false = só as contas da casa veem a galeria (o fundador liga). */
export const CLIP_EFFECTS_PUBLIC = true // fundador 05/10: ligar tudo

export type ClipEffectKey =
  | 'bring_to_life'
  | 'product_360'
  | 'zoom_out_earth'
  | 'cinematic_slowmo'
  | 'restore_old_photo'
  | 'cartoon_3d'
  | 'color_burst'
  | 'storm_behind'
  | 'melt'
  | 'secret_cake'
  | 'wings' // KINEO-EFEITOS-NOVOS-2026-10-13
  | 'dollar_rain' // KINEO-EFEITOS-NOVOS-2026-10-13
  | 'muscle_surge' // KINEO-EFEITOS-NOVOS-2026-10-13
  | 'witch' // KINEO-HALLOWEEN-FX-2910
  | 'zombie' // KINEO-HALLOWEEN-FX-2910
  | 'dust_away' // KINEO-EFEITOS-HYPE-2910
  | 'figurine_3d' // KINEO-EFEITOS-HYPE-2910
  | 'snow_globe' // KINEO-EFEITOS-NATAL-PETS-2910
  | 'santa_cartoon' // KINEO-EFEITOS-NATAL-PETS-2910
  | 'giant_product' // KINEO-EFEITOS-NATAL-PETS-2910
  | 'pet_xmas_angel' // KINEO-EFEITOS-NATAL-PETS-2910
  | 'pet_xmas_tree' // KINEO-EFEITOS-NATAL-PETS-2910
  | 'pet_lion' // KINEO-EFEITOS-NATAL-PETS-2910
  | 'pet_bee' // KINEO-EFEITOS-NATAL-PETS-2910
  | 'catrina' // KINEO-DIA-DE-MUERTOS-3110
  | 'catrina_pet' // KINEO-DIA-DE-MUERTOS-3110
  | 'werewolf' // KINEO-LOBISOMEM-3110
  | 'hug' // KINEO-ABRACO-BEIJO-3110
  | 'kiss' // KINEO-ABRACO-BEIJO-3110

/**
 * KINEO-EFEITOS-NOVOS-2026-10-13 — efeito PRONTO de um modelo do fornecedor (sem prompt). Tudo fixo no catálogo: o navegador
 * nunca escolhe modelo nem entrada; a foto (já conferida como da conta) é o único valor de fora.
 */
export interface ClipEffectTemplate {
  /** Endpoint da fal (um de CLIP_TEMPLATE_MODELS). */
  model: string
  /** Entrada exata do schema da fal; recebe SÓ a foto. */
  input: (photoUrl: string) => Record<string, unknown>
  /** Custo fal do clipe em US$ (base do preço: piso de 50% de margem e mínimo de 5 cr — clipTemplateCreditCost). */
  usd: number
  /** Selo honesto: o motor REAL que faz o clipe. */
  label: string
}

/** KINEO-EFEITOS-NOVOS-2026-10-13 — os únicos endpoints de efeito-modelo (schemas OpenAPI da fal lidos em 13/10). */
export const CLIP_TEMPLATE_KLING16 = 'fal-ai/kling-video/v1.6/standard/effects'
export const CLIP_TEMPLATE_PIXVERSE55 = 'fal-ai/pixverse/v5.5/effects'
export const CLIP_TEMPLATE_MODELS: readonly string[] = [CLIP_TEMPLATE_KLING16, CLIP_TEMPLATE_PIXVERSE55]

/** Prompt-sentinela gravado na linha de um efeito-modelo (o modelo não recebe prompt; a linha precisa voltar ao efeito). */
export function clipTemplatePrompt(key: ClipEffectKey): string {
  return `[effect:${key}]`
}

export interface ClipEffectPreview {
  video: string
  poster?: string
  /** O que a prévia é de verdade (selo honesto na galeria). */
  note: string
}

export interface ClipEffect {
  key: ClipEffectKey
  /** Rótulo da galeria (inglês; a tela traduz pelo dicionário). */
  title: string
  /** Uma linha: o que acontece com a foto. */
  sub: string
  engine: ClipEngineKey
  seconds: number
  /** Prompt fixo enviado com a foto (inglês, sem marca, sem pessoa famosa nomeada). */
  prompt: string
  /** Ideia sugerida para o upsell "Transformar em filme narrado" (o Studio abre com ela). */
  filmIdea: string
  /** O efeito pede rosto/pessoa na foto? (só para a dica da tela; a moderação é a de sempre). */
  person: boolean
  preview: ClipEffectPreview | null
  /** KINEO-EFEITOS-NOVOS-2026-10-13 — presente = efeito pronto do modelo (o `prompt` é só o sentinela da linha). */
  template?: ClipEffectTemplate
  /** KINEO-ABRACO-BEIJO-3110 — o efeito pede DUAS fotos (uma de cada pessoa): a tela junta as duas lado a lado numa foto só antes de enviar. */
  pair?: boolean
}

const NO_TEXT = 'No text, no captions, no logos, no watermark.'

const EFFECT_HISTORY: readonly ClipEffect[] = [
  {
    key: 'bring_to_life',
    title: 'Bring your photo to life',
    sub: 'Natural breathing, a soft smile and a gentle head turn.',
    engine: 'seedance',
    seconds: 5,
    prompt: `The person in the photo comes to life: natural breathing, a soft genuine smile, blinking, a gentle head turn toward the camera, hair moving slightly. Keep the exact face, outfit and background. Subtle handheld camera. ${NO_TEXT}`,
    filmIdea: 'The story behind this photo — who this person is and the moment it was taken',
    person: true,
    // KINEO-HOME-CLIPES-EM-CIMA-2026-10-05 (2ª rodada): prévia FEITA COM ESTE EFEITO a partir de uma foto gerada (clipe c442034c)
    preview: { video: '/previews/efeito-bring_to_life.mp4', poster: '/posters/efeito-bring_to_life.webp', note: 'Made with this effect from an AI-generated photo (Seedance 1.5)' },
  },
  {
    key: 'product_360',
    title: 'Product turning 360°',
    sub: 'Your product spins on a clean studio turntable.',
    engine: 'kling',
    seconds: 5,
    prompt: `The product from the photo rotates a full 360 degrees on a turntable in a clean studio, soft key light, glossy reflections, smooth constant speed, product perfectly centered and unchanged in shape and color. ${NO_TEXT}`,
    filmIdea: 'Why this product is different — a 60-second ad that shows what it does',
    person: false,
    // KINEO-HOME-CLIPES-EM-CIMA-2026-10-05 — a prévia antiga eram os 3 anúncios da garrafa (promo-ads-3var-1): nada girava.
    // Agora é um clipe FEITO COM ESTE EFEITO (pedido effect=product_360) a partir de uma foto de produto gerada. 05/10, 3ª rodada
    // (fundador: "estão bem ruins"): o tênis branco em fundo cinza (e6925ca9) virou tênis azul elétrico em fundo azul-violeta,
    // grande no quadro (clipe 3e70de18) — o efeito é o mesmo; o que melhorou foi a foto de partida.
    preview: { video: '/previews/efeito-product_360.mp4', poster: '/posters/efeito-product_360.webp', note: 'Made with this effect from an AI-generated product photo (Kling 2.5)' },
  },
  {
    key: 'zoom_out_earth',
    title: 'Zoom out to planet Earth',
    sub: 'From your photo straight up to space in one move.',
    engine: 'kling',
    seconds: 5,
    prompt: `Start exactly on the photo, then the camera pulls straight up and away in one continuous accelerating move: rooftops, the city, the coastline, clouds, until the whole planet Earth is visible from space. ${NO_TEXT}`,
    filmIdea: 'This place seen from above — what makes it special, told in 60 seconds',
    person: false,
    preview: { video: '/previews/efeito-zoom_out_earth.mp4', poster: '/posters/efeito-zoom_out_earth.webp', note: 'Made with this effect from an AI-generated photo (Kling 2.5)' }, // KINEO-PREVIAS-EFEITOS-2026-10-05
  },
  {
    key: 'cinematic_slowmo',
    title: 'Cinematic slow motion',
    sub: 'Your moment in dramatic movie slow motion.',
    engine: 'kling',
    seconds: 5,
    prompt: `Turn the photo into a dramatic cinematic slow-motion shot: everything moves at 120 fps slow motion, dust and light particles floating, shallow depth of field, gentle dolly-in, movie color grade. Keep the scene and people unchanged. ${NO_TEXT}`,
    filmIdea: 'The moment in this photo as an epic 60-second story',
    person: true,
    // KINEO-HOME-CLIPES-EM-CIMA-2026-10-05 (2ª rodada): prévia FEITA COM ESTE EFEITO a partir de uma foto gerada (clipe 25d560b0)
    preview: { video: '/previews/efeito-cinematic_slowmo.mp4', poster: '/posters/efeito-cinematic_slowmo.webp', note: 'Made with this effect from an AI-generated photo (Kling 2.5)' },
  },
  {
    key: 'restore_old_photo',
    title: 'Restore and animate an old photo',
    sub: 'An old photo, sharpened and gently brought to life.',
    engine: 'seedance',
    seconds: 5,
    prompt: `Restore the old photograph: sharper detail, cleaned scratches, natural color, then animate it gently — subtle breathing, a slight smile, blinking, light camera push-in. Keep every face exactly as it is. ${NO_TEXT}`,
    filmIdea: 'The story of the people in this old photo and the year it was taken',
    person: true,
    preview: { video: '/previews/efeito-restore_old_photo.mp4', poster: '/posters/efeito-restore_old_photo.webp', note: 'Made with this effect from an AI-generated photo (Seedance 1.5)' }, // KINEO-PREVIAS-EFEITOS-2026-10-05
  },
  // KINEO-PREVIAS-EFEITOS-2026-10-05 — "Turn into a 3D cartoon" SAIU da galeria: testado em Seedance 1.5 e Kling 2.5 a partir
  // de foto, o motor de vídeo preserva o rosto real e só anima (a pessoa acena, não vira desenho). Volta quando houver
  // uma etapa de estilização da foto (ex.: edição de imagem para 3D) ANTES do vídeo.
  {
    key: 'color_burst',
    title: 'Color and particle burst',
    sub: 'An explosion of color and light around your subject.',
    engine: 'kling',
    seconds: 5,
    prompt: `A vivid burst of colored powder and glowing particles explodes around the subject of the photo in slow motion, colors swirling in the air, cinematic backlight, subject stays sharp and unchanged. ${NO_TEXT}`,
    filmIdea: 'A celebration in 60 seconds — the story behind this moment',
    person: false,
    preview: { video: '/previews/efeito-color_burst.mp4', poster: '/posters/efeito-color_burst.webp', note: 'Made with this effect from an AI-generated photo (Kling 2.5)' }, // KINEO-PREVIAS-EFEITOS-2026-10-05
  },
  {
    key: 'storm_behind',
    title: 'Storm in the background',
    sub: 'Lightning and rolling clouds behind your photo.',
    engine: 'kling',
    seconds: 5,
    prompt: `Keep the foreground subject exactly as in the photo while a dramatic storm builds behind: dark rolling clouds, lightning strikes on the horizon, wind moving hair and clothes, cinematic lighting flashes. ${NO_TEXT}`,
    filmIdea: 'The night the storm came — a 60-second dramatic story',
    person: false,
    // KINEO-HOME-CLIPES-EM-CIMA-2026-10-05 — a prévia de antes de 05/10 (4b12925e-avalanche.mp4) era um mar calmo visto de
    // cima, sem tempestade nenhuma: vitrine mentindo. KINEO-HOME-CLIPES-EM-CIMA-2026-10-05 (2ª rodada): prévia FEITA COM ESTE EFEITO a partir de uma foto gerada (clipe 8d9a0bde): a
    // pessoa em primeiro plano e os raios caindo no horizonte atrás dela — exatamente o que o efeito promete.
    preview: { video: '/previews/efeito-storm_behind.mp4', poster: '/posters/efeito-storm_behind.webp', note: 'Made with this effect from an AI-generated photo (Kling 2.5)' },
  },
  // KINEO-HOME-CLIPES-EM-CIMA-2026-10-05 (2ª rodada) — efeito "absurdo", do tipo que viraliza nas redes (referência de
  // mercado: os efeitos de transformar objeto do Pika). Testado ANTES de entrar no Kling 2.5. A 1ª versão do prompt dizia
  // "in the hot sun" e o despertador virou uma gosma laranja com cara de fogo (afe09bce; fundador: "o negócio queimando");
  // sem o sol, o objeto amolece, escorre e desaba numa poça NAS PRÓPRIAS CORES: cubo colorido (f54df122) e despertador azul
  // pastel (53226855, a prévia). Para objeto, não pessoa.
  {
    key: 'melt',
    title: 'Melt it',
    sub: 'It melts like ice cream in the sun.',
    engine: 'kling',
    seconds: 5,
    prompt: `The main object in the photo slowly melts like ice cream: it softens, sags and drips until it collapses completely into a glossy puddle, keeping its original colors. Background and lighting unchanged, static camera. ${NO_TEXT}`,
    filmIdea: 'The day everything melted — a 60-second story',
    person: false,
    preview: { video: '/previews/efeito-melt.mp4', poster: '/posters/efeito-melt.webp', note: 'Made with this effect from an AI-generated photo (Kling 2.5)' },
  },
  // KINEO-HOME-CLIPES-EM-CIMA-2026-10-05 (2ª rodada) — o meme "isso é um bolo?". Testado ANTES de entrar no Kling 2.5: numa
  // maçã o motor mostrou maçã por dentro (comida puxa o recheio real — clipe 58823c31, reprovado); num tênis de foto gerada,
  // a faca corta e as metades abrem em bolo de verdade (clipe 2e25e135, aprovado); na 3ª rodada a prévia passou a ser uma
  // bolsa rosa em bancada de mármore (528beb01), mais bonita na vitrine. Funciona melhor com OBJETO que não é
  // comida. ("Inflate it" também foi testado em 05/10 — Kling e Seedance — e NÃO entrou: o motor faz um balão em volta
  // do objeto em vez de inflar o próprio objeto.)
  {
    key: 'secret_cake',
    title: 'Secretly a cake',
    sub: 'A knife slices through — it was cake all along.',
    engine: 'kling',
    seconds: 5,
    prompt: `A kitchen knife cuts the object in the photo cleanly in half from top to bottom; the two halves slide apart and reveal that the whole inside is cake: layers of vanilla sponge and white frosting that follow the exact outer shape. The outside keeps exactly the same look and colors. Static camera, soft daylight. ${NO_TEXT}`,
    filmIdea: 'The secret behind this object — a 60-second story',
    person: false,
    preview: { video: '/previews/efeito-secret_cake.mp4', poster: '/posters/efeito-secret_cake.webp', note: 'Made with this effect from an AI-generated product photo (Kling 2.5)' },
  },
  // KINEO-EFEITOS-NOVOS-2026-10-13 — os 3 efeitos virais de pessoa aprovados pelo fundador depois do render real (13/10, "tudo
  // sim"). Entrada IGUAL à da sonda que fez os renders aprovados (app/api/admin/effect-probe fx_wings/fx_dollar_rain/fx_muscle).
  // Enums conferidos no OpenAPI da fal em 13/10: no Kling 1.6 STANDARD só existe 'dollar_rain_pro' (não 'dollar_rain'); o
  // 'Muscle Surge' só existe na PixVerse v5.5. Prévias = os próprios renders aprovados, aliviados (720×1280, mudos, faststart).
  // Halloween NÃO entrou: o vampire_transform saiu demônio de fogo (fundador: sem fogo) — witch/zombie seguem na sonda.
  {
    key: 'wings',
    title: 'Angel wings',
    sub: 'Pure white wings unfold behind you.',
    engine: 'kling',
    seconds: 5,
    prompt: clipTemplatePrompt('wings'),
    filmIdea: 'The day this person got wings — a 60-second story',
    person: true,
    preview: { video: '/previews/efeito-wings.mp4', poster: '/posters/efeito-wings.webp', note: 'Made with this effect from an AI-generated photo (Kling 1.6)' },
    template: {
      model: CLIP_TEMPLATE_KLING16,
      input: (photoUrl) => ({ effect_scene: 'pure_white_wings', input_image_urls: [photoUrl], duration: '5' }),
      usd: 0.28,
      label: 'Kling 1.6',
    },
  },
  {
    key: 'dollar_rain',
    title: 'Dollar rain',
    sub: 'Dollar bills rain down all around you.',
    engine: 'kling',
    seconds: 5,
    prompt: clipTemplatePrompt('dollar_rain'),
    filmIdea: 'How this person got rich overnight — a 60-second story',
    person: true,
    preview: { video: '/previews/efeito-dollar_rain.mp4', poster: '/posters/efeito-dollar_rain.webp', note: 'Made with this effect from an AI-generated photo (Kling 1.6)' },
    template: {
      model: CLIP_TEMPLATE_KLING16,
      input: (photoUrl) => ({ effect_scene: 'dollar_rain_pro', input_image_urls: [photoUrl], duration: '5' }),
      usd: 0.28,
      label: 'Kling 1.6',
    },
  },
  {
    key: 'muscle_surge',
    title: 'Muscle surge',
    sub: 'You bulk up into a superhero body in seconds.',
    engine: 'kling',
    seconds: 5,
    prompt: clipTemplatePrompt('muscle_surge'),
    filmIdea: 'The transformation — a 60-second story of becoming unstoppable',
    person: true,
    preview: { video: '/previews/efeito-muscle_surge.mp4', poster: '/posters/efeito-muscle_surge.webp', note: 'Made with this effect from an AI-generated photo (PixVerse 5.5)' },
    template: {
      model: CLIP_TEMPLATE_PIXVERSE55,
      input: (photoUrl) => ({ effect: 'Muscle Surge', image_url: photoUrl, resolution: '720p', duration: '5' }),
      usd: 0.2,
      label: 'PixVerse 5.5',
    },
  },
  // KINEO-HALLOWEEN-FX-2910 — pacote de Halloween (fundador 29/10, "A"): 2 transformações prontas do Kling 1.6 (enum do OpenAPI
  // da fal), testadas pela sonda fx_witch/fx_zombie a partir de uma foto gerada antes de entrar (vampire_transform saiu como
  // demônio com chifres e fogo — nome não bate com o resultado, ficou de fora). Mesmo endpoint,
  // mesmo preço (US$ 0,28) e mesmo caminho de dinheiro dos efeitos-modelo de 13/10.
  {
    key: 'witch',
    title: 'Witch transformation',
    sub: 'Your photo turns into a witch — hat, cloak and a spell.',
    engine: 'kling',
    seconds: 5,
    prompt: clipTemplatePrompt('witch'),
    filmIdea: 'The night this person became a witch — a 60-second Halloween story',
    person: true,
    preview: { video: '/previews/efeito-witch.mp4', poster: '/posters/efeito-witch.webp', note: 'Made with this effect from an AI-generated photo (Kling 1.6)' },
    template: {
      model: CLIP_TEMPLATE_KLING16,
      input: (photoUrl) => ({ effect_scene: 'witch_transform', input_image_urls: [photoUrl], duration: '5' }),
      usd: 0.28,
      label: 'Kling 1.6',
    },
  },
  {
    key: 'zombie',
    title: 'Zombie transformation',
    sub: 'You slowly turn into a zombie, right in your photo.',
    engine: 'kling',
    seconds: 5,
    prompt: clipTemplatePrompt('zombie'),
    filmIdea: 'The night the town turned — a 60-second zombie story',
    person: true,
    preview: { video: '/previews/efeito-zombie.mp4', poster: '/posters/efeito-zombie.webp', note: 'Made with this effect from an AI-generated photo (Kling 1.6)' },
    template: {
      model: CLIP_TEMPLATE_KLING16,
      input: (photoUrl) => ({ effect_scene: 'zombie_transform', input_image_urls: [photoUrl], duration: '5' }),
      usd: 0.28,
      label: 'Kling 1.6',
    },
  },
  // KINEO-EFEITOS-HYPE-2910 — efeitos em alta (fundador 29/10): testados pela sonda fx_dust_me_away / fx_figurine com foto gerada.
  // Reprovados no mesmo teste: Liquid Metal (bloqueio de conteúdo da fal), Mint in Box (logo PixVerse na caixa), Baby Face (vira
  // adolescente), dança Subject 3 (mãos cortadas no quadro com foto da cintura para cima).
  {
    key: 'dust_away',
    title: 'Turn to dust',
    sub: 'You crumble into dust and blow away, the snap effect.',
    engine: 'kling',
    seconds: 5,
    prompt: clipTemplatePrompt('dust_away'),
    filmIdea: 'The day this person vanished — a 60-second mystery',
    person: true,
    preview: { video: '/previews/efeito-dust_away.mp4', poster: '/posters/efeito-dust_away.webp', note: 'Made with this effect from an AI-generated photo (PixVerse 5.5)' },
    template: {
      model: CLIP_TEMPLATE_PIXVERSE55,
      input: (photoUrl) => ({ effect: 'Dust Me Away', image_url: photoUrl, resolution: '720p', duration: '5' }),
      usd: 0.2,
      label: 'PixVerse 5.5',
    },
  },
  {
    key: 'figurine_3d',
    title: '3D figurine of you',
    sub: 'You become a collectible 3D figurine, boxed on a desk.',
    engine: 'kling',
    seconds: 5,
    prompt: clipTemplatePrompt('figurine_3d'),
    filmIdea: 'How this person became a collectible toy — a 60-second story',
    person: true,
    preview: { video: '/previews/efeito-figurine_3d.mp4', poster: '/posters/efeito-figurine_3d.webp', note: 'Made with this effect from an AI-generated photo (PixVerse 5.5)' },
    template: {
      model: CLIP_TEMPLATE_PIXVERSE55,
      input: (photoUrl) => ({ effect: '3D Figurine Factory', image_url: photoUrl, resolution: '720p', duration: '5' }),
      usd: 0.2,
      label: 'PixVerse 5.5',
    },
  },
  // KINEO-EFEITOS-NATAL-PETS-2910 — fundador 29/10 ("A"): testados pela sonda (fx_snow_globe, fx_santa_pic, fx_giant_product,
  // fx_pet_xmas_outfit, fx_pet_xmas_tree, fx_pet_lion, fx_pet_bee) com foto gerada, aprovados no quadro a quadro. Reprovados no
  // mesmo teste: Grinch e Cat Christmas Box (personagem/obra de terceiros), Package Explosion (o produto vira outro), Starlight
  // Gift Box, Billboard e 3D Naked-Eye (quase nada acontece), Pet Editorial (sai em 560 px).
  {
    key: 'snow_globe',
    title: 'Snow globe of you',
    sub: 'You shrink into a snow globe with falling snow.',
    engine: 'kling',
    seconds: 5,
    prompt: clipTemplatePrompt('snow_globe'),
    filmIdea: 'The night this person woke up inside a snow globe — a 60-second Christmas story',
    person: true,
    preview: { video: '/previews/efeito-snow_globe.mp4', poster: '/posters/efeito-snow_globe.webp', note: 'Made with this effect from an AI-generated photo (PixVerse 5.5)' },
    template: {
      model: CLIP_TEMPLATE_PIXVERSE55,
      input: (photoUrl) => ({ effect: 'Snow Globe Maker', image_url: photoUrl, resolution: '720p', duration: '5' }),
      usd: 0.2,
      label: 'PixVerse 5.5',
    },
  },
  {
    key: 'santa_cartoon',
    title: 'Christmas cartoon of you',
    sub: 'Your photo becomes a festive cartoon with a Santa hat.',
    engine: 'kling',
    seconds: 5,
    prompt: clipTemplatePrompt('santa_cartoon'),
    filmIdea: 'The Christmas this person turned into a cartoon — a 60-second holiday story',
    person: true,
    preview: { video: '/previews/efeito-santa_cartoon.mp4', poster: '/posters/efeito-santa_cartoon.webp', note: 'Made with this effect from an AI-generated photo (Kling 1.6)' },
    template: {
      model: CLIP_TEMPLATE_KLING16,
      input: (photoUrl) => ({ effect_scene: 'my_santa_pic', input_image_urls: [photoUrl], duration: '5' }),
      usd: 0.28,
      label: 'Kling 1.6',
    },
  },
  {
    key: 'giant_product',
    title: 'Giant product in the city',
    sub: 'Your product towers over a city street like a monument.',
    engine: 'kling',
    seconds: 5,
    prompt: clipTemplatePrompt('giant_product'),
    filmIdea: 'The day this product took over the city — a 60-second ad film',
    person: false,
    preview: { video: '/previews/efeito-giant_product.mp4', poster: '/posters/efeito-giant_product.webp', note: 'Made with this effect from an AI-generated photo (PixVerse 5.5)' },
    template: {
      model: CLIP_TEMPLATE_PIXVERSE55,
      input: (photoUrl) => ({ effect: 'Giant Product', image_url: photoUrl, resolution: '720p', duration: '5' }),
      usd: 0.2,
      label: 'PixVerse 5.5',
    },
  },
  {
    key: 'pet_xmas_angel',
    title: 'Pet Christmas angel',
    sub: 'Your pet gets wings, a magic wand and a Santa hat.',
    engine: 'kling',
    seconds: 5,
    prompt: clipTemplatePrompt('pet_xmas_angel'),
    filmIdea: 'The Christmas angel who lives in our house — a 60-second pet story',
    person: false,
    preview: { video: '/previews/efeito-pet_xmas_angel.mp4', poster: '/posters/efeito-pet_xmas_angel.webp', note: 'Made with this effect from an AI-generated photo (PixVerse 5.5)' },
    template: {
      model: CLIP_TEMPLATE_PIXVERSE55,
      input: (photoUrl) => ({ effect: 'Pet Christmas Outfit', image_url: photoUrl, resolution: '720p', duration: '5' }),
      usd: 0.2,
      label: 'PixVerse 5.5',
    },
  },
  {
    key: 'pet_xmas_tree',
    title: 'Pet Christmas tree',
    sub: 'Your pet turns into a glowing Christmas tree.',
    engine: 'kling',
    seconds: 5,
    prompt: clipTemplatePrompt('pet_xmas_tree'),
    filmIdea: 'The pet who became the family Christmas tree — a 60-second holiday story',
    person: false,
    preview: { video: '/previews/efeito-pet_xmas_tree.mp4', poster: '/posters/efeito-pet_xmas_tree.webp', note: 'Made with this effect from an AI-generated photo (PixVerse 5.5)' },
    template: {
      model: CLIP_TEMPLATE_PIXVERSE55,
      input: (photoUrl) => ({ effect: 'Pet Christmas Tree', image_url: photoUrl, resolution: '720p', duration: '5' }),
      usd: 0.2,
      label: 'PixVerse 5.5',
    },
  },
  {
    key: 'pet_lion',
    title: 'Pet meets a lion',
    sub: 'A lion walks in and cuddles your pet.',
    engine: 'kling',
    seconds: 5,
    prompt: clipTemplatePrompt('pet_lion'),
    filmIdea: 'The day a lion became my pet\'s best friend — a 60-second story',
    person: false,
    preview: { video: '/previews/efeito-pet_lion.mp4', poster: '/posters/efeito-pet_lion.webp', note: 'Made with this effect from an AI-generated photo (Kling 1.6)' },
    template: {
      model: CLIP_TEMPLATE_KLING16,
      input: (photoUrl) => ({ effect_scene: 'pet_lion_pro', input_image_urls: [photoUrl], duration: '5' }),
      usd: 0.28,
      label: 'Kling 1.6',
    },
  },
  {
    key: 'pet_bee',
    title: 'Pet becomes a bee',
    sub: 'Your pet gets bee stripes and wings and starts to fly.',
    engine: 'kling',
    seconds: 5,
    prompt: clipTemplatePrompt('pet_bee'),
    filmIdea: 'The pet who learned to fly like a bee — a 60-second story',
    person: false,
    preview: { video: '/previews/efeito-pet_bee.mp4', poster: '/posters/efeito-pet_bee.webp', note: 'Made with this effect from an AI-generated photo (Kling 1.6)' },
    template: {
      model: CLIP_TEMPLATE_KLING16,
      input: (photoUrl) => ({ effect_scene: 'pet_bee_pro', input_image_urls: [photoUrl], duration: '5' }),
      usd: 0.28,
      label: 'Kling 1.6',
    },
  },
  // KINEO-DIA-DE-MUERTOS-3110 — fundador 30/10 ("sim, sim e sim"): Día de Muertos (1º e 2/11) era a tendência da semana no
  // TikTok/Reels (Catrina em pessoa e em pet) e nenhum modelo pronto da fal tem esse efeito — então é prompt no Kling 2.5 (o
  // mesmo caminho do Storm). Testado em 30/10 com foto gerada (clipes 2bb5b28a e ab1175b7) e aprovado quadro a quadro: pintura
  // de Catrina nítida, coroa de cravos, velas e papel picado; o pet mantém raça e pose. "Not scary" no texto: é festa, não terror.
  {
    key: 'catrina',
    title: 'Day of the Dead Catrina',
    sub: 'Catrina face paint and a marigold crown bloom on your photo.',
    engine: 'kling',
    seconds: 5,
    prompt: `Keep the same person, face, hair and pose from the photo. Day of the Dead transformation: elegant La Catrina face paint appears softly on their face — white base, dark painted eye circles, colorful flower and swirl details on cheeks and forehead — and a crown of orange marigolds and red roses blooms in their hair. Warm candlelight, marigold petals drifting through the air, glowing papel picado banners behind. They smile gently and look into the camera. Festive and beautiful, not scary. ${NO_TEXT}`,
    filmIdea: 'The night of the Day of the Dead, when the marigolds lit the way home — a 60-second story',
    person: true,
    preview: { video: '/previews/efeito-catrina.mp4', poster: '/posters/efeito-catrina.webp', note: 'Made with this effect from an AI-generated photo (Kling 2.5)' },
  },
  {
    key: 'catrina_pet',
    title: 'Day of the Dead pet',
    sub: 'Your pet gets a marigold crown, candles and festive face paint.',
    engine: 'kling',
    seconds: 5,
    prompt: `Keep the same animal from the photo, same breed, fur and pose. Day of the Dead celebration: a crown of orange marigolds settles on the pet's head and delicate colorful sugar-skull flower patterns appear painted on the fur of its face. Candles glow around it, marigold petals drift down, colorful papel picado banners hang behind. The pet wags happily and looks at the camera. Festive and cute, not scary. ${NO_TEXT}`,
    filmIdea: 'The pet who guided the family home on the Day of the Dead — a 60-second story',
    person: false,
    preview: { video: '/previews/efeito-catrina_pet.mp4', poster: '/posters/efeito-catrina_pet.webp', note: 'Made with this effect from an AI-generated photo (Kling 2.5)' },
  },
  // KINEO-LOBISOMEM-3110 — fundador 30/10 ("lobisomem entra também"): tendência de outubro, modelo pronto da PixVerse 5.5
  // ('Werewolf Rage', enum do OpenAPI da fal). Testado pela sonda fx_werewolf com foto gerada (ruiva no alpendre) e aprovado quadro
  // a quadro: vira lobisomem de verdade, sem fogo e sem chifre (o defeito que tirou o vampiro em 13/10 e 29/10).
  {
    key: 'werewolf',
    title: 'Werewolf transformation',
    sub: 'You turn into a werewolf — fur, fangs and glowing eyes.',
    engine: 'kling',
    seconds: 5,
    prompt: clipTemplatePrompt('werewolf'),
    filmIdea: 'The full moon night this person became a werewolf — a 60-second story',
    person: true,
    preview: { video: '/previews/efeito-werewolf.mp4', poster: '/posters/efeito-werewolf.webp', note: 'Made with this effect from an AI-generated photo (PixVerse 5.5)' },
    template: {
      model: CLIP_TEMPLATE_PIXVERSE55,
      input: (photoUrl) => ({ effect: 'Werewolf Rage', image_url: photoUrl, resolution: '720p', duration: '5' }),
      usd: 0.2,
      label: 'PixVerse 5.5',
    },
  },
  // KINEO-ABRACO-BEIJO-3110 — fundador 30/10 ("fazer hoje"): Abraço e Beijo com DUAS pessoas, os efeitos de casal mais usados do mercado o
  // ano todo. Na fal, o Hug/Kiss da PixVerse 5.5 recebe UMA foto (o 'Hug Together' multi-imagem a fal recusa) — então a tela do /clips
  // pede 2 fotos e junta as duas lado a lado (9:16, metade cada) antes de subir. Testado em 30/10: foto de casal (Hug e Kiss) e DUAS
  // fotos separadas juntadas no navegador (Hug) — as duas pessoas se viram e se abraçam; aprovado quadro a quadro.
  {
    key: 'hug',
    title: 'Hug',
    sub: 'Two photos, one warm hug — add a photo of each person.',
    engine: 'kling',
    seconds: 5,
    prompt: clipTemplatePrompt('hug'),
    filmIdea: 'The day two people finally met again — a 60-second story',
    person: true,
    pair: true,
    preview: { video: '/previews/efeito-hug.mp4', poster: '/posters/efeito-hug.webp', note: 'Made with this effect from two separate AI-generated photos (PixVerse 5.5)' },
    template: {
      model: CLIP_TEMPLATE_PIXVERSE55,
      input: (photoUrl) => ({ effect: 'Hug', image_url: photoUrl, resolution: '720p', duration: '5' }),
      usd: 0.2,
      label: 'PixVerse 5.5',
    },
  },
  {
    key: 'kiss',
    title: 'Kiss',
    sub: 'Two people share a kiss — add a photo of each person.',
    engine: 'kling',
    seconds: 5,
    prompt: clipTemplatePrompt('kiss'),
    filmIdea: 'A love story told in 60 seconds',
    person: true,
    pair: true,
    preview: { video: '/previews/efeito-kiss.mp4', poster: '/posters/efeito-kiss.webp', note: 'Made with this effect from an AI-generated photo (PixVerse 5.5)' },
    template: {
      model: CLIP_TEMPLATE_PIXVERSE55,
      input: (photoUrl) => ({ effect: 'Kiss', image_url: photoUrl, resolution: '720p', duration: '5' }),
      usd: 0.2,
      label: 'PixVerse 5.5',
    },
  },
]

// The old Seedance clip key dispatches to retired H3 Turbo. Keep its rows
// readable for settlement and its prompts available to the separate Animate tool.
export const CLIP_EFFECTS: readonly ClipEffect[] = EFFECT_HISTORY.filter(effect => effect.engine !== 'seedance')
/** Old public addresses only. Historic prompts remain readable by Animate. */
export function retiredClipEffectDestination(slug: string): '/ai-photo-to-video' | '/recreate' | null {
  const effect = EFFECT_HISTORY.find(e => e.key.replaceAll('_', '-') === slug)
  if (!effect || CLIP_EFFECTS.includes(effect)) return null
  return effect.key === 'restore_old_photo' || effect.key === 'bring_to_life' ? '/ai-photo-to-video' : '/recreate'
}

export function clipEffectByKey(key: unknown): ClipEffect | null {
  return EFFECT_HISTORY.find((e) => e.key === key) ?? null
}

/** A galeria aparece para esta conta? Público depois do "vai"; antes, só a casa. */
export function clipEffectsVisible(isInternal: boolean, publicFlag: boolean = CLIP_EFFECTS_PUBLIC): boolean {
  return publicFlag === true || isInternal === true
}

/**
 * O upsell para o produto 2: o Studio abre com a ideia sugerida do efeito (o Studio novo lê ?prompt=&engine=&duration=&
 * intent_campaign=; NADA dispara sozinho — a pessoa aperta Gerar).
 * KINEO-CLIP-EFEITOS-2026-10-05 — a foto NÃO viaja: o Studio (app/(dashboard)/studio/StudioClient.tsx) não lê nenhum
 * parâmetro de imagem de referência, então o `ref_image` saiu do link (era peso morto e expunha a URL da foto no
 * histórico/referrer). O argumento `args.photoUrl` fica na assinatura para os chamadores não quebrarem no dia em que o
 * Studio passar a ler a foto — pendência da sessão dona do Studio.
 */
export function clipEffectFilmHref(effect: ClipEffect, _args?: { photoUrl?: string | null }): string {
  const q = new URLSearchParams({ prompt: effect.filmIdea, engine: 'seedance', duration: '60', intent_campaign: `clip_effect_${effect.key}` })
  return `/studio?${q.toString()}`
}

// ─── KINEO-CLIP-EFEITOS-2026-10-05 — servidor, preço, eventos ───────────────
/** Eventos do efeito — todos escritos SÓ pelo servidor (estão em SERVER_ONLY_EVENTS de app/api/events/route.ts). */
export const CLIP_EFFECT_EVENTS = ['clip_effect_chosen', 'clip_effect_ready', 'clip_effect_film_upsell_clicked'] as const

/**
 * Créditos do clipe de um efeito = o preço do clipe de sempre (lib/clips/clipPricing.ts), com a MESMA chamada que o
 * submitClip faz na hora do débito (efeito é sempre com foto → withImage=true; hoje a fal cobra igual com e sem foto).
 */
export function clipEffectCredits(effect: ClipEffect): number {
  // KINEO-EFEITOS-NOVOS-2026-10-13 — efeito-modelo: o custo é o do endpoint dele (não o do motor do trilho), com a MESMA régua
  // de piso (50% de margem no crédito do Studio, mínimo de 5 cr). Os efeitos de prompt seguem na linha de baixo, intocada.
  if (effect.template) return clipTemplateCreditCost(effect.template.usd)
  return clipCreditCost(effect.engine, effect.seconds, true)
}

/** KINEO-EFEITOS-NOVOS-2026-10-13 — selo honesto do efeito: o modelo real do efeito-modelo, senão o motor do catálogo. */
export function clipEffectEngineLabel(effect: Pick<ClipEffect, 'key' | 'engine'>): string {
  const own = clipEffectByKey(effect.key)
  return own?.template?.label ?? CLIP_ENGINES[effect.engine].label
}

/** O que a galeria recebe do GET /api/clips — sem o prompt (o navegador não precisa dele nem o manda de volta). */
export interface PublicClipEffect {
  photoAspectLimited?: boolean
  key: ClipEffectKey
  title: string
  sub: string
  engine: ClipEngineKey
  /** Selo honesto: o motor REAL que faz o clipe deste efeito. */
  engine_label: string
  seconds: number
  credits: number
  person: boolean
  preview: ClipEffectPreview | null
  /** KINEO-ABRACO-BEIJO-3110 — 2 fotos juntadas na tela. */
  pair?: boolean
}

/** Cartões da galeria, só com os motores que a conta pode apertar (a rota recusa o resto com a mesma régua). */
export function publicClipEffects(engineOk: (engine: ClipEngineKey) => boolean): PublicClipEffect[] {
  return CLIP_EFFECTS.filter((e) => engineOk(e.engine)).map((e) => ({
    key: e.key,
    title: e.title,
    sub: e.sub,
    engine: e.engine,
    engine_label: e.template ? e.template.label : CLIP_ENGINES[e.engine].label, // KINEO-EFEITOS-NOVOS-2026-10-13
    seconds: e.seconds,
    credits: clipEffectCredits(e),
    person: e.person,
    preview: e.preview,
    ...(clipPhotoAspectLimited(e.template?.model ?? CLIP_ENGINES[e.engine].i2vModel) && { photoAspectLimited: true }),
    ...(e.pair ? { pair: true } : {}), // KINEO-ABRACO-BEIJO-3110 — só nos efeitos de 2 fotos (os outros ficam byte a byte iguais)
  }))
}

/** O corpo do POST pede um efeito? (campo ausente/vazio = o clipe livre de sempre). */
export function wantsClipEffect(raw: unknown): boolean {
  return raw !== undefined && raw !== null && raw !== ''
}

export type ClipEffectResolution =
  | { ok: true; effect: ClipEffect; body: ClipRequestInput }
  | { ok: false; status: number; code: string; error: string }

/**
 * O servidor transforma `effect` (chave) + foto no pedido do clipe. A ordem é o contrato:
 *   1. interruptor (CLIP_EFFECTS_PUBLIC / conta da casa) — fora dele, 404 sem ler nada;
 *   2. chave do catálogo — desconhecida, 400;
 *   3. foto obrigatória (efeito é sempre image-to-video) — sem foto, 400;
 *   4. prompt, motor, duração e formato SAEM DO CATÁLOGO. Nada do navegador além da foto entra no pedido: `prompt`,
 *      `engine`, `seconds` e `aspect` que vierem no corpo são ignorados.
 * A posse da foto, a moderação, o saldo, o débito e o estorno continuam no submitClip, idênticos ao clipe livre.
 */
export function resolveClipEffectRequest(raw: unknown, ctx: { visible: boolean; imageUrl: unknown }): ClipEffectResolution {
  if (ctx.visible !== true) return { ok: false, status: 404, code: 'not_found', error: 'Not found.' }
  const effect = clipEffectByKey(raw)
  if (!effect || !CLIP_EFFECTS.includes(effect)) return { ok: false, status: 400, code: 'effect', error: 'Choose one of the listed effects.' }
  const imageUrl = typeof ctx.imageUrl === 'string' ? ctx.imageUrl.trim() : ''
  if (!imageUrl) return { ok: false, status: 400, code: 'effect_photo', error: 'This effect starts from your photo. Add a photo first.' }
  const body: ClipRequestInput = { engine: effect.engine, seconds: effect.seconds, aspect: null, prompt: effect.prompt, imageUrl }
  // KINEO-EFEITOS-NOVOS-2026-10-13 — só o efeito-modelo leva a chave ao submitClip (o ramo do template); os outros, idênticos.
  return { ok: true, effect, body: effect.template ? { ...body, effect: effect.key } : body }
}

/**
 * KINEO-EFEITOS-NOVOS-2026-10-13 — o ramo do efeito-modelo no submitClip. `raw` é o `effect` que SÓ o servidor põe no pedido
 * (resolveClipEffectRequest; o clipe livre da rota nunca copia esse campo do corpo). Ausente = clipe de sempre (null). Presente,
 * tem de ser um efeito-modelo do catálogo e o pedido validado tem de ser EXATAMENTE o dele (foto, trilho, duração, sentinela) —
 * senão o pedido é recusado antes de qualquer custo. Modelo e entrada saem de effect.template, nunca do pedido.
 */
export function clipTemplateForRequest(
  raw: unknown,
  req: { engine: string; mode: string; seconds: number; prompt: string; imageUrl: string | null },
): { ok: true; effect: ClipEffect | null } | { ok: false } {
  if (raw === undefined) return { ok: true, effect: null }
  const effect = clipEffectByKey(raw)
  if (!effect || !effect.template || !CLIP_TEMPLATE_MODELS.includes(effect.template.model)) return { ok: false }
  if (req.mode !== 'i2v' || !req.imageUrl || req.engine !== effect.engine || req.seconds !== effect.seconds || req.prompt !== effect.prompt) return { ok: false }
  return { ok: true, effect }
}

/**
 * Qual efeito gerou esta linha de `clips`? O prompt do efeito é fixo e só o servidor o escreve, então prompt + motor +
 * duração + foto identificam o efeito sem coluna nova na tabela. (Se o texto de um efeito mudar no catálogo, os clipes
 * antigos dele deixam de ser reconhecidos — perdem só o botão do upsell e o evento de pronto.)
 */
export function clipEffectForRow(row: { prompt: string; engine: string; seconds: number; mode: string; model?: string }): ClipEffect | null {
  if (row.mode !== 'image') return null
  // KINEO-EFEITOS-NOVOS-2026-10-13 — o efeito-modelo só é reconhecido com o modelo dele na linha (clips.model): um clipe livre
  // que copiasse o sentinela "[effect:…]" como texto foi para o motor de sempre e NÃO é o efeito.
  return EFFECT_HISTORY.find((e) => e.prompt === row.prompt && e.engine === row.engine && e.seconds === row.seconds && (!e.template || e.template.model === row.model)) ?? null
}

/** Metadata dos eventos do efeito: só a forma do pedido (sem foto, texto ou e-mail). */
export function clipEffectEventMetadata(effect: ClipEffect, clip: { id: string; credits: number }): Record<string, unknown> {
  return { effect: effect.key, engine: effect.engine, seconds: effect.seconds, credits: clip.credits, clip_id: clip.id, ...clipMeasurementVersion() }
}
