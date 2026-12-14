// KINEO-CASA-FICHA-SEM-LETRAS-0211 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — revisão dos 20 vídeos do dia
// da casa (Seedance 1.5, 60 s, "Use my script as is", nota média 5,4): (1) a palavra solta virava a imagem ("3D models" → trem de
// brinquedo, "winged shoe" → salto alto dourado, "Earhart" → homem); (2) época e lugar errados (Basílica de São Pedro em 392,
// Capitólio dos EUA na posse do JK, poste elétrico em Pompeia); (3) letra e número inventados na tela (placar, "11.350 × 11.450",
// "Erik's Ihord") e o Trump na cena final sem estar no roteiro.
// 0211b (revisão de f496d9a3e, simplificação): SÓ regra de ESCRITOR. Saíram a leitura de "um cenário do filme" (um "<lugar>, <era>"
// forçado quebrava roteiro de várias épocas: Lídia 600 a.C. → Bitcoin) e a cauda no prompt de difusão (brigava com garantirAcaoCentral,
// nomeava "placar"/"político" em motor sem negative_prompt e podia passar do teto de 2.500 do Veo/Kling 3). Os escritores (descritor
// clássico e planejador hollywood) já leem o roteiro inteiro: aqui fica UMA constante que todos importam. Nomear o proibido para o GPT
// que escreve a cena é seguro — ele não é um modelo de difusão.

// KINEO-OBJETO-NOMEADO-NO-PLANO-0412 [CEO 04/12, V10 — 11 de 60 filmes perdiam objeto nomeado no planejador; 07f13732 rótulos em russo]
export const OBJETO_NOMEADO_NO_PLANO_0412: boolean = true // desligar = false (origin/main byte a byte)
export const REGRA_OBJETO_NOMEADO_0412 =
  '- KINEO-OBJETO-NOMEADO-0412 NAMED OBJECTS & ENGLISH LABELS: never omit a concrete physical object named in the narration or visual hint (such as a logbook, book, scroll, sign, credit card, bill, ring, cup of coffee, yacht or private jet), never write "with no signs or objects", and never replace it with a vague substitute ("seal" for "ring"). If the object normally bears text, keep the physical object clearly visible in the FIRST sentence — closed, angled from the side, blank back facing the camera, or with out-of-focus surface so no writing is legible. Always write every visual shot description and visual label in English, even when the narration or visual hint is in Russian, Portuguese, Spanish or another language.'

/** Regras para quem ESCREVE a descrição visual de cada cena (linhas "- ..."), iguais em todo escritor de filme. */
export const REGRAS_DO_ESCRITOR_DE_CENAS = [
  '- Check each shot against its own line before returning it. Open on the requested subject doing the first visible action with the specified object. State that beat first, before camera or atmosphere. Keep actor and recipient distinct. Carry the changed state into the next shot. Preserve stillness, reveals, handoffs and explicit scene changes. If the line is dialogue or abstract, use a compatible visible beat from the request. Never draw speech as lettering.',
  "- KINEO-CASA-FICHA-0211 MEANING: show what each narration line MEANS in the context of the whole script, never a loose word taken literally: a real person named in the script keeps that person's gender, age and era; a technical or figurative term is shown as what it means in the story, never as a toy, a prop or an unrelated object; never add people, couples or events the script does not mention.",
  '- KINEO-CASA-FICHA-0211 ERA AND PLACE PER SCENE: each scene happens in the era and place the narration is talking about AT THAT MOMENT (when the narration moves to another time or place, the scene moves with it; when it does not, keep the same setting as the previous scene). Architecture, clothing, vehicles, tools, light sources, religious symbols, plants and landscape must exist in that scene\'s era and place — nothing built or invented later, nothing from another country, climate or religion.',
  '- KINEO-CASA-FICHA-0211 NO TEXT, NO PUBLIC FIGURES: never write on-screen text, letters, numbers, signs, posters, inscriptions or scoreboards into a shot description, and never describe a recognisable real public figure (politician, celebrity) that the narration does not name.',
  // KINEO-CENA-BATE-COM-FALA-0311 [TRAVA 8.2 — fundador 03/11, Canal do Revisor: "quero consertar tudo agora… inclusive daqueles
  // que baixaram"] — 6 defeitos da mesma família (cena que não mostra o que a fala diz), em filmes de 4 motores: "a family of
  // four" com 5 pessoas e uma mulher fora do roteiro (manobiayousaf, Seedance), "a waterproof bag" que nunca aparece (idem), o
  // fecho "céu da Europa claro à meia-noite" virando explosão (historyhideshere), os "três corações" como bolhas por fora do
  // polvo (Vinicius, Kling 4) e "set a budget" virando broto em moedas (raisajan626, Kling 4). Regra de ESCRITOR, uma vez, em
  // todo escritor (descritor clássico e planejador hollywood) — o motor só recebe a descrição já certa.
  '- KINEO-CENA-BATE-COM-FALA-0311 COUNT: when the narration line gives a number of people, animals or objects ("a family of four", "three hearts", "two ships"), the shot shows exactly that number and the description states the number in words ("exactly four people: a mother, a father and two children").',
  '- KINEO-CENA-BATE-COM-FALA-0311 NAMED OBJECT: an object the narration line names as its point ("a waterproof bag", "a first-aid kit") is the clear, visible main subject of that shot, described concretely (what it looks like, who holds it, where it is); never replace it with a generic table, papers or an unrelated object.',
  '- KINEO-CENA-BATE-COM-FALA-0311 NO EXTRA PEOPLE: never add a person the script does not describe (no narrator-character, detective, passer-by, woman or man "for atmosphere"); when a line has no person in it, show the place, object, animal or phenomenon itself. The film\'s own host or a character sheet you were given is not an extra person.',
  '- KINEO-CENA-BATE-COM-FALA-0311 ACTIONS: when a line tells the viewer to DO something ("set a budget", "cut expenses", "store water", "pack the bag"), show a person doing exactly that concrete action with the real objects involved, never a symbolic stand-in (coins with a sprout, a piggy bank, an abstract chart).',
  '- KINEO-CENA-BATE-COM-FALA-0311 INSIDE THE BODY: a fact about an internal organ or anatomy (hearts, lungs, brain, bones) shows the whole animal or body intact, with the organ suggested by a soft glow or a subtle x-ray view INSIDE the body; organs never appear outside, floating or growing out of the body.',
  '- KINEO-CENA-BATE-COM-FALA-0311 LAST SHOT: the final shot shows literally what the final narration line says (its subject, place, light and time of day); never a dramatic generic image that contradicts it, such as an explosion for a calm sky or night for a line that says daylight.',
  // KINEO-FECHO-ABERTURA-0311 [TRAVA 8.2 — fundador 03/11: "vamos pegar todos esses defeitos que já são conhecidos e arrumar todos,
  // universalizar"] — 9 primeiros filmes com o fim fraco/repetido ("abre e fecha com o mesmo plano", Kling 4 da escotilha; Vênus com a
  // mesma galáxia nos 3 últimos quadros). A regra "o fecho não repete a abertura" (be6d3af37, KINEO-CENA-ACAO-LADO-3110) vivia só no
  // descritor clássico (generateCinematicDescriptions); o planejador hollywood (lib/hollywood/router.ts) lê ESTA lista e não a via.
  // Agora é comum a todo escritor. A rede determinística (última cena quase igual à 1ª → eixo do desfecho) já é universal em
  // prepararQualidadeDoFilme (lib/cinematic/filmQuality.ts), que roda nas duas estradas.
  '- KINEO-FECHO-ABERTURA-0311 CLOSING SHOT DIFFERS FROM THE OPENING: the last shot shows how the story ends, in a different place, moment, shot size or camera angle from the first shot; never repeat the opening image (same subject in the same place with the same framing). When a host opens and closes the film speaking to the lens, the closing host shot uses a different shot size and a different spot of the same setting.',
  // KINEO-PRONOME-NO-QUADRO-0412 [CEO 04/12, ENSAIO-PARTE-A-N4-0412.md A3 c2 + V14]: "Then he climbed the stairs" virou escada vazia "as if inviting someone".
  '- KINEO-PRONOME-NO-QUADRO-0412 PRONOUNS: when a narration line uses a personal pronoun ("he", "she", "they") referring to a named character from the previous line, show that character visibly performing the action in the shot; never replace them with an empty room, staircase or object "as if inviting someone".',
  ...(OBJETO_NOMEADO_NO_PLANO_0412 ? [REGRA_OBJETO_NOMEADO_0412] : []),
].join('\n')
