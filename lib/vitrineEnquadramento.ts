// KINEO-ENQUADRAMENTO-0911 — fundador 09/11: "tem muitos que estão fora de quadro… eu quero que você coloque um código que sempre que a
// gente for colocar alguma coisa nova, a gente coloque ele com os quadros certos. A gente não pode errar isso."
//
// O REGISTRO DO ENQUADRAMENTO DA VITRINE (home + /made-with-kineo, components/home/HomeMosaic.tsx). Módulo puro, sem import.
// Uma entrada por mídia que a vitrine pode mostrar (chave = o caminho em public/ do vídeo, ou da imagem quando o cartão é foto):
//   · focus  — o object-position conferido (o MESMO que o código usa; o guardião compara);
//   · shapes — as formas de janela em que a mídia foi conferida (JANELAS abaixo); toda forma em que ela pode aparecer tem de estar aqui;
//   · frames — quantos quadros foram olhados (mínimo 8, com o 1º e o último);
//   · date   — o dia da conferência;
//   · media / poster — "bytes:sha1(12)" dos arquivos olhados: trocou o arquivo, o guardião fica vermelho até conferir de novo.
//
// COMO ENTRA MÍDIA NOVA NA VITRINE (e só assim):
//   1. node scripts/enquadra.mjs <id ou caminho> [--focus "50% 30%"]  → monta a folha de contato com TODAS as janelas desenhadas;
//   2. olhar a folha: cabeça inteira (com um respiro em cima), rosto, produto, o corpo que pula — dentro da caixa VERDE em todo quadro;
//   3. acertar o focus no código até a folha ficar certa e colar aqui a linha que a ferramenta imprime;
//   4. node scripts/test-enquadramento-vitrine-0911.mjs fica verde. Sem a linha, ele fica vermelho.
//
// POR QUE UMA CAIXA SÓ BASTA: com o mesmo object-position, a faixa visível numa janela mais larga (mais "deitada") está SEMPRE dentro da
// faixa visível numa janela mais estreita. Então quem cabe na janela mais larga de uma forma cabe em todas as menores — um focus por forma
// é o mesmo focus. A caixa amarela (a janela mais estreita) só mostra o corte dos lados, que aparece quando a janela fica mais fina que o vídeo.

export const ENQUADRAMENTO_MARK = 'KINEO-ENQUADRAMENTO-0911'

/** Formas de janela da vitrine, em largura÷altura (min = a mais estreita, max = a mais larga), medidas no CSS de HomeMosaic.tsx e
 *  app/appearance.css (#samples). Desktop da home: fileira = (max(300, (alto−244)/2) − 24)/3; numa tela 1920×1080 com o Chrome
 *  maximizado (janela útil ~1905×945) o cartão pequeno fica 297×230 = 1,29 — a tela do fundador. */
export const JANELAS = {
  /** Efeito, estilo de anúncio, clipe novo pequeno, foto retrato: 1 coluna × 2 fileiras. Tablet 768 px = 167×242 (0,69); home desktop 1,29. */
  small: { min: 0.69, max: 1.3 },
  /** Clipe, filme, clipe novo grande, foto grande: 2×4 (desktop/tablet) e 1×3 no celular — 375 px = 164×320 (0,51); home desktop 1,27. */
  big: { min: 0.51, max: 1.3 },
  /** Fileira multicâmera da home: 1×3 no desktop (até ~0,90 em tela larga e baixa); vira "big" no tablet e no celular (0,51). */
  motion: { min: 0.51, max: 0.9 },
  /** Foto paisagem: 2×2. Tablet 768 px = 346×242 (1,43); home desktop 606×230 (2,64). */
  wide: { min: 1.43, max: 2.7 },
} as const

export type JanelaForma = keyof typeof JANELAS

export interface Enquadrado {
  focus: string
  shapes: readonly JanelaForma[]
  frames: number
  date: string
  /** "bytes:sha1(12)" do arquivo de mídia (vídeo; na foto, a própria imagem). */
  media: string
  /** "bytes:sha1(12)" do pôster; null quando o cartão não tem pôster (foto). */
  poster: string | null
  /** O que foi feito (só quando mudou algo: foco trocado, prévia encurtada). */
  note?: string
}

export const ENQUADRAMENTO: Readonly<Record<string, Enquadrado>> = {
  // ── clip ──
  '/previews/galeria/cake-kitten.mp4': { focus: '50% 20%', shapes: ['big'], frames: 10, date: '2026-11-09', media: '496497:0a2d173202a8', poster: '18036:33791a8c4314', note: 'foco 50% 55% → 50% 20%' },
  '/previews/galeria/capybara.mp4': { focus: '50% 32%', shapes: ['big'], frames: 10, date: '2026-11-09', media: '949925:b0983f5b3855', poster: '45890:29035b57c0dd', note: 'foco 50% 45% → 50% 32%' },
  '/previews/galeria/golden-ball.mp4': { focus: '50% 12%', shapes: ['big'], frames: 10, date: '2026-11-09', media: '707602:7ecff716ae83', poster: '37980:435edefc9414', note: 'foco 50% 18% → 50% 12%' },
  '/previews/galeria/knight-cat.mp4': { focus: '50% 15%', shapes: ['big'], frames: 10, date: '2026-11-09', media: '838523:596273593fe5', poster: '29572:4e6abdfcb786' },
  '/previews/galeria/lion.mp4': { focus: '50% 22%', shapes: ['big'], frames: 10, date: '2026-11-09', media: '907021:785ebd6eb894', poster: '41304:dbc3e33b449b', note: 'prévia encurtada de 5 s para 4 s (o fim era só o focinho, olhos fora do quadro) e pôster novo do segundo 2,2; foco 50% 50% → 50% 22%' },
  '/previews/galeria/pebble-castle.mp4': { focus: '50% 18%', shapes: ['big'], frames: 10, date: '2026-11-09', media: '1048004:0d6802f2e9e8', poster: '27002:3ba45ecc6f63', note: 'foco 50% 25% → 50% 18%' },
  '/previews/galeria/wizard-cat.mp4': { focus: '50% 16%', shapes: ['big'], frames: 10, date: '2026-11-09', media: '1025862:03580871d6d1', poster: '29288:0f4b099b9fd6', note: 'foco 50% 25% → 50% 16%' },
  // ── film ──
  '/previews/home-clean-sep24/castle.mp4': { focus: '50% 50%', shapes: ['big'], frames: 10, date: '2026-11-09', media: '17842051:09828d635efe', poster: '425250:59d6b7265c6b' },
  '/previews/home-clean-sep24/lighthouse-scene.mp4': { focus: '50% 14%', shapes: ['big'], frames: 10, date: '2026-11-09', media: '7132011:c967f873f36c', poster: '180926:303786cd06ec', note: 'foco 50% 28% → 50% 14%' },
  '/previews/home-clean-sep24/lituya-h3.mp4': { focus: '50% 50%', shapes: ['big'], frames: 10, date: '2026-11-09', media: '14258609:2cdb08ed48d6', poster: '144090:85dfdaf198fc' },
  '/previews/home-clean-sep24/robot-action.mp4': { focus: '50% 12%', shapes: ['big'], frames: 10, date: '2026-11-09', media: '8056452:22a36cb86783', poster: '140490:d8e9165e244d', note: 'foco 50% 35% → 50% 12%' },
  '/previews/home-clean-sep24/tunguska-globe.mp4': { focus: '50% 44%', shapes: ['big'], frames: 10, date: '2026-11-09', media: '4732635:97deac07d955', poster: '52068:a7091fca618f' },
  '/previews/home-clean-sep24/volcano-scene.mp4': { focus: '50% 48%', shapes: ['big'], frames: 10, date: '2026-11-09', media: '11644775:06304dacc4a3', poster: '533338:95859285b1a2', note: 'foco 50% 35% → 50% 48%' },
  // KINEO-MWK-20-FILMES-0912 [dono 09/12 21:04: "coloca os 20 melhores filmes"] — os 14 filmes novos do /made-with-kineo (só modo full), conferidos na folha em 09/12.
  // Prévia = recorte da faixa limpa do master (abaixo da marca, acima da legenda); X do foco segue o rosto/assunto na janela estreita.
  '/previews/mwk-20-0912/diver-1912.mp4': { focus: '38% 20%', shapes: ['big'], frames: 10, date: '2026-12-10', media: '216885:2f57e7ecd6a4', poster: '15708:1310fc9830e7', note: 'KINEO-MWK-20-FILMES-0912 — faixa limpa do master, sem marca e sem legenda; assunto inteiro na janela verde' },
  '/previews/mwk-20-0912/potter-kyoto.mp4': { focus: '55% 35%', shapes: ['big'], frames: 10, date: '2026-12-10', media: '179303:a7367b43d21f', poster: '13330:ba7b29bb6028', note: 'KINEO-MWK-20-FILMES-0912 — faixa limpa do master, sem marca e sem legenda; assunto inteiro na janela verde' },
  '/previews/mwk-20-0912/ramen-tokyo.mp4': { focus: '65% 15%', shapes: ['big'], frames: 10, date: '2026-12-10', media: '205223:516aa802bc68', poster: '15574:6519ee7ba98e', note: 'KINEO-MWK-20-FILMES-0912 — faixa limpa do master, sem marca e sem legenda; assunto inteiro na janela verde' },
  '/previews/mwk-20-0912/fisherman-porto.mp4': { focus: '70% 50%', shapes: ['big'], frames: 10, date: '2026-12-10', media: '124017:1a8d3339f898', poster: '10608:8d2a2f58ec49', note: 'KINEO-MWK-20-FILMES-0912 — faixa limpa do master, sem marca e sem legenda; assunto inteiro na janela verde' },
  '/previews/mwk-20-0912/ship-storm.mp4': { focus: '50% 25%', shapes: ['big'], frames: 10, date: '2026-12-10', media: '152646:3db45600fda3', poster: '10874:c00b640ee858', note: 'KINEO-MWK-20-FILMES-0912 — faixa limpa do master, sem marca e sem legenda; assunto inteiro na janela verde' },
  '/previews/mwk-20-0912/amazon-1925.mp4': { focus: '50% 70%', shapes: ['big'], frames: 10, date: '2026-12-10', media: '115562:8d5ef42c54fb', poster: '15038:04159a4dc659', note: 'KINEO-MWK-20-FILMES-0912 — faixa limpa do master, sem marca e sem legenda; assunto inteiro na janela verde' },
  '/previews/mwk-20-0912/grace-houston.mp4': { focus: '45% 50%', shapes: ['big'], frames: 10, date: '2026-12-10', media: '103053:5cefe26f61fe', poster: '12090:07225b878a60', note: 'KINEO-MWK-20-FILMES-0912 — faixa limpa do master, sem marca e sem legenda; assunto inteiro na janela verde' },
  '/previews/mwk-20-0912/pilot-frozen-lake.mp4': { focus: '55% 45%', shapes: ['big'], frames: 10, date: '2026-12-10', media: '271969:fcf542aa247b', poster: '16334:5c9c48e48b83', note: 'KINEO-MWK-20-FILMES-0912 — faixa limpa do master, sem marca e sem legenda; assunto inteiro na janela verde' },
  '/previews/mwk-20-0912/mary-celeste-1872.mp4': { focus: '60% 25%', shapes: ['big'], frames: 10, date: '2026-12-10', media: '158778:1b6f6e377898', poster: '7286:9da66918c0a3', note: 'KINEO-MWK-20-FILMES-0912 — faixa limpa do master, sem marca e sem legenda; assunto inteiro na janela verde' },
  '/previews/mwk-20-0912/lighthouse-dawn.mp4': { focus: '55% 50%', shapes: ['big'], frames: 10, date: '2026-12-10', media: '150738:6d8c982d0721', poster: '6332:14e3c5a5e985', note: 'KINEO-MWK-20-FILMES-0912 — faixa limpa do master, sem marca e sem legenda; assunto inteiro na janela verde' },
  '/previews/mwk-20-0912/farm-girl-1936.mp4': { focus: '12% 50%', shapes: ['big'], frames: 10, date: '2026-12-10', media: '250948:9050b0c02d42', poster: '10088:d77e60e12fc3', note: 'KINEO-MWK-20-FILMES-0912 — faixa limpa do master, sem marca e sem legenda; assunto inteiro na janela verde' },
  '/previews/mwk-20-0912/smokejumper-1953.mp4': { focus: '50% 25%', shapes: ['big'], frames: 10, date: '2026-12-10', media: '209825:6678ca89c116', poster: '10838:12d5bebb908e', note: 'KINEO-MWK-20-FILMES-0912 — faixa limpa do master, sem marca e sem legenda; assunto inteiro na janela verde' },
  '/previews/mwk-20-0912/dark-lighthouse.mp4': { focus: '55% 50%', shapes: ['big'], frames: 10, date: '2026-12-10', media: '72097:fb0741cea7e0', poster: '7534:ab6b5e73aa3d', note: 'KINEO-MWK-20-FILMES-0912 — faixa limpa do master, sem marca e sem legenda; assunto inteiro na janela verde' },
  '/previews/mwk-20-0912/mission-control.mp4': { focus: '35% 50%', shapes: ['big'], frames: 10, date: '2026-12-10', media: '128635:2ad2df16b05d', poster: '10632:d026b191b431', note: 'KINEO-MWK-20-FILMES-0912 — faixa limpa do master, sem marca e sem legenda; assunto inteiro na janela verde' },
  // ── motion ──
  // ── novo ──
  '/previews/galeria/adeus-2026.mp4': { focus: '50% 36%', shapes: ['big', 'small'], frames: 10, date: '2026-11-09', media: '454814:ab534c748027', poster: '40020:4a3cad6d9ba2', note: 'foco 50% 45% → 50% 36%' },
  '/previews/galeria/iced-coffee-pour.mp4': { focus: '50% 35%', shapes: ['big', 'small'], frames: 10, date: '2026-11-09', media: '377478:477aed050b1d', poster: '23364:3f0230071c8f' },
  '/previews/galeria/outfit-morph.mp4': { focus: '50% 30%', shapes: ['big', 'small'], frames: 10, date: '2026-11-09', media: '522099:19361537ad4e', poster: '53674:679511d42ae4', note: 'foco 50% 40% → 50% 30%' },
  '/previews/galeria/perfume-splash.mp4': { focus: '50% 58%', shapes: ['big', 'small'], frames: 10, date: '2026-11-09', media: '574797:4519203637fd', poster: '30648:9ed7b01aa101', note: 'foco 50% 55% → 50% 58%' },
  '/previews/galeria/pet-barista.mp4': { focus: '50% 19%', shapes: ['big', 'small'], frames: 10, date: '2026-11-09', media: '291923:3b6ec0528d90', poster: '24272:6ecba0d4259e', note: 'foco 50% 55% → 50% 19%' },
  '/previews/galeria/produto-perfume-marmore.mp4': { focus: '50% 65%', shapes: ['big', 'small'], frames: 10, date: '2026-11-09', media: '281567:57f61fd749f6', poster: '37636:2ab4831a9005' },
  '/previews/galeria/ugc-indiano-fone.mp4': { focus: '50% 38%', shapes: ['big', 'small'], frames: 10, date: '2026-11-09', media: '509774:0efd076c4ddf', poster: '34454:279fd9c6be8f', note: 'foco 50% 55% → 50% 38%' },
  // KINEO-VITRINE-10-1011 [fundador 10/11: "Pode colocar os 10 na tela inicial"] — os 10 de 09/11, conferidos na folha em 10/11.
  '/previews/galeria/filme-mary-celeste.mp4': { focus: '50% 36%', shapes: ['big', 'small'], frames: 10, date: '2026-11-10', media: '549408:119bcc13f40b', poster: '35272:d1459a993ac7', note: 'filme 0–6,5 s; janela larga mostra velas e convés, sem a marca do topo, sem "December 1872" e sem a legenda; ponta dos mastros e popa cortadas' },
  '/previews/galeria/filme-anticitera.mp4': { focus: '50% 38%', shapes: ['big', 'small'], frames: 10, date: '2026-11-10', media: '271823:c399ce6cc7b5', poster: '18762:17f830a68024', note: 'filme 8–15 s (a engrenagem); disco inteiro na janela, sem a marca e sem a legenda' },
  '/previews/galeria/filme-porta-do-inferno.mp4': { focus: '50% 50%', shapes: ['big', 'small'], frames: 10, date: '2026-11-10', media: '338424:eeea8a5009be', poster: '13212:9d5140143304', note: 'filme 0–8 s; cratera inteira com a fumaça, sem a marca, sem o título de abertura e sem a legenda' },
  '/previews/galeria/passarela.mp4': { focus: '50% 30%', shapes: ['big', 'small'], frames: 10, date: '2026-11-10', media: '505901:5ca3312e678e', poster: '15192:8d8c98b9dac3', note: 'cabeça inteira com respiro e o terno até a cintura' },
  '/previews/galeria/escolha-o-favorito.mp4': { focus: '50% 22%', shapes: ['big', 'small'], frames: 10, date: '2026-11-10', media: '359141:64ca0f04d1c6', poster: '18266:1607caa69b4f', note: 'prévia 0–7,6 s (o clipe fecha num branco que piscaria no laço); as duas cabeças inteiras; a mesa com os doces fica abaixo da janela larga' },
  '/previews/galeria/dinheiro.mp4': { focus: '50% 25%', shapes: ['big', 'small'], frames: 10, date: '2026-11-10', media: '365849:b1eeb4e66061', poster: '19478:cc9e0c745b0e', note: 'cabeça inteira em todo quadro; o maço na mão desce para a borda de baixo nos quadros do peito' },
  '/previews/galeria/kit-skincare.mp4': { focus: '50% 48%', shapes: ['big', 'small'], frames: 10, date: '2026-11-10', media: '473078:ef4b97334cd0', poster: '27080:18de0d8e361c', note: 'pote, frasco e bisnaga dentro em todo quadro; a tampa sai por cima nos 2 s iniciais e as bordas da caixa ficam fora na janela larga' },
  '/previews/galeria/dragaozinho.mp4': { focus: '50% 56%', shapes: ['big', 'small'], frames: 10, date: '2026-11-10', media: '350217:e7caec71a8b1', poster: '24128:95403a12f8c4', note: 'dragão inteiro com chifres e a vela em todo quadro' },
  '/previews/galeria/boneco-de-neve.mp4': { focus: '50% 68%', shapes: ['big', 'small'], frames: 10, date: '2026-11-10', media: '369973:7b6aca56460a', poster: '19568:ceb1bf94efc9', note: 'boneco e guarda-chuva dentro em todo quadro; a câmera vira e ele termina pequeno atrás da árvore (fundador: "Deixa como está")' },
  // KINEO-FILMES-VIRAIS-1511 [dono 15/11] — os 4 filmes virais do menu Film, conferidos na folha em 15/11.
  '/previews/galeria/filme-veteranos.mp4': { focus: '50% 50%', shapes: ['big', 'small'], frames: 10, date: '2026-11-15', media: '285646:b54d973ba500', poster: '34986:ed3b0edcadf7', note: 'KINEO-FILMES-VIRAIS-1511 — abertura do filme até a pausa de fim de frase; o assunto inteiro na janela verde' },
  '/previews/galeria/filme-navio-mais-rapido.mp4': { focus: '50% 50%', shapes: ['big', 'small'], frames: 10, date: '2026-11-15', media: '280760:fb7ecf8ae5ad', poster: '34476:1003010e1852', note: 'KINEO-FILMES-VIRAIS-1511 — abertura do filme até a pausa de fim de frase; o assunto inteiro na janela verde' },
  '/previews/galeria/filme-viking-america.mp4': { focus: '50% 50%', shapes: ['big', 'small'], frames: 10, date: '2026-11-15', media: '214367:06a00d9e2df0', poster: '27802:8718b16d553f', note: 'KINEO-FILMES-VIRAIS-1511 — abertura do filme até a pausa de fim de frase; o assunto inteiro na janela verde' },
  '/previews/galeria/filme-escudo-da-siberia.mp4': { focus: '50% 50%', shapes: ['big', 'small'], frames: 10, date: '2026-11-15', media: '229429:799745e5964e', poster: '38522:98d9a4641994', note: 'KINEO-FILMES-VIRAIS-1511 — abertura do filme até a pausa de fim de frase; o assunto inteiro na janela verde' },
  // KINEO-ADS-NATAL-VITRINE-1011 [fundador 10/11: "Pode colocar todos na página inicial como anúncios"] — os 6 anúncios de Natal, conferidos na folha em 10/11.
  '/previews/galeria/anuncio-relogio.mp4': { focus: '50% 50%', shapes: ['big', 'small'], frames: 10, date: '2026-11-10', media: '411531:334e34685f77', poster: '15970:d2e41791cf46', note: 'prévia 4,2–12,0 s; relógio inteiro na caixa e no pulso em todo quadro; a tampa da caixa sai por cima na janela larga' },
  '/previews/galeria/anuncio-colar.mp4': { focus: '50% 50%', shapes: ['big', 'small'], frames: 10, date: '2026-11-10', media: '543742:5c62a29efbc4', poster: '17030:c596c1ec8f59', note: 'prévia 4,2–12,0 s; colar e pingente dentro em todo quadro; no fim da órbita a caixa fecha (~1,5 s sem o colar, é o vídeo) e no pescoço o rosto fica fora (o próprio vídeo corta na boca)' },
  '/previews/galeria/anuncio-sueter-pet.mp4': { focus: '50% 4%', shapes: ['big', 'small'], frames: 10, date: '2026-11-18', media: '533199:587cccdfc935', poster: '29952:6e47a0af095e', note: 'A capa dá espaço às orelhas. Na corrida, o close já pertence ao vídeo.' },
'/previews/galeria/anuncio-halo-car-selfie.mp4': { focus: '50% 10%', shapes: ['big', 'small'], frames: 10, date: '2026-11-18', media: '502829:e6542e56bccf', poster: '28706:1cfa1b977733', note: 'A capa enquadra a cabeça e a parte alta do copo na janela larga.' },
  '/previews/galeria/anuncio-veil-grwm.mp4': { focus: '50% 2%', shapes: ['big', 'small'], frames: 10, date: '2026-11-18', media: '495317:8cabcbf76556', poster: '28784:fb3db5fb1b5b', note: 'A capa preserva o alto da cabeça. Na janela larga, o tubo pode ficar fora.' },
  '/previews/galeria/anuncio-orra-street-interview.mp4': { focus: '50% 8%', shapes: ['big', 'small'], frames: 10, date: '2026-11-18', media: '529848:8a20e1cb86cd', poster: '25838:2fbae2334357', note: 'A capa dá margem acima do cabelo e mantém o estojo perto do rosto.' },
  '/previews/galeria/selfie-confete.mp4': { focus: '50% 33%', shapes: ['big', 'small'], frames: 10, date: '2026-11-13', media: '578837:0e6e2bbc84f9', poster: '28060:6f978ec4f6ce', note: 'os dois rostos inteiros; o punho levantado fica fora' }, // KINEO-HOME-10-CLIPES-1311
  '/previews/galeria/sueter-aconchegante.mp4': { focus: '50% 22%', shapes: ['big', 'small'], frames: 10, date: '2026-11-13', media: '445477:c9eb66c04691', poster: '41462:d2b25856ebf8', note: 'cabeça com respiro e o desenho do suéter' }, // KINEO-HOME-10-CLIPES-1311
  '/previews/galeria/balao-confete.mp4': { focus: '50% 28%', shapes: ['big', 'small'], frames: 10, date: '2026-11-13', media: '518582:223bdbf82a6e', poster: '30018:5424be3cdda8', note: 'as duas da cabeça ao quadril; braços levantados saem no fim' }, // KINEO-HOME-10-CLIPES-1311
  '/previews/galeria/danca-corredor.mp4': { focus: '50% 28%', shapes: ['big', 'small'], frames: 10, date: '2026-11-18', media: '386336:e42b1c23ae50', poster: '19184:c7f9f8b21f52', note: 'A janela larga mantém a cabeça e privilegia o movimento do tronco.' }, // KINEO-HOME-10-CLIPES-1311
  '/previews/galeria/anuncio-tenis-pedestal.mp4': { focus: '50% 72%', shapes: ['big', 'small'], frames: 10, date: '2026-11-13', media: '183297:e459caaaafaa', poster: '10158:06b456bab532', note: 'prévia sem corte lateral (tênis inteiro, fundo estendido com desfoque)' }, // KINEO-HOME-10-CLIPES-1311
  '/previews/galeria/anuncio-creme-selfie.mp4': { focus: '50% 14%', shapes: ['big', 'small'], frames: 10, date: '2026-11-13', media: '347854:9b7cc80b224e', poster: '21588:4cb0d29f324b', note: 'cabeça inteira e o pote' }, // KINEO-HOME-10-CLIPES-1311
  '/previews/galeria/raposa-lanterna.mp4': { focus: '50% 36%', shapes: ['big', 'small'], frames: 10, date: '2026-11-13', media: '486649:a3deadcafef7', poster: '33894:3355554d5248', note: 'orelhas, rosto e lanterna (foco 44% → 36% para o cartão em pé do topo)' }, // KINEO-HOME-10-CLIPES-1311
  '/previews/galeria/ultimo-trem.mp4': { focus: '50% 52%', shapes: ['big', 'small'], frames: 10, date: '2026-11-13', media: '408502:b18cb5ac7fde', poster: '24160:86fae8aa0cc8', note: 'faróis e plataforma' }, // KINEO-HOME-10-CLIPES-1311
  '/previews/galeria/carta-do-front.mp4': { focus: '50% 50%', shapes: ['big', 'small'], frames: 10, date: '2026-11-13', media: '209159:1f8343b98f2a', poster: '19386:1f9cad6aaa70', note: 'rosto do soldado e o lampião' }, // KINEO-HOME-10-CLIPES-1311
  '/previews/galeria/anuncio-burger-camera-lenta.mp4': { focus: '50% 72%', shapes: ['big', 'small'], frames: 10, date: '2026-11-13', media: '375485:66d443754293', poster: '32770:da6991932536', note: 'hambúrguer e prato; a mão entra de cima' }, // KINEO-HOME-10-CLIPES-1311
  '/previews/galeria/invasor-de-campo.mp4': { focus: '50% 33%', shapes: ['big', 'small'], frames: 12, date: '2026-11-18', media: '521053:4cc3f8e5fafb', poster: '24974:4cf3a0da302d', note: 'KINEO-PITCH-AMIGO-1811 [dono 18/11 ~22:27: "eu quero aquela foto do meu amigo… pode colocar"] — o vídeo de 14/11 (docs/decisoes-1311/recreate-reel-CABELO-NOVO-INTEIRO-1411.mp4), 5,9–8,1 s (drible com a bola) + 16,75–18,35 s (rosto de frente), quadro inteiro 720×1280 reduzido a 540×960, sem jogador nem camisa na janela; pôster = o quadro de 2,75 s (rosto de frente). Antes (KINEO-HOME-PITCH-1611): teste pago 12,17–15,4 s; pôster = o quadro de 1,6 s (sentado, rosto de frente); foco 50% 40% → 50% 33%: cabeça com respiro em todo quadro na janela verde; deitado no começo, os sapatos saem por baixo na janela deitada do computador' }, // KINEO-HOME-PITCH-1611
  // ── effect ──
  '/previews/efeito-bring_to_life.mp4': { focus: '50% 38%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '1420674:1825f976f45f', poster: '68300:a5ffe504b0c7', note: 'foco 50% 45% → 50% 38%' },
  '/previews/efeito-cinematic_slowmo.mp4': { focus: '50% 28%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '1859783:d0c082d76f2d', poster: '126396:fea03a7be3d0', note: 'foco 50% 45% → 50% 28%' },
  '/previews/efeito-color_burst.mp4': { focus: '50% 15%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '2209143:862f5160e23b', poster: '55854:d07ef9e6a3ba', note: 'foco 50% 45% → 50% 15%' },
  '/previews/efeito-dollar_rain.mp4': { focus: '50% 25%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '1608353:733465679225', poster: '65576:cd01a061535d', note: 'foco 50% 45% → 50% 25%' },
  '/previews/efeito-giant_product.mp4': { focus: '50% 28%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '1057359:cc5d07275bde', poster: '76690:aae058237d3e', note: 'foco 50% 45% → 50% 28%' },
  '/previews/efeito-hug.mp4': { focus: '50% 22%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '1016262:3a490d8045cc', poster: '35204:eb241a6ed398', note: 'foco 50% 45% → 50% 22%' },
  '/previews/efeito-kiss.mp4': { focus: '50% 22%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '1457341:d55f7b3581ef', poster: '56456:831e7afc95d6', note: 'foco 50% 45% → 50% 22%' },
  '/previews/efeito-melt.mp4': { focus: '50% 33%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '745117:dc103431edc9', poster: '31784:316f9a4be9e4', note: 'foco 50% 45% → 50% 33%' },
  '/previews/efeito-muscle_surge.mp4': { focus: '50% 22%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '1311197:7856b3176a27', poster: '52128:833ee6c6d4bd', note: 'foco 50% 45% → 50% 22%' },
  '/previews/efeito-pet_bee.mp4': { focus: '50% 12%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '1753179:49c4e3c00617', poster: '50928:1a0b668fbfcb', note: 'foco 50% 45% → 50% 12%' },
  '/previews/efeito-pet_lion.mp4': { focus: '50% 14%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '1648054:4083159bdce7', poster: '57404:6625da1ab7e4', note: 'foco 50% 25% → 50% 14%' },
  '/previews/efeito-pet_xmas_angel.mp4': { focus: '50% 18%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '2106700:e3730ee4cf41', poster: '51430:0855e13bb83a', note: 'foco 50% 30% → 50% 18%' },
  '/previews/efeito-pet_xmas_tree.mp4': { focus: '50% 8%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '1233330:531e62e7d585', poster: '51716:9fa2e14cb518', note: 'foco 50% 25% → 50% 8%' },
  '/previews/efeito-product_360.mp4': { focus: '50% 32%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '753315:2ad29e95e47e', poster: '40116:f0b61bea439a', note: 'foco 50% 45% → 50% 32%' },
  '/previews/efeito-restore_old_photo.mp4': { focus: '50% 22%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '2262747:2ebf4977b7a6', poster: '48556:81c84c1c2545', note: 'foco 50% 45% → 50% 22%' },
  '/previews/efeito-santa_cartoon.mp4': { focus: '50% 10%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '1167366:56b4a58c1314', poster: '34248:502e7618d481', note: 'foco 50% 25% → 50% 10%' },
  '/previews/efeito-secret_cake.mp4': { focus: '50% 40%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '597254:3cfe44ae00c6', poster: '43092:8353d4924602', note: 'foco 50% 45% → 50% 40%' },
  '/previews/efeito-snow_globe.mp4': { focus: '50% 8%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '1555343:e65ab1448f5d', poster: '75770:eb76e05432d5', note: 'foco 50% 35% → 50% 8%' },
  '/previews/efeito-storm_behind.mp4': { focus: '50% 40%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '957518:9db98c159094', poster: '56460:fa0edd769086', note: 'foco 50% 45% → 50% 40%' },
  '/previews/efeito-wings.mp4': { focus: '50% 18%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '648565:2eea5ebe5118', poster: '24972:a786a99f9a01', note: 'foco 50% 45% → 50% 18%' },
  '/previews/efeito-zoom_out_earth.mp4': { focus: '50% 45%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '2195424:d884f7796e45', poster: '42178:f150e4f64145' },
  // ── style ──
  '/ads-styles/beach_ad.mp4': { focus: '50% 45%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '198773:5ac90d82dff5', poster: '14451:23df52b13e9d' },
  '/ads-styles/boom_drop.mp4': { focus: '50% 38%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '293094:a1dc833f77a9', poster: '39337:0d2a5a32e72a', note: 'foco 50% 45% → 50% 38%' },
  '/ads-styles/dishes_served.mp4': { focus: '50% 45%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '223890:97dd041e7568', poster: '28901:72999b370a28' },
  '/ads-styles/dreamlike_cloud.mp4': { focus: '50% 55%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '124802:ba3aa912e74e', poster: '14219:08de8379531f', note: 'foco 50% 45% → 50% 55%' },
  '/ads-styles/giant_product.mp4': { focus: '50% 45%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '165357:3986bab1ba03', poster: '28984:ac6a329a5887' },
  '/ads-styles/graffiti_ad.mp4': { focus: '50% 62%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '288642:e7f8dc0afd8c', poster: '37519:8bf2d5ca3db2', note: 'foco 50% 45% → 50% 62%' },
  '/ads-styles/lighting_ad.mp4': { focus: '50% 55%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '82408:c3ac1b1959ad', poster: '12834:e00da3e38186', note: 'foco 50% 45% → 50% 55%' },
  '/ads-styles/macaron_machine.mp4': { focus: '50% 45%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '253901:e4561e65c004', poster: '33408:bb7ed34273b8' },
  '/ads-styles/mechanical_assembly.mp4': { focus: '50% 40%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '193767:2bd73939a615', poster: '25635:b3f473825224', note: 'foco 50% 45% → 50% 40%' },
  '/ads-styles/naked_eye_3d_ad.mp4': { focus: '50% 45%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '288208:b8c89d070817', poster: '42935:97744d84e28a' },
  '/ads-styles/ocean_ad.mp4': { focus: '50% 45%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '287718:78ebcfd9c454', poster: '41712:b0557c62fd80' },
  '/ads-styles/package_explosion.mp4': { focus: '50% 60%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '216656:7bbcc2ba177a', poster: '18335:e66389007006', note: 'foco 50% 45% → 50% 60%' },
  '/ads-styles/parachute_delivery.mp4': { focus: '50% 45%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '234686:bdae88ff1bca', poster: '30380:406156da46e8' },
  '/ads-styles/poster_ad.mp4': { focus: '50% 50%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '209517:1d22a632e35d', poster: '40596:ec266dbc6858', note: 'foco 50% 45% → 50% 50%' },
  '/ads-styles/product_closeup.mp4': { focus: '50% 45%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '147373:fe78d2f9d713', poster: '17592:51c7adf31976' },
  '/ads-styles/shoal_surround.mp4': { focus: '50% 45%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '118414:5e3f2906b559', poster: '12501:22c71aa3d3c6' },
  '/ads-styles/supermarket_ad.mp4': { focus: '50% 45%', shapes: ['small'], frames: 10, date: '2026-11-09', media: '312309:31f484122972', poster: '49303:3d4e8d3070b5' },
  // ── image ──
  '/home-images/ad-01.webp': { focus: '50% 45%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '45544:7688391cd04f', poster: null, note: 'foco 50% 50% → 50% 45%' },
  '/home-images/ad-02.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '29154:e7362cab659d', poster: null },
  '/home-images/ad-03.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '17506:7ff92cdbf6f8', poster: null },
  '/home-images/ad-04.webp': { focus: '50% 38%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '42694:1b77cd6bb8d3', poster: null, note: 'foco 50% 50% → 50% 38%' },
  '/home-images/ad-05.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '39782:b67d63e7a931', poster: null },
  '/home-images/ad-06.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '34474:a453a986ae4c', poster: null },
  '/home-images/ad-07.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '12730:9b500fd6cca7', poster: null },
  '/home-images/ad-08.webp': { focus: '50% 41%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '79744:d837959ee506', poster: null, note: 'foco 50% 50% → 50% 41%' },
  '/home-images/ad-09.webp': { focus: '50% 37%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '20012:96ea38a2e2c0', poster: null, note: 'foco 50% 50% → 50% 37%' },
  '/home-images/ad-10.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '37454:a429e93cc4ab', poster: null },
  '/home-images/apple.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '22534:0ef693ec059d', poster: null },
  '/home-images/astronaut.webp': { focus: '50% 50%', shapes: ['wide'], frames: 1, date: '2026-11-09', media: '47236:31d388e9bb74', poster: null },
  '/home-images/boutique.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '94560:9284ff9689b5', poster: null },
  '/home-images/clock-blue.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '31138:8644f5255c1c', poster: null },
  '/home-images/clock-brass.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '112152:ddae347bcd31', poster: null },
  '/home-images/coffee.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '103230:89f8b1fb5f4b', poster: null },
  '/home-images/coworking.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '73594:6362b76de1c1', poster: null },
  '/home-images/cube.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '11988:3d4f5b64a4da', poster: null },
  '/home-images/lighthouse.webp': { focus: '50% 30%', shapes: ['wide'], frames: 1, date: '2026-11-09', media: '48938:8618cc84a03d', poster: null, note: 'foco 50% 50% → 50% 30%' },
  '/home-images/perfume-splash.webp': { focus: '50% 28%', shapes: ['wide'], frames: 1, date: '2026-11-09', media: '37042:a9e6190c3815', poster: null, note: 'foco 50% 50% → 50% 28%' },
  '/home-images/puddle.webp': { focus: '50% 32%', shapes: ['big'], frames: 1, date: '2026-11-09', media: '117724:4553765b7b37', poster: null, note: 'foco 50% 50% → 50% 32%' },
  '/home-images/raincoat.webp': { focus: '50% 44%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '43018:ad97786306a1', poster: null, note: 'foco 50% 50% → 50% 44%' },
  '/home-images/sneaker-white.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '10352:405b72707d87', poster: null },
  '/home-images/toycar.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '17046:aa8a3716fd05', poster: null },
  '/home-mosaic/alley.webp': { focus: '50% 50%', shapes: ['wide'], frames: 1, date: '2026-11-09', media: '28556:e0e65b52b280', poster: null },
  '/home-mosaic/boot-stream.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '65934:687cce786ffc', poster: null },
  '/home-mosaic/cabin.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '36662:b1e3e0de8bd5', poster: null },
  '/home-mosaic/camper.webp': { focus: '50% 50%', shapes: ['wide'], frames: 1, date: '2026-11-09', media: '16836:cf96f869ef08', poster: null },
  '/home-mosaic/canoe.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '21026:587bae0a1225', poster: null },
  '/home-mosaic/dog-sweater.webp': { focus: '50% 25%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '41312:cf7f1c56c409', poster: null, note: 'foco 50% 50% → 50% 25%' },
  '/home-mosaic/jelly.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '19250:4184f1051c74', poster: null },
  '/home-mosaic/matcha.webp': { focus: '50% 35%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '21030:852cc3342fa9', poster: null, note: 'foco 50% 50% → 50% 35%' },
  '/home-mosaic/mug-rain.webp': { focus: '50% 50%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '23106:042d77fc0c9f', poster: null },
  '/home-mosaic/perfume-snow.webp': { focus: '50% 37%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '52526:94a2e8ae00e5', poster: null, note: 'foco 50% 50% → 50% 37%' },
  '/home-mosaic/roses.webp': { focus: '50% 30%', shapes: ['small'], frames: 1, date: '2026-11-09', media: '29218:421c473bcb8f', poster: null, note: 'foco 50% 50% → 50% 30%' },
}  // KINEO-ADS-FALADOS-1111 — skincare, caneca e manta saíram da vitrine (trocados pelos 3 falados): as linhas deles estão no histórico (961a0a4da^) para a volta.

