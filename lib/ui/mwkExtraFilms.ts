import type { WallVideo } from '@/lib/engineWall'
// KINEO-MWK-20-FILMES-0912 — mora fora de lib/ui/homeFeaturedFilms.ts de propósito: aquele arquivo é congelado byte a byte pelo guardião
// scripts/test-home-welcome-goal-router.mjs (seleção aprovada de 24/09). A home continua lendo só ele; este só entra no modo full do mosaico.
// KINEO-MWK-20-FILMES-0912 [dono 09/12 21:04, olhando o /made-with-kineo: "coloca os 20 melhores filmes que a gente ja fez nesse mesmo
// modelo"] — os 6 filmes de sempre do mosaico + estes 14, todos da conta da casa (e92d81bf) feitos no motor omni, na ordem da nota do
// revisor (film_review_notes: 9,0 → 8,5 → 8,0). Só a página Made with Kineo (HomeMosaic em modo full) mostra estes; a home segue com 6.
// Prévia = um trecho de ~4–5 s do master do nosso bucket, recortado na faixa LIMPA do quadro (abaixo da marca "usekineo.com/free" e
// acima da legenda queimada), 540 px, mudo; pôster .webp do mesmo recorte. Nenhum nome de motor no título; o clique é o dos outros filmes.
const mwkFilm = (id: string, asset: string, title: string, focalPoint: string): WallVideo => ({
  id, title, engine: 'cinematic_omni', badge: 'AI FILM', href: '/studio', focalPoint,
  videoUrl: `/previews/mwk-20-0912/${asset}.mp4`,
  previewUrl: `/previews/mwk-20-0912/${asset}.mp4`,
  posterUrl: `/posters/mwk-20-0912/${asset}.webp`,
  publicSource: 'founder_owned_engine_example',
})
export const MWK_EXTRA_FILMS: readonly WallVideo[] = [
  // nota 9,0
  mwkFilm('8f729758-79e9-40bf-b0ba-4aaf1e97cbe7', 'diver-1912', 'The diver and the sunken wreck', '38% 20%'), // 20–24,6 s
  mwkFilm('95607624-c4d1-497f-8f8f-5ee03c795044', 'potter-kyoto', 'The potter of Kyoto', '55% 35%'), // 22–27 s
  mwkFilm('56984ae2-d0e0-4f62-87ae-84838cd4ecfb', 'ramen-tokyo', 'The ramen shop at 4 a.m.', '65% 15%'), // 11,3–15 s (quadro inteiro: trecho sem legenda)
  mwkFilm('b00c9ae8-0741-4726-aa44-763689a23c9f', 'fisherman-porto', 'The fisherman of Porto', '70% 50%'), // 10–15 s
  mwkFilm('ff52f3d4-0786-40bc-82f9-9eba4ab996f9', 'ship-storm', 'The empty ship in the storm', '50% 25%'), // 0,2–5,2 s
  // nota 8,5
  mwkFilm('6a8eb58c-324e-45ca-a462-d8bce76de50b', 'amazon-1925', 'Amazon, 1925: the hidden temple', '50% 70%'), // 39–44 s
  mwkFilm('6e502790-3c0e-49c0-8610-453ff9b08019', 'grace-houston', 'Houston, 1969: the night of the landing', '45% 50%'), // 0,4–5,4 s
  mwkFilm('6d15f4a4-9f31-4878-ad8a-ca2688e02e79', 'pilot-frozen-lake', 'The pilot on the frozen lake', '55% 45%'), // 29–34 s
  mwkFilm('f97869ee-d0f6-4c89-8962-40d472eb7c69', 'mary-celeste-1872', 'The captain of the Mary Celeste', '60% 25%'), // 10,2–15 s
  mwkFilm('29bf96ac-7129-436b-acb8-e023c3f8f35b', 'lighthouse-dawn', 'One more night at the lighthouse', '55% 50%'), // 10–15 s
  // nota 8,0
  mwkFilm('648215fd-6bae-4cf0-8b90-d6a36af14a38', 'farm-girl-1936', 'Kansas, 1936: the girl who flew', '12% 50%'), // 27,5–32,5 s
  mwkFilm('82cb704f-1009-4b34-b834-18abf67cf66a', 'smokejumper-1953', 'The smokejumper of 1953', '50% 25%'), // 17,3–21,2 s
  mwkFilm('3f4e1a01-bcba-42de-bc64-b4530994ecc7', 'dark-lighthouse', 'The night the lighthouse went dark', '55% 50%'), // 0–5 s
  mwkFilm('0d7eee45-9a63-406c-a8ee-dc7e15799009', 'mission-control', 'Mission control: the launch', '35% 50%'), // 5,2–9,8 s
]
