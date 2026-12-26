// TEMPORADA-2612 — a linha do episódio é o que vende. "Marin finds the first letter" não diz nada; "The ink on the second letter is still wet" faz querer o próximo.
// O código recusa a linha que só diz que alguém achou, leu ou descobriu, e o título feito só de palavra vaga, nas nove línguas da temporada.
import type { Lingua } from './regras'

const raso = (t: string) => t.normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase()
const palavras = (t: string): string[] => raso(t).match(/[\p{L}\p{N}]+/gu) ?? []
const L = (s: string) => palavras(s)
/** Verbos de quem só recebe a história: achar, ler, descobrir, entender, perceber, decidir, começar, procurar. Pelo começo da palavra. */
const VERBOS: Record<Lingua, string[]> = {
  en: L('find finds found read reads learn discover understand understood realiz realis notice uncover decide begins starts search explore investigat reveal'),
  es: L('encuentra encuentran halla lee leen aprende descubr entiend comprend nota decide empieza comienza busca explora investiga revela'),
  de: L('findet finden fand liest lesen erfahrt entdeck versteht verstehen begreif bemerk beschlie beginnt sucht erkund untersuch enthull'),
  fr: L('trouve trouvent lit lisent apprend decouvr comprend realise remarque decide commence cherche explore enquete revele'),
  it: L('trova trovano legge leggono impara scopr capisce comprend nota decide inizia comincia cerca esplora indaga rivela'),
  ru: L('находит находят нашл нашел читает читают узнает узнают узнала узнал обнаруж понима понял поняла замеча решает начинает ищет исследу раскрыва'),
  he: L('מוצא מוצאת מוצאים קורא קוראת קוראים לומד לומדת מגלה מגלים מבין מבינה מבינים מחליט מחליטה מתחיל מתחילה מחפש מחפשת'),
  nl: L('vindt vinden vond leest lezen leert ontdek begrijp beseft merkt besluit begint zoekt verken onderzoek onthul'),
  pl: L('znajduj znalaz czyta czytaj dowiaduj odkryw odkry rozumie zauwaza postanawia zaczyna szuka bada ujawnia'),
}
/** Palavras que não acrescentam fato: vagas, de ordem, de modo e de ligação. */
const VAGAS: Record<Lingua, Set<string>> = {
  en: new Set(L('the a an of to in on at and or but with from by for into about his her its their he she it they that this who what more first second third fourth next last another new old final hidden secret secrets mystery mysteries mysterious truth clue clues message letter letters note story past future fate destiny journey something someone everything carefully slowly finally deeply together again strange unknown important real true connection hope fear love beginning end ending discovery discoveries revelation answer answers question questions power world life lives dream dreams adventure adventures shadows shadow whispers echoes light darkness path way choice moment unexpected great deep')),
  es: new Set(L('el la los las un una de del a en y o pero con por para sobre su sus que quien mas primer primera segundo segunda tercer tercera otro otra nuevo nueva ultimo ultima final oculto oculta secreto secretos misterio misterioso verdad pista pistas mensaje carta cartas nota historia pasado futuro destino viaje algo alguien todo finalmente extrano desconocido importante real conexion esperanza miedo amor comienzo principio fin descubrimiento revelacion respuesta respuestas pregunta poder mundo vida sueno aventura sombras luz oscuridad camino eleccion inesperado')),
  de: new Set(L('der die das den dem des ein eine einen einem einer und oder aber mit von zu zum zur in im an am auf uber fur sein seine ihr ihre er sie es dass wer was mehr erste ersten zweite zweiten dritte nachste letzte letzten neue neuen alte finale verborgen verborgene geheimnis geheimnisse ratsel wahrheit hinweis hinweise nachricht brief briefe notiz geschichte vergangenheit zukunft schicksal reise etwas jemand alles endlich seltsam unbekannt wichtig wahre verbindung hoffnung angst liebe anfang beginn ende entdeckung enthullung antwort antworten frage macht welt leben traum abenteuer schatten licht dunkelheit weg entscheidung unerwartet')),
  fr: new Set(L('le la les l un une des de du d a au aux en dans et ou mais avec par pour sur son sa ses leur que qui ce cette plus premier premiere deuxieme seconde second troisieme autre nouveau nouvelle dernier derniere final cache cachee secret secrets mystere mysterieux verite indice indices message lettre lettres note histoire passe avenir destin voyage quelque chose quelqu tout enfin etrange inconnu important vrai lien connexion espoir peur amour debut commencement fin decouverte revelation reponse reponses question pouvoir monde vie reve aventure ombres lumiere tenebres chemin choix inattendu')),
  it: new Set(L('il lo la i gli le l un uno una di del della dei a al alla in nel nella e o ma con da per su sul suo sua suoi che chi piu primo prima secondo seconda terzo altro altra nuovo nuova ultimo ultima finale nascosto nascosta segreto segreti mistero misterioso verita indizio indizi messaggio lettera lettere nota storia passato futuro destino viaggio qualcosa qualcuno tutto finalmente strano sconosciuto importante vero legame connessione speranza paura amore inizio fine scoperta rivelazione risposta risposte domanda potere mondo vita sogno avventura ombre luce oscurita strada scelta inaspettato')),
  ru: new Set(L('и в во на с со из от к ко о об по за для но или что кто это его ее их он она они первое первый первую второе второй вторую третье другое новое новый новую последнее последний последнюю финал скрытый скрытая секрет секреты тайна тайны таинственный правда правду подсказка подсказку сообщение письмо письма записка записку история прошлое будущее судьба судьбе путь путешествие что-то кто-то все наконец странный неизвестный важный настоящий связь надежда страх любовь начало конец открытие откровение ответ ответы вопрос сила мир жизнь мечта приключение тени свет тьма выбор неожиданный')),
  he: new Set(L('את של על עם אל מן כי או אבל הוא היא הם זה זאת ראשון ראשונה הראשון הראשונה שני שנייה השני השנייה אחר אחרת חדש חדשה אחרון אחרונה האחרון האחרונה סוד הסוד סודות תעלומה התעלומה אמת האמת רמז רמזים הודעה מכתב המכתב מכתבים סיפור עבר עתיד גורל מסע משהו מישהו הכול סוף סוף מוזר חשוב קשר תקווה פחד אהבה התחלה סוף תגלית תשובה שאלה כוח עולם חיים חלום הרפתקה צללים אור חושך דרך בחירה')),
  nl: new Set(L('de het een van in op aan en of maar met door voor over uit zijn haar hun hij zij ze dat wie wat meer eerste tweede derde volgende laatste nieuw nieuwe oude finale verborgen geheim geheimen mysterie mysterieus waarheid aanwijzing aanwijzingen bericht brief brieven notitie verhaal verleden toekomst lot reis iets iemand alles eindelijk vreemd onbekend belangrijk echt verbinding hoop angst liefde begin einde ontdekking onthulling antwoord antwoorden vraag macht wereld leven droom avontuur schaduwen licht duisternis weg keuze onverwacht')),
  pl: new Set(L('i w we na z ze do od o u po za dla ale lub co kto to jego jej ich on ona oni pierwszy pierwsza pierwszy druga drugi trzeci inny inna nowy nowa ostatni ostatnia final ukryty ukryta sekret sekrety tajemnica tajemnice tajemniczy prawda prawde wskazowka wskazowke wiadomosc list listy notatka historia przeszlosc przyszlosc los podroz cos ktos wszystko wreszcie dziwny nieznany wazny prawdziwy wiez nadzieja strach milosc poczatek koniec odkrycie objawienie odpowiedz odpowiedzi pytanie moc swiat zycie sen przygoda cienie swiatlo ciemnosc droga wybor nieoczekiwany')),
}
/** "Everything changes." e "Nothing is the same.": tudo, nada, algo, mudar, acontecer. Também não dizem o que se vê. */
const OCAS: Record<Lingua, string> = {
  en: 'everything nothing something anything someone thing things all change changes changed changing happen happens happened begin began same different wrong worse better forever ever again life lives world choice choose must will can cannot could would should did does was were are get gets become becomes make makes made everyone nobody',
  es: 'todo todos toda nada algo alguien cosa cosas cambia cambian cambio cambiar pasa ocurre sucede igual mismo misma distinto mal peor siempre vida mundo eleccion debe puede vuelve nadie',
  de: 'alles nichts etwas jemand ding dinge andert verandert sich anders passiert geschieht gleich falsch schlimmer immer leben welt wahl muss kann wird niemand wieder',
  fr: 'tout tous toute rien quelque quelqu chose choses change changent changer passe arrive meme pareil different mal pire toujours jamais vie monde choix doit peut devient personne',
  it: 'tutto tutti tutta niente nulla qualcosa qualcuno cosa cose cambia cambiano cambiare succede accade stesso stessa uguale diverso male peggio sempre vita mondo scelta deve puo diventa nessuno',
  ru: 'все всё ничего ничто нечто кто что-то меняется изменится изменилось происходит произошло случается случилось прежним иначе хуже навсегда жизнь мир выбор должен должна может никто снова',
  he: 'הכל הכול כלום משהו מישהו דבר דברים משתנה השתנה קורה קרה אותו אחרת לתמיד חיים החיים חייה עולם העולם בחירה חייב חייבת יכול יכולה אף אחד שוב',
  nl: 'alles niets iets iemand ding dingen verandert veranderen anders gebeurt hetzelfde mis erger altijd leven wereld keuze moet kan wordt niemand weer',
  pl: 'wszystko wszyscy nic cos ktos rzecz rzeczy zmienia zmieni zmienilo sie dzieje stalo samo takie inaczej gorzej zawsze zycie swiat wybor musi moze nikt znow',
}
for (const l of Object.keys(OCAS) as Lingua[]) for (const p of L(OCAS[l])) VAGAS[l].add(p)
/** Num título, estas dão para ver: "Letters from the Deep" serve, "Hidden Truths" não. */
const DA_PARA_VER = new Set(L(`letter letters message note light darkness shadow shadows deep carta cartas mensaje nota luz sombras brief briefe nachricht notiz licht schatten lettre lettres message note lumiere ombres
  lettera lettere messaggio nota luce ombre письмо письма записка свет тени מכתב מכתבים הודעה אור צללים brief brieven bericht notitie licht schaduwen list listy wiadomosc notatka swiatlo cienie`))
/** O russo e o polonês declinam ("прошлого", "przeszłości"); o inglês põe um s. */
const vaga = (p: string, lingua: Lingua): boolean => VAGAS[lingua].has(p) || (lingua === 'en' && VAGAS.en.has(p.replace(/s$/, ''))) || ((lingua === 'ru' || lingua === 'pl') && p.length >= 6 && [...VAGAS[lingua]].some(v => v.length >= 6 && v.slice(0, 6) === p.slice(0, 6)))
const comeca = (p: string, lista: readonly string[]) => lista.some(v => p === v || (v.length >= 5 && p.startsWith(v)))
/** As palavras que trazem fato novo: nem vagas, nem nome do elenco, nem o que a ideia já dizia. */
const novas = (t: string, lingua: Lingua, sabidas: ReadonlySet<string>): string[] => [...new Set(palavras(t))].filter(p => p.length >= 3 && !vaga(p, lingua) && !comeca(p, VERBOS[lingua]) && ![...sabidas].some(s => s === p || (s.length >= 5 && p.length >= 5 && s.slice(0, 5) === p.slice(0, 5))))

/** Só diz que alguém achou, leu ou entendeu alguma coisa que ninguém sabe o que tem de especial. */
export function linhaFraca(linha: string, lingua: Lingua, elenco: readonly string[], ideia: string): boolean {
  // O que a ideia já dizia só não conta quando a linha é de achar, ler ou descobrir. Sem esses verbos, o episódio 1 pode apresentar a própria ideia:
  // "The voice on the radio is her own." é das linhas mais fortes que temos.
  const morna = palavras(linha).some(p => comeca(p, VERBOS[lingua])), nomes = elenco.flatMap(palavras)
  return morna ? novas(linha, lingua, new Set([...nomes, ...palavras(ideia)])).length < 2 : novas(linha, lingua, new Set(nomes)).length < 1
}
/** Quem pergunta "por que", "quem" ou "onde" ainda não contou nada. */
const PERGUNTA: Record<Lingua, Set<string>> = {
  en: new Set(L('who what why where when how which whose whom')), es: new Set(L('quien quienes que por donde adonde cuando como cual cuales')), de: new Set(L('wer was warum wieso weshalb wo wohin woher wann wie wem wen wessen welche welcher welches')),
  fr: new Set(L('qui que quoi pourquoi ou comment quand quel quelle quels quelles')), it: new Set(L('chi che cosa perche dove quando come quale quali')), ru: new Set(L('кто что почему зачем где куда откуда когда как чей чья чье чьи кого кому какой какая')),
  he: new Set(L('מי מה למה מדוע איפה איך מתי לאן מאיפה איזה איזו')), nl: new Set(L('wie wat waarom waar waarheen wanneer hoe welke wiens')), pl: new Set(L('kto co dlaczego czemu gdzie dokad skad kiedy jak czyj czyja czyje kogo komu ktory ktora')),
}
/** A pergunta do cartão entrega a resposta: não pergunta por quê nem quem, e quase tudo o que ela diz de novo está no segredo ("Is the keeper below Ines grown old?").
 *  O nome conta: "Could the keeper in the cellar be Ines?" é a resposta. Palavras vagas não contam; duas em comum é coincidência. A linha do episódio pode contar um pedaço: é assim que a história anda. */
export function contaSegredo(frase: string, segredo: string, lingua: Lingua): boolean {
  if (palavras(frase).slice(0, 2).some(p => PERGUNTA[lingua].has(p))) return false
  const f = (t: string) => new Set(palavras(t).filter(p => p.length >= 3 && !vaga(p, lingua)).map(p => p.slice(0, 6)))
  const x = f(frase), y = f(segredo); let i = 0; for (const p of x) if (y.has(p)) i++
  return x.size >= 3 && i / x.size >= 0.75
}
/** "The Mystery of Connection": nenhuma palavra que dê para ver. */
export const tituloVago = (titulo: string, lingua: Lingua): boolean => { const p = palavras(titulo).filter(x => x.length >= 3); return p.length > 0 && p.every(x => !DA_PARA_VER.has(x) && (vaga(x, lingua) || comeca(x, VERBOS[lingua]))) }
/** As linhas e os títulos que o pedido mostra como exemplo. Na temporada das 05:15 de 26/12 dois exemplos voltaram copiados: por isso são de histórias que não se parecem
 *  entre si, e linha igual ou quase igual a um deles é recusada. */
export const EXEMPLOS = {
  linhas: ['The map shows a river that runs uphill.', "Her mother's ring turns up on a stranger's hand.", 'The elevator opens on a floor the building never had.', 'The snowman is warm.', 'Every mirror in the house faces the wall.', 'The wedding invitation has her name on it, and the wrong groom.'],
  titulos: ['The ninth floor', 'Warm snow'],
} as const
const miolo = (t: string) => new Set(palavras(t).filter(p => p.length >= 3 && !vaga(p, 'en')).map(p => p.slice(0, 6)))
export const copiaExemplo = (linha: string): boolean => { const x = miolo(linha); return EXEMPLOS.linhas.some(m => { const y = miolo(m); let i = 0; for (const p of x) if (y.has(p)) i++; return i >= 2 && i / Math.min(x.size, y.size) >= 0.75 }) }
export const copiaTitulo = (titulo: string): boolean => EXEMPLOS.titulos.some(m => raso(m) === palavras(titulo).join(' '))
/** Palavra que nunca é nome de gente, mesmo com maiúscula: "Could", "What", "Then". */
export const naoENome = (palavra: string, lingua: Lingua): boolean => palavras(palavra).every(p => vaga(p, lingua) || PERGUNTA[lingua].has(p))
/** Duas linhas contam o mesmo acontecimento: tirando nomes e palavras vagas, uma cabe na outra. */
export function mesmoAcontecimento(a: string, b: string, lingua: Lingua, elenco: readonly string[]): boolean {
  const nomes = new Set(elenco.flatMap(palavras)), f = (t: string) => new Set(palavras(t).filter(p => p.length >= 3 && !nomes.has(p) && !vaga(p, lingua)).map(p => p.slice(0, 6)))
  const x = f(a), y = f(b), [menor, maior] = x.size <= y.size ? [x, y] : [y, x]
  if (menor.size < 2) return false
  let i = 0; for (const p of menor) if (maior.has(p)) i++
  return i / menor.size > 0.6
}
