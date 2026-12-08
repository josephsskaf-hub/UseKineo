import { PUBLIC_ENGINE_EXAMPLES, type PublicEngineExample } from '@/lib/publicExamples'

type HomeExample = Omit<PublicEngineExample, 'ownershipVerifiedAt'> & {
  ownershipVerifiedAt: string
  homePreviewPath?: string
}

// Founder approved these exact twelve videos on 07 Sep 2026 after watching
// the local gallery. Engine identities came from the owner-scoped SELECT.
// Home only: keep existing /arena, /examples and ID lookups unchanged.
export const APPROVED_HOME_VIDEOS: readonly HomeExample[] = [
  { id: 'ca6c04df-6c08-48cb-b1ce-a43b1b171869', title: "Mysterious spheres in Australia", engine: 'cinematic_ai', videoPath: '/previews/curation-sep07/ca6c04df-6c08-48cb-b1ce-a43b1b171869-v.mp4', homePreviewPath: '/previews/curation-sep07/ca6c04df-6c08-48cb-b1ce-a43b1b171869-h.mp4', posterPath: '/previews/curation-sep07/ca6c04df-6c08-48cb-b1ce-a43b1b171869-h.webp', ownershipEvidence: 'founder_confirmed_owned', ownershipVerifiedAt: '2026-09-07' },
  { id: '9aacaf46-49d9-46fb-8b7e-ef7d01d77592', title: "A mystery in the night sky", engine: 'fast', videoPath: '/previews/curation-sep07/9aacaf46-49d9-46fb-8b7e-ef7d01d77592-v.mp4', homePreviewPath: '/previews/curation-sep07/9aacaf46-49d9-46fb-8b7e-ef7d01d77592-h.mp4', posterPath: '/previews/curation-sep07/9aacaf46-49d9-46fb-8b7e-ef7d01d77592-h.webp', ownershipEvidence: 'founder_confirmed_owned', ownershipVerifiedAt: '2026-09-07' },
  { id: 'f3de57b0-3486-4400-ba72-c9390774d426', title: "The Dyatlov Pass incident", engine: 'cinematic_kling', videoPath: '/previews/curation-sep07/f3de57b0-3486-4400-ba72-c9390774d426-v.mp4', homePreviewPath: '/previews/curation-sep07/f3de57b0-3486-4400-ba72-c9390774d426-h.mp4', posterPath: '/previews/curation-sep07/f3de57b0-3486-4400-ba72-c9390774d426-h.webp', ownershipEvidence: 'founder_confirmed_owned', ownershipVerifiedAt: '2026-09-07' },
  { id: 'cbd676d0-340a-4728-8a5f-439fd9dd64c5', title: "The mystery of the Mary Celeste", engine: 'cinematic_ai', videoPath: '/previews/curation-sep07/cbd676d0-340a-4728-8a5f-439fd9dd64c5-v.mp4', homePreviewPath: '/previews/curation-sep07/cbd676d0-340a-4728-8a5f-439fd9dd64c5-h.mp4', posterPath: '/previews/curation-sep07/cbd676d0-340a-4728-8a5f-439fd9dd64c5-h.webp', ownershipEvidence: 'founder_confirmed_owned', ownershipVerifiedAt: '2026-09-07' },
  { id: 'a09706da-a79f-4029-b213-69f43d6a2775', title: "Easter Island: traces in stone", engine: 'cinematic_ai', videoPath: '/previews/curation-sep07/a09706da-a79f-4029-b213-69f43d6a2775-v.mp4', homePreviewPath: '/previews/curation-sep07/a09706da-a79f-4029-b213-69f43d6a2775-h.mp4', posterPath: '/previews/curation-sep07/a09706da-a79f-4029-b213-69f43d6a2775-h.webp', ownershipEvidence: 'founder_confirmed_owned', ownershipVerifiedAt: '2026-09-07' },
  { id: '49d10f33-3877-42c1-82b8-c0b2cb881fc7', title: "Easter Island: a new perspective", engine: 'fast', videoPath: '/previews/curation-sep07/49d10f33-3877-42c1-82b8-c0b2cb881fc7-v.mp4', homePreviewPath: '/previews/curation-sep07/49d10f33-3877-42c1-82b8-c0b2cb881fc7-h.mp4', posterPath: '/previews/curation-sep07/49d10f33-3877-42c1-82b8-c0b2cb881fc7-h.webp', ownershipEvidence: 'founder_confirmed_owned', ownershipVerifiedAt: '2026-09-07' },
  { id: '0ab3e871-2c99-4f6e-9f3c-59773208b12e', title: "The Norwegian town without sunlight", engine: 'fast', videoPath: '/previews/curation-sep07/0ab3e871-2c99-4f6e-9f3c-59773208b12e-v.mp4', homePreviewPath: '/previews/curation-sep07/0ab3e871-2c99-4f6e-9f3c-59773208b12e-h.mp4', posterPath: '/previews/curation-sep07/0ab3e871-2c99-4f6e-9f3c-59773208b12e-h.webp', ownershipEvidence: 'founder_confirmed_owned', ownershipVerifiedAt: '2026-09-07' },
  { id: '7ffd064e-cb37-4a97-a207-70a202bc72b6', title: "The Voynich manuscript", engine: 'cinematic_ai', videoPath: '/previews/curation-sep07/7ffd064e-cb37-4a97-a207-70a202bc72b6-v.mp4', homePreviewPath: '/previews/curation-sep07/7ffd064e-cb37-4a97-a207-70a202bc72b6-h.mp4', posterPath: '/previews/curation-sep07/7ffd064e-cb37-4a97-a207-70a202bc72b6-h.webp', ownershipEvidence: 'founder_confirmed_owned', ownershipVerifiedAt: '2026-09-07' },
  { id: 'a66e975a-3f6c-4bf4-9510-cd15b895b58b', title: "The secret Chinese aircraft", engine: 'cinematic_omni', videoPath: '/previews/curation-sep07/a66e975a-3f6c-4bf4-9510-cd15b895b58b-v.mp4', homePreviewPath: '/previews/curation-sep07/a66e975a-3f6c-4bf4-9510-cd15b895b58b-h.mp4', posterPath: '/previews/curation-sep07/a66e975a-3f6c-4bf4-9510-cd15b895b58b-h.webp', ownershipEvidence: 'founder_confirmed_owned', ownershipVerifiedAt: '2026-09-07' },
  { id: 'cc17475a-0707-4309-aa11-ac4b85918c78', title: "The internet’s mysterious song", engine: 'cinematic_omni', videoPath: '/previews/curation-sep07/cc17475a-0707-4309-aa11-ac4b85918c78-v.mp4', homePreviewPath: '/previews/curation-sep07/cc17475a-0707-4309-aa11-ac4b85918c78-h.mp4', posterPath: '/previews/curation-sep07/cc17475a-0707-4309-aa11-ac4b85918c78-h.webp', ownershipEvidence: 'founder_confirmed_owned', ownershipVerifiedAt: '2026-09-07' },
  { id: '1b8e12f9-83e5-411c-8fda-0b277d289934', title: "Tunguska: the sky split open", engine: 'cinematic_omni', videoPath: '/previews/curation-sep07/1b8e12f9-83e5-411c-8fda-0b277d289934-v.mp4', homePreviewPath: '/previews/curation-sep07/1b8e12f9-83e5-411c-8fda-0b277d289934-h.mp4', posterPath: '/previews/curation-sep07/1b8e12f9-83e5-411c-8fda-0b277d289934-h.webp', ownershipEvidence: 'founder_confirmed_owned', ownershipVerifiedAt: '2026-09-07' },
  { id: '38158db0-f02e-4c6c-a4c8-3c65461413a9', title: "A witness to Tunguska", engine: 'cinematic_omni', videoPath: '/previews/curation-sep07/38158db0-f02e-4c6c-a4c8-3c65461413a9-v.mp4', homePreviewPath: '/previews/curation-sep07/38158db0-f02e-4c6c-a4c8-3c65461413a9-h.mp4', posterPath: '/previews/curation-sep07/38158db0-f02e-4c6c-a4c8-3c65461413a9-h.webp', ownershipEvidence: 'founder_confirmed_owned', ownershipVerifiedAt: '2026-09-07' },
]

// KINEO-VITRINE-APROVADOS-2026-09-16 — os quatro filmes que o fundador assistiu e
// aprovou na noite de 15→16/09 (todos da conta dele, 60 s, âncora de imagem por
// cena): Seedance 1.5 "o faroleiro" nota 9,5 · Veo 3.1 "a vigia do vulcão" nota
// 9 · Kling 2.5 "o trem da meia-noite" aprovado · Kling 3 "o relojoeiro" (o
// filme do dia). Pedido dele: "trocar alguns vídeos na parte inicial…
// principalmente do Seedance… podemos colocar também outros motores… esses
// quatro… deixo a cargo de você". Cada um abre o card do seu motor; os
// aprovados de 07/09 continuam atrás, girando.
export const APPROVED_HOME_VIDEOS_SEP16: readonly HomeExample[] = [
  { id: 'b5434412-62b9-48f5-9a10-c36e2e725c9f', title: "The lighthouse keeper's notebook", engine: 'cinematic_ai', videoPath: '/previews/curation-sep16/b5434412-62b9-48f5-9a10-c36e2e725c9f-v.mp4', homePreviewPath: '/previews/curation-sep16/b5434412-62b9-48f5-9a10-c36e2e725c9f-h.mp4', posterPath: '/previews/curation-sep16/b5434412-62b9-48f5-9a10-c36e2e725c9f-h.webp', ownershipEvidence: 'founder_confirmed_owned', ownershipVerifiedAt: '2026-09-16' },
  { id: 'ed95d4a6-79f9-444e-8b29-0d6b9c1c05eb', title: "The night train and the red suitcase", engine: 'cinematic_kling', videoPath: '/previews/curation-sep16/ed95d4a6-79f9-444e-8b29-0d6b9c1c05eb-v.mp4', homePreviewPath: '/previews/curation-sep16/ed95d4a6-79f9-444e-8b29-0d6b9c1c05eb-h.mp4', posterPath: '/previews/curation-sep16/ed95d4a6-79f9-444e-8b29-0d6b9c1c05eb-h.webp', ownershipEvidence: 'founder_confirmed_owned', ownershipVerifiedAt: '2026-09-16' },
  { id: '6b9b363c-3185-4db7-a877-46b77e334f06', title: "The volcano watcher", engine: 'cinematic_veo', videoPath: '/previews/curation-sep16/6b9b363c-3185-4db7-a877-46b77e334f06-v.mp4', homePreviewPath: '/previews/curation-sep16/6b9b363c-3185-4db7-a877-46b77e334f06-h.mp4', posterPath: '/previews/curation-sep16/6b9b363c-3185-4db7-a877-46b77e334f06-h.webp', ownershipEvidence: 'founder_confirmed_owned', ownershipVerifiedAt: '2026-09-16' },
  { id: 'd6d73a90-9bd7-46a3-826a-9a4a72549e05', title: "The watchmaker's pocket watch", engine: 'cinematic_hollywood', videoPath: '/previews/curation-sep16/d6d73a90-9bd7-46a3-826a-9a4a72549e05-v.mp4', homePreviewPath: '/previews/curation-sep16/d6d73a90-9bd7-46a3-826a-9a4a72549e05-h.mp4', posterPath: '/previews/curation-sep16/d6d73a90-9bd7-46a3-826a-9a4a72549e05-h.webp', ownershipEvidence: 'founder_confirmed_owned', ownershipVerifiedAt: '2026-09-16' },
]

// KINEO-KLING25-QUATRO-2026-09-16 (fundador: "aumenta 2 vídeos no Kling 2.5, está só com 2"): o card do
// Kling 2.5 tinha só o trem (16/09) + Dyatlov (07/09). Voltam dois renders dele que já têm preview
// 500:280 no acervo: "Dinner still warm, everyone gone" (07/09, 1400px) e "Ancient Rome in gold"
// (curadoria de 15/08, escolha dele). Ordem: trem → Dyatlov → jantar → Roma.
export const KLING25_EXTRA_HOME_IDS = ['fbc5d391-316f-4757-aa54-0565f698cb9f', 'c4e4fbab-0978-4daa-9fcf-119096370210'] as const

// KINEO-HOME-FILMES-REAIS-0812 [dono 08/12 15:50: "deixa os videos do home mais reais, algumas cenas reais ( ai ) ta tudo parecendo o
// mesmo"] — quatro filmes da conta da casa (e92d81bf), Gemini Omni Flash 15 s, feitos em 08/12: lámen em Tóquio (56984ae2), a onda de
// Nazaré (dc7dc8a9), o leopardo-das-neves (05dfd7b2, só os 3,6 s iniciais: depois o motor trocou o bharal por ovelha) e o pescador do
// Porto (b00c9ae8, nota 9,0 do Gemini). Recorte horizontal limpo acima da legenda queimada; entram no FIM da lista (nada muda na ordem antiga).
const REAL_0812 = (id: string, title: string): HomeExample => ({
  id, title, engine: 'cinematic_omni',
  videoPath: '/previews/home-real-0812/' + id + '-v.mp4',
  homePreviewPath: '/previews/home-real-0812/' + id + '-h.mp4',
  posterPath: '/previews/home-real-0812/' + id + '-h.webp',
  ownershipEvidence: 'founder_confirmed_owned', ownershipVerifiedAt: '2026-12-08',
})
export const APPROVED_HOME_VIDEOS_REAL_0812: readonly HomeExample[] = [
  REAL_0812('56984ae2-d0e0-4f62-87ae-84838cd4ecfb', 'The ramen shop at 4 a.m.'),
  REAL_0812('dc7dc8a9-48f8-4fd1-aacc-4346566cb2fa', 'The wave at Nazaré'),
  REAL_0812('05dfd7b2-eed4-446a-8558-ea147d41223b', 'The snow leopard'),
  REAL_0812('b00c9ae8-0741-4726-aa44-763689a23c9f', 'The fisherman of Porto'),
]

export const ROBOT_VIDEO_ID = '36a04f7b-65f7-42d9-a2ab-198b5a7f115e'
const replacedEngines = new Set(['fast', 'cinematic_ai', 'cinematic_kling', 'cinematic_omni'])
export const HOME_ENGINE_EXAMPLES: readonly HomeExample[] = [
  ...PUBLIC_ENGINE_EXAMPLES.filter(v => v.id === ROBOT_VIDEO_ID),
  ...APPROVED_HOME_VIDEOS_SEP16,
  ...APPROVED_HOME_VIDEOS,
  ...KLING25_EXTRA_HOME_IDS.map((id) => PUBLIC_ENGINE_EXAMPLES.find((v) => v.id === id)!),
  // No approved replacement from Veo/H3; preserve them and Kling 3 verbatim.
  ...PUBLIC_ENGINE_EXAMPLES.filter(v => !replacedEngines.has(v.engine)),
  ...APPROVED_HOME_VIDEOS_REAL_0812,
]
