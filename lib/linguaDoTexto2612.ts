// KINEO-LINGUA-DA-IDEIA-2612 — o filme sai na língua em que a pessoa escreveu.
//
// O detector de palavras (lib/textLanguage) conhecia seis línguas e empatava entre as latinas num texto curto: uma frase em espanhol, italiano, holandês ou
// turco dava "nenhuma", e o roteiro saía em inglês, ou com o tamanho do inglês e a fala não cabia no filme. Uma fórmula para todas as línguas do catálogo:
//   · cada palavra de função vale 1 dividido pelo número de línguas que a usam ("de" quase não pesa, "siempre" pesa inteira);
//   · as letras próprias somam um pouco (ñ, ß, å, ő, ł…); os marcadores do roteiro ([Pexels: …], "HOOK:") não contam;
//   · o inglês claro manda: texto em inglês com nome, título ou fala em outra língua continua inglês;
//   · parentes próximas (sueco, norueguês e dinamarquês; indonésio e malaio; croata e esloveno; tcheco e eslovaco; holandês e africâner) desempatam entre si.
// Sem certeza = null, e quem chama fica com o padrão. LIB PURA (sem rede, sem banco); roda também na tela.
import type { NarrationLanguage } from '@/lib/textLanguage'

export type ModoLinguaDaIdeia2612 = 'off' | 'public'
export const LINGUA_DA_IDEIA_2612: ModoLinguaDaIdeia2612 = 'public'

const PALAVRAS: Partial<Record<NarrationLanguage, string>> = {
  en: 'the and of to in is that was for with his her they this from but not are were have he she it you we on at by an be a as who what when where how their our my your its then there into about after before one will would can could i or if so all out up has had do does did no him them than more only make every just some because while over under through never always man woman',
  es: 'el la los las un una unos unas de del y o en con por para que se su sus es son está están fue era pero como más muy al lo le les no sí cuando donde dónde porque también hay este esta estos estas ese esa eso yo mi me te tu él ella ellos nos qué cómo quién hasta desde sobre entre sin cada todo todos todas siempre nunca después antes hace tiene ser hacer nadie algo había tenía mientras hombre mujer sobre quiero',
  pt: 'o a os as um uma uns umas de do da dos das e em no na nos nas com por pelo pela para que se seu sua seus suas é são está estão foi era mas como mais muito ao à não sim quando onde porque também há este esta esse essa isso eu meu minha me te você ele ela eles nós até desde sobre entre sem cada todo todos todas sempre nunca depois antes faz tem ser fazer ninguém algo já havia tinha enquanto homem mulher quero',
  it: 'il lo la i gli le un uno una di del dello della dei degli delle e o in con per su da dal dalla che si è sono era fu ma come più molto al alla allo ai non sì quando dove perché anche questo questa questi quello quella io mio mia mi ti tu lui lei loro noi fino senza ogni tutto tutti tutte sempre mai dopo prima ha hanno fa essere fare nessuno qualcosa nel nella nei sul sulla suo sua suoi aveva mentre uomo donna voglio c l d',
  fr: 'le la les un une des de du et ou en dans avec par pour que qui se son sa ses est sont était fut mais comme plus très au aux à ne pas non oui quand où parce aussi il elle ils elles on je mon ma me te tu vous nous ce cette ces cet jusqu depuis sur entre sans chaque tout tous toute toujours jamais après avant ont fait être faire personne quelque avait pendant homme femme veux c l d qu n j',
  de: 'der die das den dem des ein eine einen einem einer eines und oder in im mit von vom für zu zum zur auf an am aus bei nach über unter ist sind war waren wird werden hat haben hatte nicht kein keine aber wie mehr sehr auch wenn wo weil ich mein mir mich du er sie es wir ihr ihre sein seine sich dieser diese dieses bis seit ohne jeder jede jeden alle immer nie nur noch dann als dass doch mann frau während steht',
  nl: 'de het een van en in met op voor te naar uit bij is zijn was waren wordt worden heeft hebben had niet geen maar als meer ook wanneer waar omdat ik mijn me je jij hij ze zij wij we ons hun haar zich deze dit die dat tot sinds zonder elke elk alle altijd nooit nog dan om door over onder aan er wat wie zo veel al vrouw terwijl staat',
  af: 'die n van en in met op vir te na uit by is was word het nie geen maar as meer ook wanneer waar omdat ek my jy hy sy ons hulle hom haar hierdie daardie dit dat tot sonder elke alle altyd nooit nog dan om deur oor onder aan daar wat wie so baie al kan sal moet vrou terwyl staan',
  sv: 'den det de en ett och i på med av för till från om är var blir har hade inte men som mer också när där eftersom jag min mitt mig du han hon vi ni sig sin sitt denna detta dessa utan varje alla alltid aldrig efter innan kan ska vill så över under vid hans hennes står medan kvinna',
  no: 'den det de en et ei og i på med av for til fra om er var blir har hadde ikke men som mer også når der fordi jeg min mitt meg du han hun vi dere seg sin sitt denne dette disse uten hver alle alltid aldri etter før kan skal vil så over under ved hans hennes noe noen står mens kvinne',
  da: 'den det de en et og i på med af for til fra om er var bliver har havde ikke men som mere også når der fordi jeg min mit mig du han hun vi sig sin sit denne dette disse uden hver alle altid aldrig efter før kan skal vil så over under ved hans hendes noget nogen står mens kvinde',
  fi: 'ja on ei se hän he me te minä sinä oli ovat ollut mutta kun jos että joka jotka mitä missä miten niin myös vain kaikki aina koskaan ennen jälkeen kanssa ilman sekä tai tämä tuo nämä hänen heidän minun sen siitä siellä kuin nyt vielä yksi kaksi eräs mies nainen',
  hu: 'a az egy és vagy is nem de ha hogy mert mint volt van vannak lesz lett meg csak már még minden mindig soha amikor ahol aki ami ez azt ezt én te ő mi ti ők neki vele után előtt nélkül között alatt fölött egyik másik férfi nő',
  pl: 'i w we z ze na do od po o u za przez dla przy nad pod jest są był była było były będzie nie ale lub czy że bo gdy kiedy gdzie jak co kto który która które się jego jej ich mój moja twój ten ta to te tego tej każdy każdego wszystko zawsze nigdy już tylko jeszcze bardzo tak a oraz kobieta mężczyzna',
  cs: 'a i v ve na do od po o u za pro při nad pod s se si z ze je jsou byl byla bylo byli bude není ale nebo že protože když kde jak co kdo který která které jeho její jejich můj moje ten ta to ty každý každé každou všechno vždy nikdy už jen ještě velmi tak aby muž žena',
  sk: 'a i v vo na do od po o u za pre pri nad pod s so sa si z zo je sú bol bola bolo boli bude nie ale alebo že pretože keď kde ako čo kto ktorý ktorá ktoré jeho jej ich môj moja ten tá to každý každé všetko vždy nikdy už len ešte veľmi tak aby muž žena',
  hr: 'i u na do od po o za pri nad pod s sa se si iz je su bio bila bilo bili će nije ali ili da jer kad kada gdje kako što tko koji koja koje njegov njegova njegovo njezin njihov moj moja taj ta to svaki svako svake sve uvijek nikad već samo još vrlo tako muškarac žena',
  sl: 'in v na do od po o za pri nad pod s z se si iz je so bil bila bilo bili bo ni ne ali da ker ko kje kako kaj kdo ki njegov njegova njegovo njen njihov moj moja ta to vsak vsako vse vedno nikoli že samo še zelo tako moški ženska',
  ro: 'și a al ale ai un o unei unui în la de din cu pe pentru prin este e sunt era erau fost va nu dar sau că când unde cum ce cine care lui ei lor meu mea el ea noi voi se își acest această acel fiecare tot toate mereu niciodată după înainte doar mai foarte așa bărbat femeie într dintr',
  ca: 'el la els les un una uns unes de del dels i o en amb per que es seu seva és són era va però com més molt al als no quan on perquè també hi ha aquest aquesta jo meu meva ell ella nosaltres fins des sobre entre sense cada tot tots sempre mai després abans home dona l d',
  tr: 'bir ve ile de da bu şu o için gibi kadar daha çok en ama fakat veya ki değil var yok idi vardı yoktu oldu olan olarak her hiç şey ne neden nasıl nerede kim ben sen biz siz onlar onun benim senin sonra önce zaman asla sadece bile hem mi mı ise adam kadın yaşlı genç',
  id: 'yang dan di ke dari dengan untuk pada dalam ini itu adalah akan tidak bukan ada atau tetapi tapi juga lebih sangat karena ketika saat seorang sebuah seekor para oleh sebagai saya aku kamu dia ia mereka kita kami setiap semua selalu pernah setelah sebelum hanya masih sudah telah bisa dapat harus pria wanita',
  vi: 'và là một của những các không người trong với có đã được này khi từ trên anh cô ông bà nó họ tôi bạn nhưng vì để cho rất cũng đang sẽ mỗi ngày đêm như thì ở về ra vào',
  ms: 'yang dan di ke dari daripada dengan untuk pada dalam ini itu adalah akan tidak bukan ada atau tetapi juga lebih sangat kerana apabila seorang sebuah seekor oleh sebagai saya awak dia mereka kita setiap semua sentiasa selepas sebelum hanya masih sudah telah boleh perlu lelaki',
}
const LINGUAS = Object.keys(PALAVRAS) as NarrationLanguage[]
const LISTAS = Object.fromEntries(LINGUAS.map((l) => [l, new Set((PALAVRAS[l] as string).split(' '))])) as Record<string, Set<string>>
/** palavra → as línguas que a usam */
const DONAS = new Map<string, NarrationLanguage[]>()
for (const l of LINGUAS) for (const w of LISTAS[l]) DONAS.set(w, [...(DONAS.get(w) ?? []), l])

const LETRAS: ReadonlyArray<readonly [RegExp, number, readonly NarrationLanguage[]]> = [
  [/ñ/u, 1.5, ['es']], [/ß/u, 1.5, ['de']], [/[ãõ]/u, 1, ['pt']], [/å/u, 0.6, ['sv', 'no', 'da']], [/[øæ]/u, 1, ['no', 'da']], [/[őű]/u, 1.5, ['hu']],
  [/[ğış]|i̇/u, 1, ['tr']], [/[ơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/u, 1, ['vi']], [/[łąężźśń]/u, 1, ['pl']], [/[țșă]/u, 1, ['ro']], [/[řěů]/u, 1, ['cs']], [/[ľĺŕ]/u, 1, ['sk']], [/đ/u, 0.7, ['hr']],
  [/[čšž]/u, 0.4, ['hr', 'sl', 'cs', 'sk']], [/ä/u, 0.3, ['de', 'sv', 'fi', 'sk']], [/ö/u, 0.3, ['de', 'sv', 'fi', 'tr', 'hu']], [/ü/u, 0.3, ['de', 'tr', 'hu']], [/[êîûœ]/u, 0.5, ['fr']], [/[èòù]/u, 0.3, ['it', 'fr', 'ca']],
]
const FAMILIAS: ReadonlyArray<readonly NarrationLanguage[]> = [['sv', 'no', 'da'], ['id', 'ms'], ['hr', 'sl'], ['cs', 'sk'], ['nl', 'af']]
const parentes = (a: NarrationLanguage, b: NarrationLanguage) => FAMILIAS.some((f) => f.includes(a) && f.includes(b))

const semMarcadores = (t: string) => t
  .replace(/\[[^\]]*\]/gu, ' ')
  .replace(/(?:^|\n)\s*(?:HOOK|MICRO REWARD\s*\d*|ESCALATION|RHYTHM|PAYOFF|CTA|SETUP|TWIST|OUTRO|INTRO|LOOP)\s*(?:\([^)]*\))?\s*:/giu, ' ')

/** A língua em que o texto foi escrito, ou null quando não há certeza (o inglês também devolve null: é o padrão de quem chama). */
export function linguaDoTexto2612(texto: unknown, modo: ModoLinguaDaIdeia2612 = LINGUA_DA_IDEIA_2612): NarrationLanguage | null {
  if (modo !== 'public') return null
  const limpo = semMarcadores(String(texto ?? '').normalize('NFC')).slice(0, 4000)
  const palavras = limpo.toLowerCase().match(/\p{L}\p{M}*(?:[\p{L}\p{M}])*/gu) ?? []
  if (palavras.length < 4) return null
  const pontos = Object.fromEntries(LINGUAS.map((l) => [l, 0])) as Record<string, number>
  const achadas = Object.fromEntries(LINGUAS.map((l) => [l, new Set<string>()])) as Record<string, Set<string>>
  let inglesas = 0, deFuncao = 0
  for (const w of palavras) {
    const donas = DONAS.get(w)
    if (donas) {
      deFuncao++
      if (LISTAS.en.has(w)) inglesas++
      for (const l of donas) { pontos[l] += 1 / donas.length; achadas[l].add(w) }
    }
    for (const [re, peso, linguas] of LETRAS) if (re.test(w)) for (const l of linguas) {
      pontos[l] += peso / (linguas.length > 2 ? 1.5 : 1)
      if (linguas.length === 1) achadas[l].add(w) // palavra com letra só dessa língua também é prova (em turco há pouca palavra de função)
    }
  }
  if (/[¿¡]/u.test(limpo)) pontos.es += 2
  const ordem = LINGUAS.slice().sort((a, b) => pontos[b] - pontos[a])
  const [a] = ordem
  if (a === 'en') return null
  const fora = ordem.find((l) => l !== a && !parentes(l, a)) as NarrationLanguage
  // o inglês claro manda, e uma palavra solta de outra língua num texto longo não decide
  if (pontos[a] < pontos.en * 3 || inglesas > palavras.length * 0.3 || achadas[a].size < 3) return null
  if (palavras.length < 8) return inglesas === 0 && deFuncao >= palavras.length * 0.5 && pontos[a] >= 1 && pontos[a] >= pontos[fora] * 1.5 ? a : null
  return pontos[a] >= (inglesas === 0 ? 1.5 : 2) && pontos[a] >= palavras.length * 0.08 && pontos[a] >= pontos[fora] * 1.3 ? a : null
}

/**
 * O pedido diz, na língua dele, que o filme é em inglês: "Erzähler auf Englisch", "narration en anglais", "Sprache: Englisch", "İngilizce seslendirme".
 * Só perto de palavra de filme, fala ou língua: "sie spricht mit dem Fremden, der aus England kommt" não é pedido. Português, espanhol e inglês já estão em lib/linguaDoRoteiro.
 */
const INGLES = 'englisch(?:e[mnrs]?)?|anglaise?|inglese|engelse?|angielsk\\p{L}*|engelska?|engelsk|anglick\\p{L}*|englanti\\p{L}*|angolul?|engleskom?|englez[aă]|anglès|inggris|ingilizce'
const PECA = 'v[ií]d[eé]\\p{L}*|film\\p{L}*|clip\\p{L}*|short\\p{L}*|narr\\p{L}*|erz[aä]hl\\p{L}*|sprech\\p{L}*|gesprochen|sprache|stimme|vertont|voix|parl\\p{L}*|langue|voce|lingua|stem|gesproken|ingesproken|taal|g[lł]os\\p{L}*|lektor\\p{L}*|j[eę]zyk\\p{L}*|ses|sesli|seslendirme|anlatım|dil|dilinde|röst\\p{L}*|språk|stemme|sprog|audio|suara|narasi|bahasa|text\\p{L}*|untertitel\\p{L}*|sous-titres|sottotitoli|ondertitel\\p{L}*|napisy|altyazı'
const PEDE_INGLES = [
  new RegExp(`(?<!\\p{L})(?:${PECA})(?!\\p{L})[^.\\n!?]{0,40}?(?<!\\p{L})(?:auf|in|en|på|po|dalam|în|v|na|w)\\s+(?:het\\s+|bahasa\\s+|język\\p{L}*\\s+)?(?:${INGLES})(?!\\p{L})`, 'iu'),
  new RegExp(`(?<!\\p{L})(?:${PECA})\\s*(?:[:=–-]|ist|est|è)?\\s*(?:${INGLES})(?!\\p{L})`, 'iu'),
  new RegExp(`(?<!\\p{L})(?:${INGLES})\\s+(?:${PECA})(?!\\p{L})`, 'iu'),
]
export const pedeIngles2612 = (texto: unknown): boolean => { const t = String(texto ?? '').normalize('NFC').replace(/İ/gu, 'i'); return PEDE_INGLES.some((re) => re.test(t)) }
