// KINEO-LINGUA-DA-IDEIA-2612 — o filme sai na língua em que a pessoa escreveu.
//
// O detector de palavras (lib/textLanguage) conhecia seis línguas e empatava entre as latinas num texto curto: uma frase em espanhol, italiano, holandês ou
// turco dava "nenhuma", e o roteiro saía em inglês, ou com o tamanho do inglês e a fala não cabia no filme. Uma fórmula para todas as línguas do catálogo:
//   · cada palavra conhecida vale 1 dividido pelo número de línguas que a usam ("de" quase não pesa, "siempre" e "dreng" pesam inteiras);
//   · as letras próprias somam um pouco (ñ, ß, å, ő, ł…), mas só em palavra minúscula: nome próprio ("José Peña", "Ağrı") não diz a língua do texto;
//   · o que está entre aspas só decide quando fora delas quase não há texto; os marcadores do roteiro ([Pexels: …], "HOOK:") não contam;
//   · o inglês claro manda;
//   · parentes próximas (sueco, norueguês e dinamarquês; indonésio e malaio; croata e esloveno; tcheco e eslovaco; holandês e africâner) desempatam entre si;
//     sem uma palavra só de uma delas, a resposta sai com firme = false, e o escritor confere (lib/linguaNaDuvida2612).
// LIB PURA (sem rede, sem banco); roda também na tela. As listas só são montadas na primeira leitura.
import type { NarrationLanguage } from '@/lib/textLanguage'

export type ModoLinguaDaIdeia2612 = 'off' | 'public'
export const LINGUA_DA_IDEIA_2612: ModoLinguaDaIdeia2612 = 'public'

const PALAVRAS: Partial<Record<NarrationLanguage, string>> = {
  en: 'the and of to in is that was for with his her they this from but not are were have he she it you we on at by an be a as who what when where how their our my your its then there into about after before one will would can could i or if so all out up has had do does did no him them than more only make every just some because while over under through never always man woman boy girl child old young house night day morning sea forest dog cat city secret story finds discovers door letter key king water fire light dark little big world years time life death love home see brief kind tag barn chat solo mare pies list let six two three five animals facts places things visits named',
  es: 'el la los las un una unos unas de del y o en con por para que se su sus es son está están fue era pero como más muy al lo le les no sí cuando donde dónde porque también hay este esta estos estas ese esa eso yo mi me te tu él ella ellos nos qué cómo quién hasta desde sobre entre sin cada todo todos todas siempre nunca después antes hace tiene ser hacer nadie algo había tenía mientras hombre mujer quiero niño niña chico chica viejo vieja joven noche día mañana mar bosque perro gato ciudad secreto historia encuentra descubre camina vida muerte amor puerta carta llave rey agua fuego luz oscuro oscura pequeño pequeña grande mundo años tiempo solo sola lago tesoro perdido perdida dos tres cuatro cinco seis siete ocho nueve diez animales cosas lugares misterios datos otro otra casa',
  pt: 'o a os as um uma uns umas de do da dos das e em no na nos nas com por pelo pela para que se seu sua seus suas é são está estão foi era mas como mais muito ao à não sim quando onde porque também há este esta esse essa isso eu meu minha me te você ele ela eles nós até desde sobre entre sem cada todo todos todas sempre nunca depois antes faz tem ser fazer ninguém algo já havia tinha enquanto homem mulher quero menino menina velho velha jovem noite dia manhã mar floresta cachorro gato cidade segredo história encontra descobre caminha vida morte amor porta carta chave rei água fogo luz escuro escura pequeno pequena grande mundo anos tempo sozinho sozinha lago tesouro perdido perdida dois duas três quatro cinco seis sete oito nove dez animais coisas lugares mistérios fatos outro outra casa',
  it: 'il lo la i gli le un uno una di del dello della dei degli delle e o in con per su da dal dalla che si è sono era fu ma come più molto al alla allo ai non sì quando dove perché anche questo questa questi quello quella io mio mia mi ti tu lui lei loro noi fino senza ogni tutto tutti tutte sempre mai dopo prima ha hanno fa essere fare nessuno qualcosa nel nella nei sul sulla suo sua suoi aveva mentre uomo donna voglio c l d bambino bambina ragazzo ragazza vecchio vecchia giovane notte giorno mattina mare bosco cane gatto città segreto storia trova scopre cammina vita morte amore porta lettera chiave acqua fuoco luce scuro buio piccolo piccola grande mondo anni tempo solo sola lago tesoro perduto albero sotto due tre quattro cinque sei sette otto nove dieci animali cose luoghi misteri fatti altro altra casa',
  fr: 'le la les un une des de du et ou en dans avec par pour que qui se son sa ses est sont était fut mais comme plus très au aux à ne pas non oui quand où parce aussi il elle ils elles on je mon ma me te tu vous nous ce cette ces cet jusqu depuis sur entre sans chaque tout tous toute toujours jamais après avant ont fait être faire personne quelque avait pendant homme femme veux c l d qu n j enfant garçon fille vieux vieille jeune maison nuit jour matin mer forêt chien chat ville secret secrète histoire trouve découvre marche vie mort amour porte lettre clé roi eau feu lumière sombre petit petite grand grande monde ans temps seul seule lac trésor perdu perdue derrière sous deux trois quatre cinq six sept huit neuf dix animaux choses endroits mystères faits autre',
  de: 'der die das den dem des ein eine einen einem einer eines und oder in im mit von vom für zu zum zur auf an am aus bei nach über unter ist sind war waren wird werden hat haben hatte nicht kein keine aber wie mehr sehr auch wenn wo weil ich mein mir mich du er sie es wir ihr ihre sein seine sich dieser diese dieses bis seit ohne jeder jede jeden alle immer nie nur noch dann als dass doch mann frau während steht kind junge mädchen alter alte alten junger haus nacht tag morgen meer wald hund katze stadt geheimnis geschichte findet entdeckt geht leben tod liebe tür brief schlüssel könig wasser feuer licht dunkel dunklen kleiner kleine kleines großer große welt jahre zeit allein schatz verloren zwei drei vier fünf sechs sieben acht neun zehn tiere dinge orte geheimnisse fakten andere anderen',
  nl: 'de het een van en in met op voor te naar uit bij is zijn was waren wordt worden heeft hebben had niet geen maar als meer ook wanneer waar omdat ik mijn me je jij hij ze zij wij we ons hun haar zich deze dit die dat tot sinds zonder elke elk alle altijd nooit nog dan om door over onder aan er wat wie zo veel al vrouw terwijl staat man kind jongen meisje oude oud jonge huis nacht dag ochtend zee bos hond kat stad geheim verhaal vindt ontdekt loopt leven dood liefde deur brief sleutel koning water vuur licht donker donkere kleine klein grote wereld jaar tijd alleen schat verloren gouden achter twee drie vier vijf zes zeven acht negen tien dieren dingen plekken feiten andere',
  af: 'die n van en in met op vir te na uit by is was word het nie geen maar as meer ook wanneer waar omdat ek my jy hy sy ons hulle hom haar hierdie daardie dit dat tot sonder elke alle altyd nooit nog dan om deur oor onder aan daar wat wie so baie al kan sal moet vrou terwyl staan man kind seun meisie ou jong huis nag dag oggend bos hond kat stad geheim storie vind ontdek loop lewe dood liefde brief sleutel koning water vuur lig donker klein groot wêreld jaar tyd alleen twee drie vier vyf ses sewe agt nege tien',
  sv: 'den det de en ett och i på med av för till från om är var blir har hade inte men som mer också när där eftersom jag min mitt mig du han hon vi ni sig sin sitt denna detta dessa utan varje alla alltid aldrig efter innan kan ska vill så över under vid hans hennes står medan kvinna man barn pojke flicka gammal gamla ung hus huset natt dag morgon morgonen hav havet skog skogen hund katt stad hemlighet berättelse hittar upptäcker går ser liv död kärlek dörr brev nyckel kung vatten eld ljus mörk mörkt liten stora stor världen år tid ensam båt ut två tre fyra fem sju åtta nio tio djur saker platser fakta andra bor ned gamle nya första sista mannen kvinnan flickan hittade finns älskar vän',
  no: 'den det de en et ei og i på med av for til fra om er var blir har hadde ikke men som mer også når der fordi jeg min mitt meg du han hun vi dere seg sin sitt denne dette disse uten hver alle alltid aldri etter før kan skal vil så over under ved hans hennes noe noen står mens kvinne mann barn gutt gutten jente gammel ung hus huset natt dag morgen morgenen hav havet skog skogen hund katt hemmelighet historie finner oppdager går ser liv død kjærlighet dør brev nøkkel konge vann ild lys mørk mørkt liten stor verden år tid alene båt ut to tre fire fem seks sju åtte ni ti dyr ting steder fakta andre lille at her å finne venn mannen kvinnen jenta byen gamle nye elsker bor prøver ned huset hva hvem hvorfor hvordan ikke bare ble etterpå mellom under siste første',
  da: 'den det de en et og i på med af for til fra om er var bliver har havde ikke men som mere også når der fordi jeg min mit mig du han hun vi sig sin sit denne dette disse uden hver alle altid aldrig efter før kan skal vil så over under ved hans hendes noget nogen står mens kvinde mand barn dreng drengen pige gammel ung hus huset nat dag morgen morgenen hav havet skov skoven hund kat hemmelighed historie finder opdager går ser liv død kærlighed dør brev nøgle konge vand ild lys mørk mørkt lille stor verden år tid alene båd ud to tre fire fem seks syv otte ni ti dyr ting steder fakta andre sejler kender tidligt sjove slet at her finde ven manden kvinden byen gamle nye elsker bor prøver ned hvad hvem hvorfor hvordan bare blev bagefter mellem sidste første af',
  fi: 'ja on ei se hän he me te minä sinä oli ovat ollut mutta kun jos että joka jotka mitä missä miten niin myös vain kaikki aina koskaan ennen jälkeen kanssa ilman sekä tai tämä tuo nämä hänen heidän minun sen siitä siellä kuin nyt vielä yksi kaksi eräs mies nainen lapsi poika tyttö vanha nuori talo yö päivä aamu meri metsä metsässä koira kissa kaupunki salaisuus tarina löytää elämä kuolema rakkaus ovi kirje avain kuningas vesi tuli valo pimeä pieni suuri maailma vuotta aika yksin kolme neljä viisi eläintä',
  hu: 'a az egy és vagy is nem de ha hogy mert mint volt van vannak lesz lett meg csak már még minden mindig soha amikor ahol aki ami ez azt ezt én te ő mi ti ők neki vele után előtt nélkül között alatt fölött egyik másik férfi nő gyerek fiú lány öreg fiatal ház éjszaka nap reggel tenger erdő kutya macska város titok történet talál élet halál szerelem ajtó levél kulcs király víz tűz fény sötét kicsi nagy világ év idő egyedül két három négy öt állat',
  pl: 'i w we z ze na do od po o u za przez dla przy nad pod jest są był była było były będzie nie ale lub czy że bo gdy kiedy gdzie jak co kto który która które się jego jej ich mój moja twój ten ta to te tego tej każdy każdego wszystko zawsze nigdy już tylko jeszcze bardzo tak a oraz kobieta mężczyzna dziecko chłopiec dziewczynka stary stara młody dom noc dzień rano morze las lesie pies kot miasto tajemnica historia znajduje odkrywa idzie życie śmierć miłość drzwi klucz król woda ogień światło ciemny mały mała duży świat lat czas dwa trzy cztery pięć zwierząt rzeczy miejsc',
  cs: 'a i v ve na do od po o u za pro při nad pod s se si z ze je jsou byl byla bylo byli bude není ale nebo že protože když kde jak co kdo který která které jeho její jejich můj moje ten ta to ty každý každé každou všechno vždy nikdy už jen ještě velmi tak aby muž žena dítě chlapec dívka starý stará mladý dům noc den ráno moře les lese pes kočka město tajemství příběh najde objeví život smrt láska dveře dopis klíč král voda oheň světlo temný malý malá velký svět čas dva tři čtyři pět zvířat věcí míst',
  sk: 'a i v vo na do od po o u za pre pri nad pod s so sa si z zo je sú bol bola bolo boli bude nie ale alebo že pretože keď kde ako čo kto ktorý ktorá ktoré jeho jej ich môj moja ten tá to každý každé všetko vždy nikdy už len ešte veľmi tak aby muž žena dieťa chlapec dievča starý stará mladý dom noc deň ráno more les lese pes mačka mesto tajomstvo príbeh nájde objaví život smrť láska dvere kľúč kráľ voda oheň svetlo tmavý malý malá veľký svet čas dva tri štyri päť zvierat vecí miest',
  hr: 'i u na do od po o za pri nad pod s sa se si iz je su bio bila bilo bili će nije ali ili da jer kad kada gdje kako što tko koji koja koje njegov njegova njegovo njezin njihov moj moja taj ta to svaki svako svake sve uvijek nikad već samo još vrlo tako muškarac žena dijete dječak djevojčica stari stara mladi kuća kući noć dan jutro more šuma šumi pas mačka grad tajna priča pronađe otkrije život smrt ljubav vrata pismo ključ kralj voda vatra svjetlo mračan mali mala veliki svijet vrijeme dva tri četiri pet životinja stvari mjesta',
  sl: 'in v na do od po o za pri nad pod s z se si iz je so bil bila bilo bili bo ni ne ali da ker ko kje kako kaj kdo ki njegov njegova njegovo njen njihov moj moja ta to vsak vsako vse vedno nikoli že samo še zelo tako moški ženska otrok deček deklica stari stara mladi hiša hiši noč dan jutro morje gozd gozdu pes mačka mesto skrivnost zgodba najde odkrije življenje smrt ljubezen vrata pismo ključ kralj voda ogenj luč temen mali mala veliki svet čas dva tri štiri pet živali stvari krajev',
  ro: 'și a al ale ai un o unei unui în la de din cu pe pentru prin este e sunt era erau fost va nu dar sau că când unde cum ce cine care lui ei lor meu mea el ea noi voi se își acest această acel fiecare tot toate mereu niciodată după înainte doar mai foarte așa bărbat femeie într dintr copil băiat fată bătrân tânăr casă noapte zi dimineață mare pădure câine pisică oraș secret poveste găsește descoperă viață moarte dragoste ușă scrisoare cheie rege apă foc lumină întunecat mic mică lume ani timp singur doi trei patru cinci animale lucruri locuri',
  ca: 'el la els les un una uns unes de del dels i o en amb per que es seu seva és són era va però com més molt al als no quan on perquè també hi ha aquest aquesta jo meu meva ell ella nosaltres fins des sobre entre sense cada tot tots sempre mai després abans dona l d nen nena vell vella jove nit dia matí mar bosc gos gat ciutat secret història troba descobreix vida mort amor porta carta clau rei aigua foc llum fosc petit petita gran món anys temps sol casa',
  tr: 'bir ve ile de da bu şu o için gibi kadar daha çok en ama fakat veya ki değil var yok idi vardı yoktu oldu olan olarak her hiç şey ne neden nasıl nerede kim ben sen biz siz onlar onun benim senin sonra önce zaman asla sadece bile hem mi mı ise adam kadın yaşlı genç çocuk kız ev evde gece gün sabah deniz orman ormanda köpek kedi şehir sır hikaye hikâye bulur keşfeder yürür hayat ölüm aşk kapı mektup anahtar kral ateş ışık karanlık küçük büyük dünya yıl yalnız iki üç dört beş hayvan yer başka',
  id: 'yang dan di ke dari dengan untuk pada dalam ini itu adalah akan tidak bukan ada atau tetapi tapi juga lebih sangat karena ketika saat seorang sebuah seekor para oleh sebagai saya aku kamu dia ia mereka kita kami setiap semua selalu pernah setelah sebelum hanya masih sudah telah bisa dapat harus pria wanita anak tua muda rumah malam hari pagi laut hutan anjing kucing kota rahasia cerita menemukan berjalan hidup kematian cinta pintu surat kunci cahaya gelap kecil besar dunia tahun waktu sendirian dua tiga empat lima hewan tempat',
  ms: 'yang dan di ke dari daripada dengan untuk pada dalam ini itu adalah akan tidak bukan ada atau tetapi juga lebih sangat kerana apabila seorang sebuah seekor oleh sebagai saya awak dia mereka kita setiap semua sentiasa selepas sebelum hanya masih sudah telah boleh perlu lelaki wanita budak tua muda rumah malam hari pagi laut hutan anjing kucing bandar rahsia cerita menemui hidup cinta pintu surat kunci cahaya gelap kecil besar dunia tahun masa dua tiga empat lima haiwan tempat',
  vi: 'và là một của những các không người trong với có đã được này khi từ trên anh cô ông bà nó họ tôi bạn nhưng vì để cho rất cũng đang sẽ mỗi ngày đêm như thì ở về ra vào',
}
const LETRAS: ReadonlyArray<readonly [RegExp, number, readonly NarrationLanguage[]]> = [
  [/ñ/u, 1.5, ['es']], [/ß/u, 1.5, ['de']], [/[ãõ]/u, 1, ['pt']], [/å/u, 0.6, ['sv', 'no', 'da']], [/[øæ]/u, 1, ['no', 'da']], [/[őű]/u, 1.5, ['hu']],
  [/[ğış]|i̇/u, 1, ['tr']], [/[ơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/u, 1, ['vi']], [/[łąężźśń]/u, 1, ['pl']], [/[țșă]/u, 1, ['ro']], [/[řěů]/u, 1, ['cs']], [/[ľĺŕ]/u, 1, ['sk']], [/đ/u, 0.7, ['hr']],
  [/[čšž]/u, 0.4, ['hr', 'sl', 'cs', 'sk']], [/ä/u, 0.3, ['de', 'sv', 'fi', 'sk']], [/ö/u, 0.3, ['de', 'sv', 'fi', 'tr', 'hu']], [/ü/u, 0.3, ['de', 'tr', 'hu']], [/[êîûœ]/u, 0.5, ['fr']], [/[èòù]/u, 0.3, ['it', 'fr', 'ca']],
]
const FAMILIAS: ReadonlyArray<readonly NarrationLanguage[]> = [['sv', 'no', 'da'], ['id', 'ms'], ['hr', 'sl'], ['cs', 'sk'], ['nl', 'af']]
const parentes = (a: NarrationLanguage, b: NarrationLanguage) => FAMILIAS.some((f) => f.includes(a) && f.includes(b))
/** Suecos, noruegueses e dinamarqueses; indonésio e malaio…: a mesma ou uma parenta próxima. */
export const saoParentes2612 = (a: NarrationLanguage, b: NarrationLanguage): boolean => a === b || parentes(a, b)
const LINGUAS = Object.keys(PALAVRAS) as NarrationLanguage[]
let donasDe: Map<string, NarrationLanguage[]> | null = null
/** palavra → as línguas que a usam */
function donas(palavra: string): NarrationLanguage[] | undefined {
  if (!donasDe) {
    donasDe = new Map()
    for (const l of LINGUAS) for (const w of new Set((PALAVRAS[l] as string).split(' '))) donasDe.set(w, [...(donasDe.get(w) ?? []), l])
  }
  return donasDe.get(palavra)
}

const semMarcadores = (t: string) => t
  .replace(/\[[^\]]*\]/gu, ' ')
  .replace(/(?:^|\n)\s*(?:HOOK|MICRO REWARD\s*\d*|ESCALATION|RHYTHM|PAYOFF|CTA|SETUP|TWIST|OUTRO|INTRO|LOOP)\s*(?:\([^)]*\))?\s*:/giu, '\n')
/** O texto sem o que alguém fala ou o que é título entre aspas. O apóstrofo ("it's", "l'homme", "1965'te") não é aspa. */
const semAspas = (t: string) => t.replace(/["“”„«»][^"“”„«»\n]{2,400}["“”„«»]/gu, ' ').replace(/(?<![\p{L}\p{N}])['‘]\p{L}[^'‘’\n]{3,200}['’](?![\p{L}\p{N}])/gu, ' ')

export interface LinguaLida2612 {
  /** null = inglês ou sem certeza */
  lingua: NarrationLanguage | null
  /** false = só não deu para separar de uma parenta próxima */
  firme: boolean
  /** o texto é claramente inglês */
  ingles: boolean
}
const NADA: LinguaLida2612 = { lingua: null, firme: false, ingles: false }
type Palavra = { w: string; nome: boolean; caixaAlta: boolean; inicio: boolean }
function palavrasDe(texto: string): { palavras: Palavra[]; titulo: boolean } {
  const todas: Palavra[] = []
  for (const m of texto.matchAll(/\p{L}[\p{L}\p{M}]*/gu)) {
    const antes = texto.slice(0, m.index).replace(/[\s"“”„«»'‘’()*_#•–—-]+$/u, ''), inicio = antes === '' || /[.!?…:;\n]$/u.test(antes) || /\n[\s"“”„«»'‘’()*_#•–—-]*$/u.test(texto.slice(0, m.index))
    todas.push({ w: m[0].toLowerCase(), nome: /^\p{Lu}/u.test(m[0]), caixaAlta: m[0].length > 1 && m[0] === m[0].toUpperCase(), inicio })
  }
  // texto todo em maiúsculas ("EL MISTERIO DE LAS CATACUMBAS"): a maiúscula não diz que é nome. Com quase toda palavra em maiúscula é título ("Cold War Museum In Old Town")
  const longas = todas.filter((p) => p.w.length > 3)
  const tudo = longas.length > 0 && longas.filter((p) => p.caixaAlta).length >= longas.length * 0.8, titulo = todas.length > 0 && todas.filter((p) => p.nome).length >= todas.length * 0.75
  return { palavras: tudo ? todas.map((p) => ({ ...p, nome: false })) : todas, titulo }
}
function lerTrecho(texto: string): LinguaLida2612 {
  const { palavras, titulo } = palavrasDe(texto), n = palavras.length
  if (n < 4) return NADA
  const pontos = Object.fromEntries(LINGUAS.map((l) => [l, 0])) as Record<string, number>
  const provas = Object.fromEntries(LINGUAS.map((l) => [l, new Set<string>()])) as Record<string, Set<string>>
  const alemas = new Set<string>()
  let inglesas = 0, conhecidas = 0
  for (const { w, nome, inicio } of palavras) {
    // maiúscula no meio da frase é nome ("El Cucuy", "Los Angeles"), menos em alemão, onde todo substantivo tem maiúscula, e no título em inglês
    const lista = donas(w), valem = nome && !inicio ? lista?.filter((l) => l === 'de' || (titulo && l === 'en')) : lista
    if (valem?.length) {
      conhecidas++
      if (valem.includes('en')) inglesas++
      if ((!nome || inicio) && valem.includes('de')) alemas.add(w)
      for (const l of valem) { pontos[l] += 1 / (lista as NarrationLanguage[]).length; provas[l].add(w) }
    }
    if (!nome) for (const [re, peso, linguas] of LETRAS) if (re.test(w)) for (const l of linguas) {
      pontos[l] += peso / (linguas.length > 2 ? 1.5 : 1)
      if (linguas.length === 1) provas[l].add(w) // palavra com letra só dessa língua também é prova (em turco há pouca palavra de função)
    }
  }
  if (/[¿¡]/u.test(texto)) pontos.es += 2
  const ordem = LINGUAS.slice().sort((x, y) => pontos[y] - pontos[x]), a = ordem[0]
  const ingles = pontos.en >= 1.5 && inglesas >= n * 0.15 && pontos.en >= pontos[ordem[a === 'en' ? 1 : 0]]
  if (a === 'en') return { ...NADA, ingles }
  const fora = ordem.find((l) => l !== a && !parentes(l, a)) as NarrationLanguage, irma = ordem.find((l) => l !== a && parentes(l, a))
  // o inglês claro manda, e uma palavra solta de outra língua num texto longo não decide
  if (pontos[a] < pontos.en * 3 || inglesas > n * 0.3 || provas[a].size < 3) return NADA
  if (a === 'de' && alemas.size < 2) return NADA // só palavras em maiúscula no meio da frase ("War", "Kind", "An") não fazem um texto alemão
  const passa = n < 8
    ? inglesas === 0 && conhecidas >= n * 0.5 && pontos[a] >= 1 && pontos[a] >= pontos[fora] * 1.5
    : pontos[a] >= (inglesas === 0 ? 1.5 : 2) && pontos[a] >= n * 0.08 && pontos[a] >= pontos[fora] * 1.3
  return passa ? { lingua: a, firme: !irma || pontos[a] - pontos[irma] >= 0.9, ingles: false } : NADA
}

/** O texto sem as falas e os títulos entre aspas, quando fora delas há uma frase inteira; senão, o texto todo. */
export function foraDasAspas2612(texto: string): string {
  const fora = semAspas(texto)
  return (fora.match(/\p{L}[\p{L}\p{M}]*/gu) ?? []).length >= 6 ? fora : texto
}
/** A leitura completa: a língua, se é firme, e se o texto é claramente inglês. */
export function lerLingua2612(texto: unknown, modo: ModoLinguaDaIdeia2612 = LINGUA_DA_IDEIA_2612): LinguaLida2612 {
  if (modo !== 'public') return NADA
  return lerTrecho(foraDasAspas2612(semMarcadores(String(texto ?? '').normalize('NFC')).slice(0, 4000)))
}
/** A língua em que o texto foi escrito, ou null quando não há certeza (o inglês também devolve null: é o padrão de quem chama). */
export const linguaDoTexto2612 = (texto: unknown, modo: ModoLinguaDaIdeia2612 = LINGUA_DA_IDEIA_2612): NarrationLanguage | null => lerLingua2612(texto, modo).lingua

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
