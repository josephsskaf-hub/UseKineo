// FALA-QUE-CABE-2712 — a fala que passou de 15 s cabe no filme grátis sem a pessoa fazer nada. Aqui, só a chave e os números: serve à tela e ao servidor, sem importar nada.
//
// Medido em events, de 13 a 27/12: 10 pessoas recusadas por narration_over_short_clip, 24 recusas, 5 sem filme em 24 h. Uma a uma: em 8 o texto era NOSSO, e em uma dessas a pessoa tinha
// mandado a fala dela e nós pusemos frases em volta; em 2 era só dela. O encurtador desistia na primeira resposta que não servia, o segundo filme grátis nem tentava a fala um pouco mais
// rápida, e o botão "Shorten it for me" devolveu 1 versão em 6 pedidos.
//
// A ordem agora: (1) medir a voz no passo natural; (2) passou, as pausas apertam só o que falta; (3) a mesma fala a 1,08x; (4) o texto que é nosso é encurtado, pelo modelo e, quando a
// resposta dele não serve, por frases inteiras (lib/cinematic/cortarPorFrases2712.ts); (5) a fala inteira a 1,15x, o passo que o filme do assinante já usa; (6) só então a recusa, com a
// medida certa e um botão que devolve uma versão. O texto que é da pessoa nunca é cortado sem ela ler e aprovar. 'off' = tudo como antes. Guardião: scripts/test-fala-que-cabe-2712.mjs.

export const FALA_QUE_CABE_2712: 'off' | 'public' = 'public'
export const falaQueCabeLigada2712 = (modo: 'off' | 'public' = FALA_QUE_CABE_2712): boolean => modo === 'public'

/** Até aqui a voz medida cabe no clipe de 15 s (K4_TETO_MEDIDO_SEGUNDOS). */
export const CABE_S_2712 = 15.5
