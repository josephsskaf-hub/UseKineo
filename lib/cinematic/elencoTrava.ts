// ═══ KINEO-ELENCO-TRAVA-0311 — o personagem nomeado NÃO troca entre as cenas ═══════════════════════════════════════════
//
// Caso real (02/11 19:03 UTC, youbykh, espanhol, filme grátis de 15 s, Kling 4 → Seedance 1.5, generation fb31ffa6, render 58ad28e8):
// "un perro pequeño … una niña perdida". O cachorro realista azul virou pelúcia 3D e a menina da cena 2 era outra menina. Causas
// confirmadas no código e nos eventos:
//   (a) o still-com-folha da cena 2 estourou o prazo do edit (motivos_still {ok:2, provider_timeout:1}) e a cena saiu do still FLUX de
//       texto puro — sem a folha da menina e sem a ficha no prompt (cenas_com_ficha_no_prompt [1,3]; juiz do plano: plano 2 'sem_ficha');
//   (b) o portão do filme grátis refez UMA cena com o MESMO payload assinado (o mesmo still como 1º quadro): quem nasceu sem a folha
//       renascia sem a folha — e a escolha da cena seguia o quadro "depois da troca", não a cena que ficou sem referência;
//   (c) a ficha não travava o ESTILO: o cachorro sem cor no texto ganhou a cor sorteada do conto infantil ("sky blue") e o "drawn in a
//       soft friendly cartoon style", que a trava do filme fotorreal reescreveu como "drawn in a soft friendly photorealistic,
//       ultra-detailed with a rounded body" — cachorro azul de desenho num filme fotorreal = o motor oscila entre bicho e pelúcia;
//       e o pedido original ("Estilo animación cinematográfica 3D familiar") nunca chegou ao look: só o roteiro estruturado era lido;
//   (d) a ficha da menina tinha 6 palavras do autor, sem cabelo/idade/pele/roupa: cada cena desenhava a sua menina.
//
// Este módulo é PURO (a rede da leitura das âncoras é injetada) e serve TODAS as estradas que usam ficha:
//   1. travarEstiloDaFicha — UMA linha de estilo explícita na ficha (fotorreal: "a real … filmed in photorealistic live action";
//      desenho: o mesmo desenho do filme em toda cena), sem o "cartoon style" infantil e sem a cor sorteada num filme fotorreal.
//      Só frase POSITIVA no prompt (o motor sem negative_prompt desenha o que se proíbe — revisão de 7372accfe).
//   2. fichaRala + âncoras — personagem humano/animal de descrição curta ganha âncoras de aparência LIDAS da folha (a imagem de
//      referência que gera todo still), uma vez por filme, e elas viajam verbatim em toda cena. Nunca nome de pessoa real/famosa.
//   3. vizinhaDoElenco — o still-com-folha que falhou duas vezes (prazo/fornecedor) usa o still aprovado mais próximo do MESMO
//      elenco; sem nenhum, a cena segue em texto, com a ficha inteira (estilo + âncoras) no prompt.
//   4. garantirFichasNoPrompt / trocasDaFicha — toda cena com personagem carrega a ficha travada; a ficha antiga (inclusive a forma
//      reescrita pela trava de estilo do filme) é trocada pela nova em todo prompt já escrito.
//   5. cenaSemReferencia — o portão do filme grátis prefere refazer a cena que nasceu sem a referência e refaz o still com a folha.
// Guardião: scripts/test-elenco-trava-0311.mjs (o caso youbykh com a forma real: 3 cenas, 1 still estourado, troca de identidade).
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { DRAWN_LOOK_PATTERNS, semEstiloNegado, deriveStyleAnchor, type StyleAnchor } from '@/lib/cinematic/sceneStyle'
import { isPreviewStyleCue } from '@/lib/cinematic/characterVoiceAvailable'
import { formatoDoPedidoInteiro2612 } from '@/lib/cinematic/formatoInteiro2612' // KINEO-FORMATO-DO-PEDIDO-INTEIRO-2612
import { CLAUSULA_FICHA, figuraConhecida } from '@/lib/cinematic/personagemAjuste' // KINEO-CASCA-E-GENTE-NA-LINHA-0312: + figuraConhecida
import { ESTILO_INFANTIL, figuraFiel, ANATOMIA_PELA_ESPECIE_0312, CASCO_0312_RE, COBRA_0312_RE, REPTIL_0312_RE, AVE_0312_RE, ANFIBIO_0312_RE, PEIXE_0312_RE, CETACEO_0312_RE, POLVO_0312_RE, ARANHA_0312_RE, LAGARTA_0312_RE, INSETO_ALADO_0312_RE, INSETO_0312_RE } from '@/lib/cinematic/seresFieis' // KINEO-CASCA-E-GENTE-NA-LINHA-0312: + figuraFiel · KINEO-ANATOMIA-PELA-ESPECIE-0312: + a anatomia pela espécie
import { fichaSemData2512 } from '@/lib/cinematic/epocaSemData2512'
import { fotoComFichaLigada2612, tipoPelaPalavra2612 } from '@/lib/cinematic/figurasDaFoto2612' // KINEO-FOTO-COM-FICHA-2612
import { roupaDeQuem2612 } from '@/lib/cinematic/roupaDaDecada2612' // KINEO-ROUPA-DA-DECADA-2612
import { epocaDaHistoria, pistasDaEpoca, trocarModernidades, generoDoNome, type Epoca } from '@/lib/cinematic/elencoEpoca' // KINEO-EPOCA-NA-FICHA-0311 · KINEO-PELO-SO-EM-HOMEM-0312: + generoDoNome

export const MARCA_ELENCO_TRAVA = 'KINEO-ELENCO-TRAVA-0311'
export const ELENCO_TRAVA_VERSAO = 'elenco_trava_v1'

const limpa = (s: string) => String(s ?? '').replace(/\s+/g, ' ').trim()
const escapaRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// ═══ 0. O LOOK do filme lê também o PEDIDO original ═══════════════════════════════════════════════════════════════════
/**
 * O pedido de DESENHO explícito da ideia — só ele vira look (revisão de f009126dc). Da ideia NÃO valem o "animated"/"animation" solto
 * ("an animated debate about taxes" é um debate acalorado, não desenho), "black and white" nem "fairy tale": vale "3D animation",
 * "animated film/style", "cartoon", "Pixar", "anime", "desenho animado", "animación", "animação", "estilo animado"… O roteiro em si
 * continua lido pela régua de sempre (deriveStyleAnchor). Menção negada ("no cartoon") não conta.
 */
const PEDIDO_DE_DESENHO_RE: RegExp[] = [
  ...DRAWN_LOOK_PATTERNS.filter((re) => !/\(animated\|animation\|anime\|manga/.test(re.source)), // a lista da casa sem o padrão do "animated/animation" solto
  /\b(?:anime|manga|claymation|stop[- ]motion|dreamworks|2d animat(?:ed|ion)|comic book style)\b|\b(?:animated|animation)\s+(?:style|look|film|movie|series|short|cartoon)\b|\bin (?:an? )?(?:animated|animation) style\b/i,
  /(?<![\p{L}])(?:estilo animado|estilo de animación|estilo de animação|desenho 3d|dibujo 3d)(?![\p{L}])/iu,
]
export function pedidoDeDesenhoDaIdeia(ideiaOriginal: unknown): string {
  const ideia = typeof ideiaOriginal === 'string' ? semEstiloNegado(limpa(ideiaOriginal).slice(0, 600)) : ''
  if (!ideia) return ''
  return [...new Set(PEDIDO_DE_DESENHO_RE.map((re) => ideia.match(re)?.[0] ?? '').filter(Boolean))].join(', ')
}
/**
 * O texto que decide o look: o roteiro despachado + o pedido de desenho EXPLÍCITO da ideia de onde ele nasceu (body.original_idea, que o
 * Studio só manda quando o roteiro despachado é exatamente o que a ideia gerou). "Estilo animación cinematográfica 3D familiar" vivia só na
 * ideia: o roteiro estruturado em espanhol não citava estilo nenhum e o filme nascia fotorreal. Sem pedido explícito: o roteiro, byte a byte.
 */
export function textoDoLook(prompt: string, ideiaOriginal: unknown, pedidoInteiro?: unknown): string {
  // On checkout resume the entire original_idea can be a single normalized visual cue.
  if (isPreviewStyleCue(ideiaOriginal)) return `${prompt}\n${ideiaOriginal}`
  const pedido = pedidoDeDesenhoDaIdeia(ideiaOriginal)
  if (!pedido) {
    // KINEO-FORMATO-DO-PEDIDO-INTEIRO-2612 — a tela corta a ideia em 600 letras; o estilo dito depois disso (ou numa forma fora da lista) entra aqui
    const inteiro = formatoDoPedidoInteiro2612(typeof pedidoInteiro === 'string' && pedidoInteiro.trim() ? pedidoInteiro : ideiaOriginal)
    return inteiro ? `${prompt}\n${inteiro}` : prompt
  }
  // pedido explícito que a régua do look não conhece ("estilo animado"): vai junto a forma que ela conhece (o desenho padrão da casa)
  return deriveStyleAnchor(pedido).look === 'photoreal' ? `${prompt}\n${pedido}, animated film` : `${prompt}\n${pedido}`
}
/** O texto inteiro do pedido (roteiro + ideia) — onde se procura a cor que o CLIENTE disse. */
export function textoDoPedido(prompt: string, ideiaOriginal: unknown): string {
  const ideia = typeof ideiaOriginal === 'string' ? limpa(ideiaOriginal).slice(0, 600) : ''
  return ideia ? `${prompt}\n${ideia}` : prompt
}

// ═══ 1. A LINHA DE ESTILO da ficha ═════════════════════════════════════════════════════════════════════════════════════
/** As cores que a ficha determinística SORTEIA no conto infantil (lib/cinematic/folhaDePersonagem CORES). */
export const CORES_SORTEADAS = ['bright green', 'sky blue', 'warm orange', 'soft purple', 'sunny yellow', 'teal'] as const
/** A palavra-base de cada cor sorteada, nas línguas da casa — se o PEDIDO diz a cor, ela é do cliente e fica. */
const COR_DITA: Record<(typeof CORES_SORTEADAS)[number], RegExp> = {
  'bright green': /(?<!\p{L})(?:green|verde|vert|grün)(?!\p{L})/iu,
  'sky blue': /(?<!\p{L})(?:blue|azul|bleu|blau|blu|celeste)(?!\p{L})/iu,
  'warm orange': /(?<!\p{L})(?:orange|naranja|laranja|arancione)(?!\p{L})/iu,
  'soft purple': /(?<!\p{L})(?:purple|violet|lilac|morado|roxo|púrpura|lila|viola)(?!\p{L})/iu,
  'sunny yellow': /(?<!\p{L})(?:yellow|amarillo|amarelo|jaune|gelb|giallo)(?!\p{L})/iu,
  'teal': /(?<!\p{L})(?:teal|turquoise|turquesa|verde-azulado)(?!\p{L})/iu,
}
/** O "drawn in a soft friendly cartoon style…" do conto infantil — e a forma que a trava do filme fotorreal reescreve. */
const ESTILO_INFANTIL_RE = /,?\s*drawn in a soft friendly [^,;.]*?with a rounded body and big expressive eyes/i
/** A marca de que a ficha já tem a linha de estilo (idempotente). */
const LINHA_FOTORREAL_RE = /filmed in photorealistic live action/i
const LINHA_DESENHO_RE = /the same character design in every scene/i

export function filmeFotorreal(style: Pick<StyleAnchor, 'look'>): boolean {
  return style.look === 'photoreal' || style.look === 'noir'
}

/** A espécie que a ficha diz ("a small dog with true dog anatomy" → "dog"). */
function especieDaFicha(f: Pick<FichaDePersonagem, 'nucleo' | 'canonica'>): string {
  const m = /\bwith (?:true|realistic) ([a-z-]+) anatomy\b/i.exec(f.canonica)
  const e = (m?.[1] ?? f.nucleo ?? 'animal').toLowerCase()
  // KINEO-BICHO-COM-NOME-1411 [CEO 14/11, lote 2, caso F] — "collie mix" deixava o núcleo "mix" e a ficha dizia "a real living mix": a palavra de
  // mistura não é espécie; vale a palavra antes dela na ficha ("collie"), ou "dog" se a ficha não a disser.
  // v2 (revisão independente 14/11, bloqueio 2): nunca o artigo ("a mix with a brown coat" saía "a real living a"); "a mixed-breed dog" = "dog".
  if (/^(?:mix|mixed|cross|crossbreed|mutt|breed)$/.test(e)) {
    const depois = /\bmixed[\s-]+breed\s+([a-z-]+)/i.exec(f.canonica)?.[1]?.toLowerCase() // "a mixed-breed dog" → dog
    if (depois && !/^(?:with|and|of|in|from|named|called)$/.test(depois)) return depois
    const antes = /\b([a-z-]+)[\s-]+(?:mix|cross|crossbreed)\b/i.exec(f.canonica)?.[1]?.toLowerCase() // "collie mix" → collie
    return antes && !/^(?:a|an|the|one|this|that|his|her|their|its|my|our|your|old|young|little|small|big|large|shaggy|scruffy|fluffy|cute|tiny|lovely|sweet|brown|black|white|grey|gray|golden|tan|mixed|\d[\w-]*|[a-z]+-year-old)$/.test(antes) ? antes : 'dog'
  }
  return e
}

// ═══ KINEO-CASCA-E-GENTE-NA-LINHA-0312 [dono 03/12: "deixe os motores nota média 8, 8,5"; diagnóstico docs/semana-3/MOTORES-NOTA-8-CAUSAS-0312.md, C4(e)] ═══
// Nº 21: "a real living shrimp filmed in photorealistic live action, natural fur" e o motor fez lagosta: o bicho de casca caía em "natural fur" (a lista
// de pele só tinha crab). Nº 27: o Noah, um homem, tipado 'criatura', virou "a living creature filmed in photorealistic live action". Agora (1) crustáceo
// e molusco de concha (shrimp, prawn, lobster, crab, crayfish, krill, barnacle, snail, clam, oyster, mussel, scallop) recebem "natural hard shell";
// (2) ficha 'criatura' cuja canônica descreve gente (man, woman, boy, girl, person, prophet, king…) e nenhum traço de não gente (god, angel, robot,
// monster, pele azul, asas, cauda…, ou figura fiel tipada criatura: Krishna, Shiva) recebe a linha de pessoa real. false = byte a byte o de 02/12.
export const CASCA_E_GENTE_NA_LINHA_0312: boolean = true // desligar = false
// [revisão Gemini 03/12, bloqueador 2] sem as âncoras ^…$: "mantis shrimp", "red shrimp", "sea snail", "king crab" caíam em pelo ou pele. "hermit" e "mantis"
// sozinhos saem (eremita é gente; louva-a-deus não tem concha): "hermit crab" e "mantis shrimp" entram pelo crab e pelo shrimp. + tortoise, beetle, scorpion.
const CASCA_0312_RE = /\b(?:shrimps?|prawns?|lobsters?|crabs?|crayfish|crawfish|krill|barnacles?|snails?|clams?|oysters?|mussels?|scallops?|tortoises?|beetles?|scorpions?)\b/
const GENTE_0312_RE = /\b(?:man|men|woman|women|boy|girl|person|human|guy|lady|gentleman|teenager|teen|child|kid|father|mother|grandfather|grandmother|husband|wife|son|daughter|prophet|patriarch|elder|king|queen|prince|princess|monk|priest|nun|shepherd|fisherman|farmer|sailor)s?\b/i
const NAO_GENTE_0312_RE = /\b(?:not a human|non-human|anthropomorphic|creature|monster|robot|android|cyborg|alien|ghost|spirit|zombie|vampire|demon|devil|angel|angelic|gods?|goddess|deity|divine|skeleton|skeletal|spectral|dragon|elf|elven|fairy|troll|goblin|ogre|orc|mermaid|merman|centaur|werewolf|minotaur|cyclops|titan|giant|dwarf|gnome|mascot|toy|puppet|plush|doll|statue|painting|tail|wings?|horns?|tentacles?|fur|furry|feathers?|scales|scaled|animal|beast|multiple arms|(?:four|six|eight|ten|many) arms|(?:blue|green|purple|grey|gray|golden|silver|red)[- ]skin(?:ned)?)\b/i
// [revisão Gemini 03/12, bloqueador 2] seres com palavra de gente que NÃO são gente (o golem, o gênio, a múmia, o boneco de neve, o homem de lata, a esfinge…):
// as espécies da própria tabela ANATOMIA_DO_SER (seresFieis) e o material de que o ser é feito. Na dúvida fica criatura, como em 02/12.
const NAO_GENTE_MATERIA_0312_RE = /\b(?:golems?|genies?|djinn|jinn|mumm(?:y|ies)|yetis?|sirens?|harp(?:y|ies)|sphinx(?:es)?|fauns?|satyrs?|nymphs?|scarecrows?|mannequins?|figurines?|gingerbread|lego|wooden|wood|stone|marble|clay|bronze|tin|iron|metal|plastic|snow|snowman|straw|shadow|smoke|smoke-bodied|hooves|talons|bandaged|(?:elephant|jackal|monkey|falcon|bull|lion|bird)[- ](?:head|headed|face|faced)|solid gold|of the sea)\b/i
/** A ficha 'criatura' é de gente (o Noah): a canônica descreve pessoa e nada de não gente; figura fiel tipada criatura (Krishna) nunca. */
export function criaturaQueEGente0312(f: Pick<FichaDePersonagem, 'tipo' | 'canonica'>): boolean {
  if (!CASCA_E_GENTE_NA_LINHA_0312 || f.tipo !== 'criatura') return false
  const c = String(f.canonica ?? '')
  const nome = c.split(/[,;:(]/u)[0] ?? ''
  if (figuraFiel(nome)?.tipo === 'criatura') return false
  if (figuraConhecida(nome)) return false // [revisão Gemini 03/12, bloqueador 2] Ganesha, Hanuman, Ravan, Anubis, Medusa… (FIGURAS_CONHECIDAS da casa)
  return GENTE_0312_RE.test(c) && !NAO_GENTE_0312_RE.test(c) && !NAO_GENTE_MATERIA_0312_RE.test(c)
}

// KINEO-ANATOMIA-PELA-ESPECIE-0312 [CEO 03/12, N2-d] — no filme fotorreal, o casco da tartaruga entra ("natural skin texture" só, sem casco);
// réptil e cobra fora da lista antiga (crocodilo, iguana, camaleão…) caíam em "natural fur": agora escama; ave fora da lista (puffin, flamingo,
// pardal…) caía em pelo: agora pena. O resto (mamífero, crustáceo, polvo, peixe) segue a regra de 02/12. Chave em seresFieis.
function coberturaPelaEspecie0312(esp: string): string | null {
  if (!ANATOMIA_PELA_ESPECIE_0312) return null
  if (CASCO_0312_RE.test(esp)) return 'natural hard shell, natural skin texture'
  if (COBRA_0312_RE.test(esp) || REPTIL_0312_RE.test(esp)) return 'natural scaly skin'
  if (AVE_0312_RE.test(esp)) return 'natural feathers'
  return null
}
// KINEO-COBERTURA-DE-TODO-GRUPO-0312 [CEO 03/12, N3-d; revisão Gemini do Pedido BA, ressalva 2d] — no filme fotorreal o N2-d ligou só casco, réptil,
// cobra e ave: 13 espécies (squid, salmon, tuna, trout, eel, koi, toad, salamander, bee, butterfly, ant, spider, orca) ainda iam ao motor com
// "natural fur". Agora os outros grupos de seresFieis entram, e SÓ onde a regra de 02/12 dava pelo: o que já tinha pele, casca ou pena fica igual
// (peixe, polvo, baleia e sapo da lista antiga seguem "natural skin texture"; crustáceo, caracol, besouro e escorpião seguem "natural hard shell";
// mamífero segue "natural fur"). false = byte a byte o N2-d.
export const COBERTURA_DE_TODO_GRUPO_0312: boolean = true // desligar = false
/** KINEO-LOUVA-A-DEUS-EXOESQUELETO-0412 [CEO 04/12, N3-h] — o louva-a-deus no filme fotorreal sai com "natural hard exoskeleton", não "natural fur".
 *  false = byte a byte o N3-d (fica em pelo). */
export const LOUVA_A_DEUS_EXOESQUELETO_0412: boolean = true // desligar = false
function coberturaDosOutrosGrupos0312(esp: string): string | null {
  if (!COBERTURA_DE_TODO_GRUPO_0312 || !ANATOMIA_PELA_ESPECIE_0312) return null
  if (CETACEO_0312_RE.test(esp) || POLVO_0312_RE.test(esp) || ANFIBIO_0312_RE.test(esp)) return 'natural skin texture'
  if (/\beels?\b/.test(esp)) return 'natural smooth wet skin and fins' // a enguia não tem escama à vista
  if (PEIXE_0312_RE.test(esp)) return 'natural wet scales and fins'
  // o louva-a-deus ficava de fora (N3-d): test-nota8-n1-0312 C4e.8 o travava em "natural fur". KINEO-LOUVA-A-DEUS-EXOESQUELETO-0412 (N3-h): o C4e.8 era
  // só a não regressão do "mantis shrimp" (Gemini, Pedido BC 04/12), sem intenção de pelo; agora ele é inseto como os outros.
  if (!LOUVA_A_DEUS_EXOESQUELETO_0412 && /\bmantis\b/.test(esp)) return null
  if (ARANHA_0312_RE.test(esp) || INSETO_0312_RE.test(esp)) return 'natural hard exoskeleton'
  if (INSETO_ALADO_0312_RE.test(esp)) return 'natural hard exoskeleton and delicate wings'
  if (LAGARTA_0312_RE.test(esp)) return 'natural soft segmented skin'
  return null
}
/** A linha de estilo, sempre POSITIVA: diz o que o personagem É, nunca o que ele não é. */
export function linhaDeEstilo(f: Pick<FichaDePersonagem, 'tipo' | 'nucleo' | 'canonica'>, style: Pick<StyleAnchor, 'look' | 'lookPhrase'>): string {
  if (filmeFotorreal(style)) {
    if (f.tipo === 'humano' || criaturaQueEGente0312(f)) return 'a real person filmed in photorealistic live action, natural skin texture and real fabric clothing' // KINEO-CASCA-E-GENTE-NA-LINHA-0312 — era: só f.tipo === 'humano'
    if (f.tipo === 'animal') {
      const esp = especieDaFicha(f)
      const coberturaAntiga0212 = CASCA_E_GENTE_NA_LINHA_0312 && CASCA_0312_RE.test(esp) ? 'natural hard shell' /* KINEO-CASCA-E-GENTE-NA-LINHA-0312 */ : /owl|bird|duck|penguin|parrot|eagle|hawk|chicken|hen|rooster|chick/.test(esp) ? 'natural feathers' : /turtle|frog|snake|lizard|crab|octopus|whale|dolphin|fish|shark|seal/.test(esp) ? 'natural skin texture' : 'natural fur'
      const coberturaDe0212 = (coberturaAntiga0212 === 'natural fur' ? coberturaDosOutrosGrupos0312(esp) : null) ?? coberturaAntiga0212 // KINEO-COBERTURA-DE-TODO-GRUPO-0312 — só onde a regra de 02/12 dava pelo
      const cobertura = coberturaPelaEspecie0312(esp) ?? coberturaDe0212 // KINEO-ANATOMIA-PELA-ESPECIE-0312
      return `a real living ${esp} filmed in photorealistic live action, ${cobertura} and true-to-life ${esp} size and proportions`
    }
    return 'a living creature filmed in photorealistic live action, with real textures, weight and natural light'
  }
  return `drawn in the film's own look (${limpa(style.lookPhrase).replace(/[,.;]+$/, '')}), the same character design in every scene`
}

/**
 * A ficha com o estilo travado. Filme fotorreal: sai o "cartoon style" infantil (inclusive a forma já reescrita) e sai a cor sorteada
 * que o pedido não disse; entra a linha fotorreal. Filme desenhado: entra a linha do desenho. Figura mítica e ficha já travada: só a
 * linha, se faltar. Idempotente.
 */
export function travarEstiloDaFicha(f: FichaDePersonagem, style: Pick<StyleAnchor, 'look' | 'lookPhrase'>, textoDoPedido: string): FichaDePersonagem {
  return fichaComRoupaDoPapel0312(travarComEpoca0312(f, style, textoDoPedido), textoDoPedido) // KINEO-ROUPA-DO-PAPEL-0312 — o estilo, a época e a roupa do papel
}
function travarComEpoca0312(f: FichaDePersonagem, style: Pick<StyleAnchor, 'look' | 'lookPhrase'>, textoDoPedido: string): FichaDePersonagem {
  const f2512 = fichaSemData2512(f, textoDoPedido) // KINEO-EPOCA-SEM-DATA-2512 — história antiga sem ano: a roupa de hoje que nós inventamos sai
  if (f2512 !== f) return travarSoEstiloDaFicha(f2512, style, textoDoPedido)
  return fichaNaEpoca(travarSoEstiloDaFicha(f, style, textoDoPedido), epocaDaHistoria(textoDoPedido)) // KINEO-EPOCA-NA-FICHA-0311 — o estilo E a época
}

// ═══ KINEO-ROUPA-DO-PAPEL-0312 [CEO 03/12, lista N2-c; MOTORES-NOTA-8-0312, acréscimo de 19:38] ═══
// Filme de teste de 03/12 (Gemini Omni, Mary Celeste): a ficha era "Elena Ward, Captain, exactly as the author wrote" — o papel escrito, nenhuma
// roupa — e a época da ficha dizia "19th-century dress: top hats, waistcoats, frock coats, long dresses and bonnets". A folha saiu de vestido
// longo de renda, a leitura da folha travou "wearing long olive dress with lace" e a capitã foi ao navio de vestido nas 3 cenas. Agora, quando a
// DESCRIÇÃO da ficha (o 1º trecho, sem o nome) diz um papel de uniforme inconfundível e nenhuma roupa, a ficha ganha logo depois da descrição
// (antes da folha ser gerada, então a folha, as âncoras e toda cena seguem) a roupa do papel, positiva. O capitão lê o pedido: navio/mar →
// uniforme de capitão de navio; avião → de comandante de voo; guerra → de oficial; senão, o de capitão. Roupa escrita pelo autor vence sempre.
// A roupa lida da folha (âncora) sai quando a ficha tem a roupa do papel: a imagem pode ter errado, o papel não. false = byte a byte o de 02/12.
export const ROUPA_DO_PAPEL_0312: boolean = true // desligar = false
const MARCA_ROUPA_DO_PAPEL = 'dressed for the role:'
const ROUPA_ESCRITA_0312_RE = /\b(?:wear(?:s|ing)?|dressed|clothes|clothing|outfit|costume|uniform|suit|spacesuit|coat|jacket|dress|gown|skirt|shirt|blouse|trousers|pants|jeans|robe|tunic|armou?r|apron|scrubs|overalls|helmet|cap|hat)\b/i
const PAPEIS_0312: ReadonlyArray<{ re: RegExp; roupa: (pedido: string) => string }> = [
  { re: /\b(?:captain|skipper)\b/i, roupa: (p) => /\b(?:spaceship|spacecraft|space station|starship|rocket|orbit|astronauts?)\b/i.test(p) ? 'a spaceship captain\'s flight uniform with mission patches'
    : /\b(?:ship|ships|sea|seas|ocean|sail|sails|sailing|sailor|boat|vessel|deck|crew|voyage|harbou?r|port|navy|naval|schooner|brig|brigantine|frigate|galleon|steamer|ghost ship)\b/i.test(p) ? 'a ship captain\'s uniform, a dark double-breasted coat with brass buttons and a peaked captain\'s cap'
    : /\b(?:plane|airplane|aeroplane|aircraft|airliner|jet|flight|cockpit|airline|airport|runway)\b/i.test(p) ? 'an airline captain\'s uniform, a dark jacket with gold-striped sleeves and a peaked pilot\'s cap'
    : /\b(?:army|war|soldiers?|battle|regiment|troops|platoon|battalion|front line|trench)\b/i.test(p) ? 'an army officer\'s uniform with rank insignia'
    : 'a captain\'s uniform coat with insignia and a peaked cap' },
  { re: /\b(?:astronauts?|cosmonauts?|spacewalker)\b/i, roupa: () => 'a white astronaut spacesuit with mission patches' },
  { re: /\b(?:firefighters?|fireman|firemen|firewoman)\b/i, roupa: () => 'firefighter turnout gear with reflective stripes and a firefighter\'s helmet' },
  { re: /\b(?:police officer|policeman|policewoman|cop|constable|sheriff)\b/i, roupa: () => 'a police uniform with a badge' },
  { re: /\b(?:nurse)\b/i, roupa: () => 'a nurse\'s uniform' },
  { re: /\b(?:surgeon)\b/i, roupa: () => 'surgical scrubs and a surgical cap' },
  { re: /\b(?:doctor|physician)\b/i, roupa: () => 'a doctor\'s white coat over plain clothes' },
  { re: /\b(?:chef)\b/i, roupa: () => 'a white chef\'s jacket and apron' },
  { re: /\b(?:sailor|seaman|deckhand)\b/i, roupa: () => 'a sailor\'s working clothes for the sea' },
  { re: /\b(?:pilot|aviator)\b/i, roupa: () => 'a pilot\'s flight uniform' },
  { re: /\b(?:soldier|sergeant|lieutenant|colonel)\b/i, roupa: () => 'a soldier\'s military uniform' },
  { re: /\b(?:judge)\b/i, roupa: () => 'a judge\'s black robe' },
]
// ═══ KINEO-PAPEL-FORA-DO-INGLES-0312 [CEO 03/12, N3-c; revisão Gemini do Pedido BA, ressalva 2c] ═══
// PAPEIS_0312 só lia inglês e não tinha o cavaleiro: "medieval knight", "enfermeira", "bombeiro", "juíza", "cavaleiro medieval" saíam sem roupa
// do papel (a folha inventava). Agora: (1) o cavaleiro (knight; "cavaleiro" só com sinal medieval, que em português também é quem monta a
// cavalo; "caballero" só "medieval/andante", que em espanhol é também "senhor"); (2) os papéis da tabela em português e espanhol, com a
// mesma roupa; (3) roupa escrita em português ou espanhol também vence; (4) o capitão lê no pedido o navio, a nave, o avião e a guerra em
// português e espanhol. "piloto" de corrida e "juiz" de futebol ficam de fora. false = byte a byte o N2-c (d28f26db6).
export const PAPEL_FORA_DO_INGLES_0312: boolean = true // desligar = false
const MEDIEVAL_0312_RE = /(?<!\p{L})(?:medieval|middle ages|castle|castles|sword|swords|armou?r|crusades?|crusaders?|templars?|round table|tournament|jousting|kingdom|king's|castelo|castelos|espada|espadas|armadura|cruzadas?|templ[áa]rios?|t[áa]vola redonda|torneio|reino|idade m[ée]dia|castillo|castillos|cruzados?|reino|edad media)(?!\p{L})/iu
const ROUPA_ESCRITA_PT_ES_0312_RE = /(?<!\p{L})(?:veste|vestindo|vestida|vestido|vestidos|roupa|roupas|uniforme|farda|traje|terno|casaco|jaqueta|camisa|camiseta|saia|calça|calças|jaleco|avental|capacete|chapéu|boné|armadura|toga|viste|vistiendo|ropa|abrigo|chaqueta|falda|pantalón|pantalones|bata|delantal|casco|sombrero|gorra)(?!\p{L})/iu
const pal = (s: string) => new RegExp(`(?<!\\p{L})(?:${s})(?!\\p{L})`, 'iu')
const PAPEIS_FORA_DO_INGLES_0312: ReadonlyArray<{ re: RegExp; roupa: (pedido: string, desc: string) => string | null }> = [
  { re: /\bknights?\b/i, roupa: () => 'a knight\'s steel plate armour with a cloth surcoat' },
  { re: pal('cavaleiros?|cavaleira|caballeros?'), roupa: (p, d) => MEDIEVAL_0312_RE.test(d) || /(?<!\p{L})caballeros? andantes?(?!\p{L})/iu.test(d) || (/(?<!\p{L})cavaleir/iu.test(d) && MEDIEVAL_0312_RE.test(p)) ?'a knight\'s steel plate armour with a cloth surcoat' : null },
  { re: pal('capitão|capitã|capitães|capitán|capitana'), roupa: (p) => PAPEIS_0312[0].roupa(p) },
  { re: pal('astronautas?|cosmonautas?'), roupa: () => 'a white astronaut spacesuit with mission patches' },
  { re: pal('bombeiros?|bombeiras?|bomberos?|bomberas?'), roupa: () => 'firefighter turnout gear with reflective stripes and a firefighter\'s helmet' },
  { re: pal('policial|policiais|policía|polícia|agente de polícia|agente de policía|xerife|sheriff'), roupa: () => 'a police uniform with a badge' },
  { re: pal('enfermeiras?|enfermeiros?|enfermeras?|enfermeros?'), roupa: () => 'a nurse\'s uniform' },
  { re: pal('cirurgiã|cirurgião|cirurgiões|cirujanas?|cirujanos?'), roupa: () => 'surgical scrubs and a surgical cap' },
  { re: pal('médicos?|médicas?'), roupa: () => 'a doctor\'s white coat over plain clothes' },
  { re: pal('marinheiros?|marinheiras?|marineros?|marineras?'), roupa: () => 'a sailor\'s working clothes for the sea' },
  { re: pal('pilotos?|pilota|aviador|aviadora'), roupa: (p, d) => /(?<!\p{L})(?:de (?:corrida|carro|fórmula|formula|moto|rali|carreras|kart)|race|racing|corrida|carreras|f1|fórmula 1|nascar|rally)(?!\p{L})/iu.test(`${d} ${p}`) ? null : 'a pilot\'s flight uniform' },
  { re: pal('soldados?|soldada|sargentos?|sargenta|tenente|teniente|coronel'), roupa: () => 'a soldier\'s military uniform' },
  { re: pal('juiz|juíza|juízes|juez|jueza|jueces'), roupa: (p, d) => /(?<!\p{L})(?:futebol|fútbol|football|soccer|partida|jogo|campo|árbitro|arbitro|torcida|estádio|estadio|gol|golo)(?!\p{L})/iu.test(`${d} ${p}`) ? null : 'a judge\'s black robe' },
]
// ═══ KINEO-ROUPA-REAL-E-FANTASIA-0512 [05/12, alerta 0412-2304-5df00c42 "Queen Whiskerina"] ═══
// Papéis reais e de fantasia (queen/king/prince/princess/emperor/empress/wizard/witch/pirate em EN/PT/ES) sem roupa escrita na ficha
// saíam sem figurino de papel e a folha/descrição inventava roupa moderna (jaqueta azul). false = origin/main byte a byte.
export const ROUPA_REAL_E_FANTASIA_0512: boolean = true // desligar = false
const ROUPA_REAL_ESCRITA_0512_RE = /(?<!\p{L})(?:crown|tiara|cloak|cape|coroa|corona|capa|manto)(?!\p{L})/iu
const PAPEIS_REAL_E_FANTASIA_0512: ReadonlyArray<{ re: RegExp; roupa: (pedido: string, desc: string) => string | null }> = [
  { re: pal('queens?|rainhas?|reinas?'), roupa: (p, d) => /(?<!\p{L})(?:queen\s+bee|drag\s+queen|beauty\s+queen|prom\s+queen|drama\s+queen|chess\s+queen|rainha\s+de\s+bateria|rainha\s+do\s+xadrez|reina\s+de\s+belleza)(?!\p{L})/iu.test(`${d} ${p}`) ? null : 'a royal gown and a golden crown' },
  { re: pal('kings?|reis?|rey|reyes'), roupa: (p, d) => /(?<!\p{L})(?:burger\s+king|chess\s+king|king\s+of\s+(?:pop|rock|comedy)|rei\s+do\s+(?:futebol|pop|xadrez)|rey\s+del\s+(?:pop|ajedrez))(?!\p{L})/iu.test(`${d} ${p}`) ? null : 'a royal crown and an embroidered velvet cloak over a tunic' },
  { re: pal('princess(?:es)?|princesas?'), roupa: () => 'a royal princess gown and a small tiara' },
  { re: pal('princes?|príncipes?|principes?'), roupa: () => 'a royal tunic and a velvet cloak' },
  { re: pal('empress(?:es)?|imperatriz(?:es)?|emperatriz|emperatrices'), roupa: () => 'an imperial robe and a golden crown' },
  { re: pal('emperors?|imperadores?|imperador|emperadores?|emperador'), roupa: () => 'imperial robes and a golden crown' },
  { re: pal('wizards?|magos?|feiticeiros?|hechiceros?'), roupa: () => 'flowing wizard robes and a pointed hat' },
  { re: pal('witch(?:es)?|bruxas?|brujas?'), roupa: () => 'dark layered witch robes and a pointed hat' },
  { re: pal('pirates?|piratas?'), roupa: () => 'a weathered pirate coat and tricorn hat' },
]
/** O pedido com os sinais do capitão em inglês (navio, nave, avião, guerra), quando ele os diz em português ou espanhol. Nada a somar = ''. */
function pistasDoCapitao0312(pedido: string): string {
  const p = String(pedido ?? '')
  return [
    pal('nave espacial|naves espaciais|espaçonave|estação espacial|estación espacial|foguete|cohete|órbita|astronautas?').test(p) ? 'spaceship' : '',
    pal('navio|navios|barco|barcos|veleiro|convés|tripulação|oceano|alto-mar|porto|marinha|buque|buques|velero|cubierta|tripulación|océano|puerto|armada|navio fantasma|barco fantasma|buque fantasma').test(p) ? 'ship' : '',
    pal('avião|aviões|aeronave|voo|cabine|cabine de comando|aeroporto|avión|aviones|vuelo|cabina|aeropuerto').test(p) ? 'airplane' : '',
    pal('exército|guerra|soldados|batalha|regimento|tropas|trincheira|ejército|batalla|regimiento|trinchera').test(p) ? 'war' : '',
  ].filter(Boolean).join(' ')
}
/** A roupa do papel escrito na descrição da ficha (null = nenhum papel de uniforme, ou o autor já disse a roupa). */
export function roupaDoPapel0312(f: Pick<FichaDePersonagem, 'nome' | 'tipo' | 'canonica' | 'origem'>, pedido: string): string | null {
  if (!ROUPA_DO_PAPEL_0312 || f.tipo !== 'humano' || (f.origem as string) === 'mitica') return null
  const c = String(f.canonica ?? '')
  if (c.includes(MARCA_ROUPA_DO_PAPEL)) return null
  const desc = c.split('; ')[0].replace(new RegExp(`^${escapaRe(f.nome)},?\\s*`, 'i'), '').replace(/\bexactly as the author wrote\b/gi, ' ')
  if (ROUPA_ESCRITA_0312_RE.test(desc)) return null
  if (PAPEL_FORA_DO_INGLES_0312 && ROUPA_ESCRITA_PT_ES_0312_RE.test(desc)) return null // KINEO-PAPEL-FORA-DO-INGLES-0312
  const pistas = PAPEL_FORA_DO_INGLES_0312 ? pistasDoCapitao0312(pedido) : '' // KINEO-PAPEL-FORA-DO-INGLES-0312
  const pedidoLido = pistas ? `${String(pedido ?? '')} ${pistas}` : String(pedido ?? '')
  const papel = PAPEIS_0312.find((p) => p.re.test(desc))
  if (papel) return papel.roupa(pedidoLido)
  if (!PAPEL_FORA_DO_INGLES_0312) return null
  for (const p of PAPEIS_FORA_DO_INGLES_0312) if (p.re.test(desc)) return p.roupa(pedidoLido, desc) // KINEO-PAPEL-FORA-DO-INGLES-0312 — o 1º papel que casa decide
  if (ROUPA_REAL_E_FANTASIA_0512 && !ROUPA_REAL_ESCRITA_0512_RE.test(desc)) {
    for (const p of PAPEIS_REAL_E_FANTASIA_0512) if (p.re.test(desc)) return p.roupa(pedidoLido, desc)
  }
  return null
}
/** A ficha com a roupa do papel logo depois da descrição (idempotente). */
export function fichaComRoupaDoPapel0312(f: FichaDePersonagem, pedido: string): FichaDePersonagem {
  const roupa = roupaDoPapel0312(f, pedido)
  if (!roupa) return f
  const [desc, ...resto] = f.canonica.split('; ')
  return { ...f, canonica: [desc, `${MARCA_ROUPA_DO_PAPEL} ${roupa}`, ...resto].join('; ') }
}
function travarSoEstiloDaFicha(f: FichaDePersonagem, style: Pick<StyleAnchor, 'look' | 'lookPhrase'>, textoDoPedido: string): FichaDePersonagem {
  let c = String(f.canonica ?? '')
  const fotorreal = filmeFotorreal(style)
  if (fotorreal ? LINHA_FOTORREAL_RE.test(c) : LINHA_DESENHO_RE.test(c)) return f
  if (fotorreal) {
    c = c.split(ESTILO_INFANTIL).join('').replace(ESTILO_INFANTIL_RE, '')
    if ((f.tipo === 'animal' || f.tipo === 'criatura') && f.origem !== 'autor') { // as palavras do cliente (origem 'autor') nunca perdem cor
      for (const cor of CORES_SORTEADAS) {
        if (COR_DITA[cor].test(textoDoPedido)) continue
        c = c.replace(new RegExp(`\\b(an?)\\s+((?:small|young|tiny|little)\\s+)?${escapaRe(cor)}\\s+`, 'i'), (m: string, _art: string, porte: string | undefined, offset: number, todo: string) => {
          const resto = porte ?? ''
          return `${/^[aeiou]/i.test(resto || todo.slice(offset + m.length)) ? 'an' : 'a'} ${resto}`
        })
      }
    }
    c = c.replace(/\s+—\s*$/, '').replace(/[\s,;]+$/, '')
  }
  return { ...f, canonica: `${c}; ${linhaDeEstilo({ ...f, canonica: c }, style)}` }
}

// ═══ KINEO-EPOCA-NA-FICHA-0311 [TRAVA 8.2 — fundador 03/11 pelo Canal do Revisor: "é o pior agora"] — a ficha veste a ÉPOCA ═══
// Caso (gustavoq.contato, 03/11 14:12 BRT, Kling 4 grátis 15 s, nota 7, não baixou): "1950: A pilot vanished over the Bermuda
// Triangle…" → o casting (origem 'modelo', 55 palavras) vestiu o piloto de jaqueta verde, JEANS e relógio de hoje, cabelo moderno; o
// sufixo de época ("Any person the shot describes wears…") vale para a cena, mas a ficha entra no prompt e vence. Mesma família:
// hansak.th (Petrov 1983 de moletom). A ficha de gente numa história de época (epocaDaHistoria: ano/década explícitos, sem "hoje")
// troca o que é de hoje pelo equivalente da década e ganha UMA linha positiva de figurino e cabelo do período. Serve as duas
// estradas (travarEstiloDoElenco: clássica pela policy, hollywood pela fichaDoProtagonista) — todos os motores. Idempotente.
const MARCA_EPOCA_NA_FICHA = 'period look:'
export function fichaNaEpoca(f: FichaDePersonagem, epoca: Epoca | null): FichaDePersonagem {
  if (!epoca || f.tipo !== 'humano' || (f.origem as string) === 'mitica') return f
  let c = String(f.canonica ?? '')
  if (c.includes(MARCA_EPOCA_NA_FICHA)) return f
  c = trocarModernidades(c, epoca).prompt
  const d = epoca.decada, rotulo = epoca.rotulo
  const troca = (re: RegExp, por: string, ate: number) => { if (d < ate) c = c.replace(re, por) }
  troca(/\b(?:skinny |ripped |blue |dark |light |slim )?(?:jeans|denim (?:jeans|pants|trousers))\b/gi, 'high-waisted wool trousers', 1960)
  troca(/\bdenim jacket\b/gi, 'wool jacket', 1960)
  troca(/\b(?:graphic |plain |white |black |grey |gray )?t-shirt\b/gi, 'buttoned collared shirt', 1960)
  troca(/\b(?:baseball cap|beanie|snapback)\b/gi, d >= 1900 ? 'fedora hat' : 'top hat', 1970)
  troca(/\b(?:smart ?watch|digital watch|modern (?:wrist)?watch|fitness tracker)\b/gi, 'leather-strap mechanical wristwatch', 2010)
  troca(/\b(?:modern|contemporary|trendy) (?:haircut|hairstyle)\b/gi, `${rotulo} hairstyle`, 2010)
  troca(/\b(?:undercut|fade haircut|man bun)\b/gi, `${rotulo} hairstyle`, 2010)
  troca(/\b(?:puffer jacket|windbreaker|track ?suit|athleisure)\b/gi, d >= 1900 ? `${rotulo} wool overcoat` : 'long wool coat', 1980)
  const quando = epoca.ano !== null ? `${epoca.ano}` : `the ${rotulo}`
  c = c.replace(/[\s,;]+$/, '')
  if (c.includes('natural features of ')) return { ...f, canonica: `${c}; ${MARCA_EPOCA_NA_FICHA} a person of ${quando} with period-accurate ${rotulo} hairstyle and clothing true to their own place and role` } // KINEO-ORIGEM-DO-ELENCO-0311 — a lista de roupa da década é ocidental (fedoras, trench coats); com origem na ficha, o figurino é o do lugar e do papel
  return { ...f, canonica: `${c}; ${MARCA_EPOCA_NA_FICHA} a person of ${quando} with period-accurate ${rotulo} hairstyle and clothing (${roupaDeQuem2612(pistasDaEpoca(epoca).roupa, { ficha: c, nome: f.nome, genero: f.genero ?? null, generoDoNome: generoDoNome(f.nome) })})` } // KINEO-ROUPA-DA-DECADA-2612 — sem fedora na mulher nem vestido no homem
}

/** O elenco inteiro com o estilo travado (mudou = alguma ficha trocou de texto). */
export function travarEstiloDoElenco(elenco: ReadonlyArray<FichaDePersonagem>, style: Pick<StyleAnchor, 'look' | 'lookPhrase'>, textoDoPedido: string, casa2612 = false /* KINEO-FOTO-COM-FICHA-2612 — a conta é da casa: vale a chave 'texto' */): { elenco: FichaDePersonagem[]; trocas: Array<[string, string]> } {
  const peloQueEle = fotoComFichaLigada2612('texto', casa2612) // o bebê e o boneco de palito marcados como bicho ganhavam pelo e quatro patas
  const novo = elenco.map((f) => travarEstiloDaFicha(peloQueEle ? tipoPelaPalavra2612(f, elenco) : f, style, textoDoPedido))
  return { elenco: novo, trocas: novo.flatMap((f, i): Array<[string, string]> => (f.canonica !== elenco[i].canonica ? [[elenco[i].canonica, f.canonica]] : [])) }
}

// ═══ 2. FICHA RALA + ÂNCORAS lidas da folha ═══════════════════════════════════════════════════════════════════════════
const ANCORA_HUMANA_RE = /\b(?:hair|bald|beard|skin|wearing|dress|shirt|t-shirt|jacket|coat|sweater|hoodie|jeans|trousers|skirt|uniform|years old|freckles)\b/i
const ANCORA_ANIMAL_RE = /\b(?:fur|coat|breed|spotted|striped|brindle|brown|black|white|golden|grey|gray|tan|ginger|cream|fluffy|short-haired|long-haired|collar)\b/i
const MARCA_ANCORAS = 'appearance anchors:'

/** Humano/animal cuja ficha não diz como ele É (cabelo, roupa, pelagem…) — cada cena desenharia o seu. Criatura/mítica: fora. */
export function fichaRala(f: Pick<FichaDePersonagem, 'tipo' | 'canonica' | 'nome'> & { origem: string }): boolean {
  if (f.origem === 'mitica' || (f.tipo !== 'humano' && f.tipo !== 'animal')) return false
  const c = String(f.canonica ?? '')
  if (c.includes(MARCA_ANCORAS)) return false
  const desc = c.replace(new RegExp(`^${escapaRe(f.nome)},\\s*`, 'i'), '').split(';')[0]
  return !(f.tipo === 'humano' ? ANCORA_HUMANA_RE : ANCORA_ANIMAL_RE).test(desc)
}

// KINEO-PELO-FACIAL-1211 [CEO 12/11 madrugada, Mona Lisa 1911: o Peruggia saiu de barba cheia numa cena e de bigode na outra, com a MESMA folha] — a
// leitura da folha não perguntava o pelo facial; sem ele no texto, cada imagem-chave sorteava. Agora a mesma chamada de visão (custo zero a mais) devolve
// "facial_hair", e a ficha de toda cena diz "clean-shaven" ou "thick dark moustache" igual.
export interface AncorasDeAparencia { idade: string; cabelo: string; pele: string; roupa: string; pelagem: string; porte: string; barba?: string }
/** Nome próprio, comparação com gente real, marca ou franquia: o campo inteiro sai (nunca inventa uma pessoa conhecida). */
const PROIBIDO_NA_ANCORA_RE = /\b(?:like|looks|resembl\w*|celebrit\w*|famous|actor|actress|singer|star|model|influencer|disney|pixar|marvel|dc|barbie|lego|brand|logo)\b/i
const campo = (v: unknown): string => {
  if (typeof v !== 'string') return ''
  const t = limpa(v).replace(/["“”]/g, '')
  if (!t || /^(?:n\/?a|none|unknown|not visible|not applicable|-)$/i.test(t)) return ''
  if (PROIBIDO_NA_ANCORA_RE.test(t) || /\b\p{Lu}\p{Ll}+\s+\p{Lu}\p{Ll}+/u.test(t)) return ''
  return t.toLowerCase().split(' ').slice(0, 9).join(' ').replace(/[^\p{L}\p{N}\s,'-]/gu, '').trim()
}
/** A resposta do modelo de visão, saneada. Ilegível ou vazia = null (a ficha fica como estava). */
export function lerAncoras(raw: string): AncorasDeAparencia | null {
  let j: Record<string, unknown>
  try { j = JSON.parse(String(raw ?? '')) as Record<string, unknown> } catch { return null }
  if (!j || typeof j !== 'object') return null
  const semPelo = typeof j.facial_hair === 'string' && /^(?:none|no(?:ne)?\s+facial\s+hair|no|clean[- ]?shaven|beardless)\b/i.test(limpa(j.facial_hair)) // KINEO-PELO-FACIAL-1211 — "none" vira "clean-shaven" (dizer que NÃO tem também trava)
  const a: AncorasDeAparencia = { idade: campo(j.age_range), cabelo: campo(j.hair), pele: campo(j.skin_tone), roupa: campo(j.clothing), pelagem: campo(j.coat), porte: campo(j.size), barba: semPelo ? 'clean-shaven' : campo(j.facial_hair) }
  return Object.values(a).some(Boolean) ? a : null
}
// KINEO-FICHA-IDADE-ESCRITA-1911 — B1(b) [CEO 19/11: "idade da folha só quando a idade está escrita no texto; a ROUPA FICA, desde que o tipo esteja
// certo"]. A folha é uma imagem que NÓS geramos: a idade lida dela ("10-12" no leão Aaron, c92b352b) é invenção quando o texto não a escreve, e ia a
// toda cena. Com o interruptor ligado, a idade da folha só entra quando o leitor do elenco achou a idade ESCRITA deste personagem (age_text, trecho
// literal conferido no texto); cabelo, barba, pele, roupa, porte e pelagem ficam como hoje. 'off' = a main byte a byte; 'internal' = só os 3 e-mails
// exatos do ensaio; 'public' só com revisor independente + prova paga + sim do dono. Guardião: scripts/test-segunda-leitura-da-gente-1911.mjs.
export type ModoFichaIdade1911 = 'off' | 'internal' | 'public'
export const FICHA_IDADE_ESCRITA_1911: ModoFichaIdade1911 = 'off' // 'public' só com revisor independente + prova paga + sim do dono
export const fichaIdadeLigada = (modo: ModoFichaIdade1911, contaDoEnsaio: boolean): boolean => modo === 'public' || (modo === 'internal' && contaDoEnsaio)
/** As âncoras sem a idade quando o texto não escreve a idade deste personagem; o resto fica. Só idade (nada mais) = null (a ficha fica como estava). */
export function ancorasComIdadeDoTexto(a: AncorasDeAparencia | null, idadeEscrita: boolean): AncorasDeAparencia | null {
  if (!a || idadeEscrita || !a.idade) return a
  const b: AncorasDeAparencia = { ...a, idade: '' }
  return Object.values(b).some(Boolean) ? b : null
}
const chaveDoNome = (n: unknown) => String(n ?? '').replace(/\s+/g, ' ').trim().toLowerCase().replace(/^the\s+/, '')
/** Os personagens cuja idade o TEXTO escreve, segundo o leitor do elenco (age_text conferido): nome, ou "the <papel>" sem nome. */
export function nomesComIdadeEscrita(elenco: { protagonist: { name: string | null; role: string | null; age_text?: string | null } | null; supporting: ReadonlyArray<{ name: string | null; role: string | null; age_text?: string | null }> } | null | undefined): Set<string> {
  if (!elenco) return new Set()
  return new Set([elenco.protagonist, ...elenco.supporting].filter((p) => !!p && !!String(p.age_text ?? '').trim()).map((p) => chaveDoNome(p!.name ?? p!.role)))
}
export const idadeEscritaDoNome = (escritas: ReadonlySet<string>, nome: string): boolean => escritas.has(chaveDoNome(nome))

/** A frase das âncoras (só o que a imagem mostrou). */
export function fraseDasAncoras(tipo: FichaDePersonagem['tipo'], a: AncorasDeAparencia): string {
  const partes = tipo === 'humano'
    ? [a.idade, a.cabelo, a.barba ? (a.barba === 'clean-shaven' ? 'clean-shaven' : `facial hair: ${a.barba}`) : '', a.pele ? `${a.pele.replace(/\s*skin$/, '')} skin` : '', a.roupa ? `wearing ${a.roupa.replace(/^wearing\s+/, '')}` : ''] // KINEO-PELO-FACIAL-1211
    : [a.porte, a.pelagem ? `${a.pelagem.replace(/\s*(?:fur|coat)$/, '')} coat` : '']
  const p = partes.filter(Boolean)
  return p.length ? `${MARCA_ANCORAS} ${p.join(', ')}` : ''
}
// ═══ KINEO-PELO-SO-EM-HOMEM-0312 [CEO 03/12, lista N2-b; MOTORES-NOTA-8-0312, acréscimo de 19:38] ═══
// Os 2 filmes de teste do Gemini Omni (03/12, conta do fundador) foram ao motor com "Elena Ward, Captain, exactly as the author wrote; appearance
// anchors: 20-30, wavy blonde, clean-shaven, fair skin, wearing long olive dress with lace" e "Margaret Hale, engineer, …; appearance anchors:
// 20-30, medium brown, wavy, clean-shaven, fair skin": o leitor da folha devolve facial_hair "none" e o KINEO-PELO-FACIAL-1211 escreve
// "clean-shaven" para QUALQUER pessoa (ficha com genero null). Agora o pelo facial só fica em quem pode ser homem adulto:
//  (1) criança (idade lida até 15, ou child/kid/boy/girl/teen na ficha) → sai todo pelo facial;
//  (2) mulher dita (genero 'woman', nome feminino da tabela fixa generoDoNome, ou woman/girl/lady/mother… na descrição) e não homem dito → sai todo;
//  (3) "clean-shaven" de quem não é homem dito, com roupa ou cabelo de mulher lidos da folha (dress, gown, skirt, braids…) → sai.
// Homem dito (genero 'man' ou nome masculino) fica como hoje. Barba vista na folha de quem não se sabe o gênero fica (a imagem a mostrou). false = 02/12.
export const PELO_SO_EM_HOMEM_0312: boolean = true // desligar = false
const MULHER_0312_RE = /\b(?:woman|women|girl|girls|lady|ladies|mother|mom|mum|daughter|sister|wife|widow|bride|queen|princess|empress|duchess|grandmother|grandma|aunt|nun|actress|heroine|waitress|stewardess|businesswoman|policewoman|congresswoman|she)\b/i
const CRIANCA_0312_RE = /\b(?:child|children|kid|kids|boy|boys|girl|girls|toddler|baby|infant|teen|teens|teenager|teenage|schoolboy|schoolgirl|\d{1,2}[- ]?(?:yo|y\/o)|(?:[1-9]|1[0-5]|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen)[- ]years?[- ]old)\b/i
const ROUPA_DE_MULHER_0312_RE = /\b(?:dress|dresses|gown|skirt|blouse|bonnet|corset|petticoat|bodice|braids?|braided|ponytail|pigtails?|bun|lace)\b/i
// ═══ KINEO-PELO-FORA-DO-INGLES-0312 [CEO 03/12, N3-b; revisão Gemini do Pedido BA, ressalva 2b] ═══
// O N2-b só lia inglês e a tabela fixa de nomes: "Kailani Rocha, uma mulher jovem na chuva" (descrição só em português) e "Soraia Mendes,
// journalist" (nome fora da tabela, genero null, trench coat) ainda saíam "clean-shaven". Agora (1) mulher e criança ditas em português ou
// espanhol contam como as inglesas (sai todo pelo facial); (2) nome fora da tabela que termina em -a, fora da lista de nomes de homem em -a
// (Luca, Andrea, Joshua, Nikita, Akira…), tira SÓ o "clean-shaven" — barba vista na folha fica, como no caso de gênero desconhecido.
// Homem dito (genero 'man' ou nome masculino da tabela) segue igual. false = byte a byte o N2-b (d28f26db6).
export const PELO_FORA_DO_INGLES_0312: boolean = true // desligar = false
const MULHER_PT_ES_0312_RE = /(?<!\p{L})(?:mulher|mulheres|moça|moças|garota|garotas|senhora|senhoras|mãe|filha|irmã|esposa|viúva|noiva|rainha|princesa|avó|tia|freira|atriz|heroína|ela|mujer|mujeres|chica|chicas|señora|señoras|madre|hija|hermana|viuda|novia|reina|abuela|tía|monja|actriz|ella)(?!\p{L})/iu
const CRIANCA_PT_ES_0312_RE = /(?<!\p{L})(?:criança|crianças|menino|meninos|menina|meninas|garotinho|garotinha|bebê|bebé|adolescente|adolescentes|niño|niños|niña|niñas|(?:[1-9]|1[0-5]|um|uma|dois|duas|três|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|catorze|quatorze|quinze|uno|dos|tres|cuatro|siete|ocho|nueve|diez|doce|trece|catorce)\s+(?:anos|años)(?:\s+de\s+edad)?)(?!\p{L})/iu
const HOMENS_EM_A_0312 = new Set(['luca', 'andrea', 'nicola', 'mattia', 'elia', 'enea', 'battista', 'bautista', 'joshua', 'ezra', 'jonah', 'sasha', 'misha', 'pasha', 'grisha', 'nikita', 'ilya', 'kolya', 'vanya', 'vova', 'petya', 'tolya', 'zhenya', 'dima', 'yura', 'kostya', 'akira', 'kenta', 'yuta', 'shota', 'sota', 'kota', 'ryota', 'takuya', 'kazuya', 'tetsuya', 'naoya', 'seiya', 'tatsuya', 'aditya', 'surya', 'satya', 'chaitanya', 'krishna', 'rama', 'shiva', 'arjuna', 'bhima', 'mustafa', 'hamza', 'musa', 'isa', 'taha', 'reza', 'raza', 'juma', 'baraka', 'attila', 'santa', 'buddha', 'dracula', 'garcia', 'costa', 'silva', 'souza', 'sousa', 'pereira', 'oliveira', 'moura', 'rocha', 'cunha', 'lima'])
/** Nome fora da tabela que soa feminino (termina em -a e não é nome de homem em -a). Só o 1º nome conta. */
function nomeEmAFeminino0312(nome: string): boolean {
  const primeiro = String(nome ?? '').trim().split(/\s+/)[0]?.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '') ?? ''
  return primeiro.length >= 3 && primeiro.endsWith('a') && !HOMENS_EM_A_0312.has(primeiro)
}
/** A idade lida da folha é de criança ("about nine years old", "8-10", "10-12"; "20-30" não). */
function idadeDeCrianca0312(idade: string): boolean {
  if (CRIANCA_0312_RE.test(idade)) return true
  const n = (idade.match(/\d{1,3}/g) ?? []).map(Number)
  return n.length > 0 && Math.max(...n) <= 15
}
/** As âncoras sem o pelo facial de quem não é homem adulto (regras 1-3 acima). Humano só; o resto fica igual. */
export function semPeloForaDeHomem0312(f: Pick<FichaDePersonagem, 'nome' | 'tipo' | 'canonica' | 'genero'>, a: AncorasDeAparencia): AncorasDeAparencia {
  if (!PELO_SO_EM_HOMEM_0312 || f.tipo !== 'humano' || !a.barba) return a
  const desc = String(f.canonica ?? '').split('; ')[0].replace(new RegExp(`^${escapaRe(f.nome)},?\\s*`, 'i'), '')
  const nome = generoDoNome(f.nome)
  const homem = f.genero === 'man' || (f.genero !== 'woman' && nome === 'man')
  const crianca = idadeDeCrianca0312(a.idade) || CRIANCA_0312_RE.test(desc) || (PELO_FORA_DO_INGLES_0312 && CRIANCA_PT_ES_0312_RE.test(desc)) // KINEO-PELO-FORA-DO-INGLES-0312
  const mulher = !homem && (f.genero === 'woman' || nome === 'woman' || MULHER_0312_RE.test(desc) || (PELO_FORA_DO_INGLES_0312 && MULHER_PT_ES_0312_RE.test(desc))) // KINEO-PELO-FORA-DO-INGLES-0312
  const vestidoDeMulher = !homem && a.barba === 'clean-shaven' && (ROUPA_DE_MULHER_0312_RE.test(a.roupa) || ROUPA_DE_MULHER_0312_RE.test(a.cabelo))
  const nomeFeminino = PELO_FORA_DO_INGLES_0312 && !homem && f.genero !== 'man' && nome === null && a.barba === 'clean-shaven' && nomeEmAFeminino0312(f.nome) // KINEO-PELO-FORA-DO-INGLES-0312 — só o "clean-shaven"
  return crianca || mulher || vestidoDeMulher || nomeFeminino ? { ...a, barba: '' } : a
}
/** A ficha com as âncoras (antes da linha de estilo, que fica por último). Sem âncora útil = a mesma ficha. */
export function fichaComAncoras(f: FichaDePersonagem, a: AncorasDeAparencia | null): FichaDePersonagem {
  if (!a || f.canonica.includes(MARCA_ANCORAS)) return f
  a = semPeloForaDeHomem0312(f, a) // KINEO-PELO-SO-EM-HOMEM-0312
  if (ROUPA_DO_PAPEL_0312 && f.canonica.includes(MARCA_ROUPA_DO_PAPEL) && a.roupa) { a = { ...a, roupa: '' }; if (!Object.values(a).some(Boolean)) return f } // KINEO-ROUPA-DO-PAPEL-0312 — a roupa do papel vence a lida da folha
  const frase = fraseDasAncoras(f.tipo, a)
  if (!frase) return f
  const [desc, ...resto] = f.canonica.split('; ')
  return { ...f, canonica: [desc, frase, ...resto].join('; ') }
}

/** O pedido ao modelo de visão: SÓ aparência visível, para continuidade, sem nome nem comparação. */
export function mensagensDasAncoras(f: Pick<FichaDePersonagem, 'tipo' | 'canonica'>, url: string): Array<{ role: 'system' | 'user'; content: unknown }> {
  const quem = f.tipo === 'humano' ? 'person' : 'animal'
  return [
    { role: 'system', content: `You describe a character reference image so that later shots can keep the SAME ${quem}. Return JSON only: {"age_range": "", "hair": "", "facial_hair": "", "skin_tone": "", "clothing": "", "coat": "", "size": ""}. For a person, facial_hair is "none" or what is visible (e.g. "thick dark moustache", "short full beard"). Plain visual words, at most 8 words per field, empty string when not visible or not applicable (a person has no coat field; an animal has no hair, skin_tone or clothing). Never name, identify or compare to any real or famous person, character, brand or franchise.` },
    { role: 'user', content: [{ type: 'text', text: `Character as written: ${limpa(f.canonica).slice(0, 300)}` }, { type: 'image_url', image_url: { url, detail: 'low' } }] },
  ]
}
export const ANCORAS_PRAZO_MS = 6_000
export const ANCORAS_MODELO = 'gpt-4o-mini'
/** Uma leitura de âncoras (1 chamada de visão, 6 s). Falha/sem chave/ilegível = null. Nunca lança. */
export async function lerAncorasDaFolha(f: FichaDePersonagem, url: string, opts?: { fetchImpl?: typeof fetch; apiKey?: string; timeoutMs?: number }): Promise<AncorasDeAparencia | null> {
  const key = opts?.apiKey ?? (typeof process !== 'undefined' ? process.env.OPENAI_API_KEY : undefined)
  if (!key || !url) return null
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), opts?.timeoutMs ?? ANCORAS_PRAZO_MS)
  try {
    const res = await (opts?.fetchImpl ?? fetch)('https://api.openai.com/v1/chat/completions', {
      method: 'POST', signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model: ANCORAS_MODELO, temperature: 0, max_tokens: 160, response_format: { type: 'json_object' }, messages: mensagensDasAncoras(f, url) }),
    })
    if (!res.ok) return null
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> }
    return lerAncoras(data.choices?.[0]?.message?.content ?? '')
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

// ═══ 3. O STILL QUE FALHOU — refaz uma vez, depois a vizinha, por último o texto com a ficha inteira ══════════════════
export type DecisaoDaReferencia = 'ok' | 'retry_ok' | 'vizinha' | 'texto_ficha' | 'so_folha' /* KINEO-FOTO-COM-FICHA-2612 — filme em blocos: o motor recebe a folha, e a cena não tem foto própria */
/** A janela máxima da 2ª tentativa do edit (a 1ª é de até 40 s; o edit leva 15-40 s, a fila às vezes mais) — nunca passa do prazo do lote. */
export const STILL_RETRY_JANELA_MS = 50_000
/** Menos que isto até o prazo do lote = não há 2ª tentativa (o edit não volta antes). */
export const STILL_RETRY_MIN_MS = 5_000
/**
 * A 2ª tentativa do still com folha — ou null (a cena vai direto à vizinha / texto_ficha). Revisão de f009126dc (BLOQUEIO): um POST que
 * LANÇOU (transporte/5xx = ambíguo, lib/falQueue) NUNCA é repetido — pode ter sido cobrado. Só refaz:
 *   · prazo estourado com id → LÊ o MESMO pedido (retomar; nenhum POST novo);
 *   · provider_failed com id E a fal dizendo FAILED → um POST novo (o job morreu do lado dela);
 *   · formato errado/não conferido → um POST novo (o job terminou e a foto veio fora do formato do filme).
 * Moderação, sem chave, falha de leitura/autorização e envio que lançou: nada. A janela é min(50 s, prazo do lote − agora).
 */
export function planoDaRetentativa(r: { motivo: string; requestId?: string | null; jobFalhou?: boolean; envioFalhou?: boolean }, restanteMs: number): { retomar: string | null; janelaMs: number } | null {
  if (!(restanteMs >= STILL_RETRY_MIN_MS) || r.envioFalhou) return null
  const janelaMs = Math.min(STILL_RETRY_JANELA_MS, Math.floor(restanteMs))
  if (r.motivo === 'provider_timeout') return r.requestId ? { retomar: r.requestId, janelaMs } : null
  if (r.motivo === 'provider_failed') return r.requestId && r.jobFalhou ? { retomar: null, janelaMs } : null
  if (r.motivo === 'formato_errado' || r.motivo === 'formato_nao_conferido') return { retomar: null, janelaMs }
  return null
}

const mesmoElenco = (a: readonly string[], b: readonly string[]) => a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|')
/**
 * O still aprovado mais próximo com o MESMO elenco (mesmos nomes, nem mais nem menos): na estrada clássica o still é o 1º quadro do
 * clipe, então a vizinha precisa mostrar as mesmas pessoas — a menina sozinha não abre a cena do cachorro com a menina.
 * Empate de distância = a cena anterior (a continuidade já vista). Nenhuma = null (a cena segue em texto com a ficha).
 */
export function vizinhaDoElenco(indice: number, nomes: readonly string[], cenas: ReadonlyArray<{ indice: number; nomes: readonly string[] }>, stills: ReadonlyArray<string | null>): { indice: number; url: string } | null {
  if (nomes.length === 0) return null
  const candidatas = cenas
    .filter((c) => c.indice !== indice && typeof stills[c.indice] === 'string' && stills[c.indice] && mesmoElenco(c.nomes, nomes))
    .sort((x, y) => Math.abs(x.indice - indice) - Math.abs(y.indice - indice) || x.indice - y.indice)
  const c = candidatas[0]
  return c ? { indice: c.indice, url: stills[c.indice] as string } : null
}

// ═══ 4. A FICHA EM TODA CENA ════════════════════════════════════════════════════════════════════════════════════════════
/** A ficha travada em cada cena que tem o personagem: falta a canônica exata → entra a cláusula da ficha. Idempotente. */
export function garantirFichasNoPrompt(prompt: string, fichas: ReadonlyArray<Pick<FichaDePersonagem, 'canonica'>>): string {
  let out = String(prompt ?? '')
  for (const f of fichas) if (f.canonica && !out.includes(f.canonica)) out = `${out.replace(/\s+$/, '')}${CLAUSULA_FICHA(f.canonica)}`
  return out
}

/**
 * Os pares "ficha antiga → ficha nova" para os prompts já escritos: a canônica antiga e a forma que a trava de estilo do filme
 * (lib/cinematic/filmQuality travarEstiloDoFilme) já reescreveu nela ("cartoon style" → o look fotorreal).
 */
export function trocasDaFicha(trocas: ReadonlyArray<[string, string]>, style: Pick<StyleAnchor, 'look' | 'lookPhrase'>): Array<[string, string]> {
  const out: Array<[string, string]> = []
  for (const [antes, depois] of trocas) {
    out.push([antes, depois])
    if (filmeFotorreal(style)) {
      const reescrita = antes.replace(/\b(?:(?:stylized\s+)?3[dD]\s+(?:animated|animation|cartoon)(?:\s+(?:film\s+)?(?:look|style))?|(?:hand[- ]drawn\s+)?anime(?:\s+style)?|(?:storybook\s+)?illustration(?:\s+style)?|cartoon(?:\s+style)?|cel shading)\b/gi, style.lookPhrase)
      if (reescrita !== antes) out.push([reescrita, depois])
    }
  }
  return out
}

// ═══ 5. O RELATO por cena (vai ao claim assinado: o portão do filme grátis lê) ═══════════════════════════════════════
export interface CenaDoElencoTrava { cena: number; nomes: string[]; referencia: DecisaoDaReferencia | null; folhas: string[]; prompt_still: string | null; vizinha_de?: number }
export interface RelatoElencoTrava { versao: typeof ELENCO_TRAVA_VERSAO; estilo: string; ancoras: string[]; cenas: CenaDoElencoTrava[] }
/** As cenas que nasceram SEM a referência do personagem (still de texto): o portão as refaz primeiro. */
export function cenaSemReferencia(relato: unknown): number[] {
  const cenas = relato && typeof relato === 'object' ? (relato as { cenas?: unknown }).cenas : null
  if (!Array.isArray(cenas)) return []
  return cenas.flatMap((c) => {
    const x = c as Partial<CenaDoElencoTrava> | null
    return x && x.referencia === 'texto_ficha' && Number.isInteger(x.cena) ? [(x.cena as number) - 1] : []
  })
}
/** A referência da cena para refazer o still no portão: folhas + prompt do still com folha. Sem elas = null. */
export function referenciaDaCenaNoClaim(relato: unknown, indice: number): { folhas: string[]; prompt: string } | null {
  const cenas = relato && typeof relato === 'object' ? (relato as { cenas?: unknown }).cenas : null
  if (!Array.isArray(cenas)) return null
  const c = cenas.find((x) => (x as Partial<CenaDoElencoTrava> | null)?.cena === indice + 1) as Partial<CenaDoElencoTrava> | undefined
  const folhas = Array.isArray(c?.folhas) ? c!.folhas.filter((u): u is string => typeof u === 'string' && u.startsWith('https://')) : []
  return folhas.length > 0 && typeof c?.prompt_still === 'string' && c.prompt_still.trim().length >= 20 ? { folhas, prompt: c.prompt_still.slice(0, 2600) } : null
}
