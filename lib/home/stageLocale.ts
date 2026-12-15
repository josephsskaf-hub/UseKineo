import { covers, openingShip } from './stageFilms'

// Editorial titles and synopses only. Keep the original media, idea and destination.
type Cover = [string, string, string, string]
const localized: Record<string, Record<string, Cover>> = {
  pt: {
    [openingShip.id]: ["Mistério","O navio vazio","na tempestade","Um navio surge da névoa. As velas estão cheias. Onde está a tripulação?"],
    'ed95d4a6-79f9-444e-8b29-0d6b9c1c05eb': ["Suspense","O trem","da noite","Uma mulher embarca no último trem. Há uma mala vermelha no seu lugar."],
    'f3de57b0-3486-4400-ba72-c9390774d426': ["Aventura","Nove","na neve","Nove pessoas cruzam uma passagem na montanha. Ao amanhecer, a barraca está vazia."],
    '7ffd064e-cb37-4a97-a207-70a202bc72b6': ["História","O alfabeto","secreto","Um livro de plantas estranhas. Uma língua que ninguém consegue ler."],
    '9aacaf46-49d9-46fb-8b7e-ef7d01d77592': ["Ficção científica","Uma luz","no escuro","Uma estrela pisca duas vezes. Uma menina acende a lanterna. O céu responde."],
    'raposa-lanterna': ["Aventura","A raposa","e a lanterna","Com uma única lanterna, uma raposinha ilumina o caminho pela floresta."],
    dragaozinho: ["Aventura","O dragãozinho","com medo do fogo","Um pequeno dragão fica cara a cara com seu maior medo."],
    wolf: ["Aventura","O pequeno","lobinho","Um lobinho parte em busca da própria voz."],
    pumpkin: ["Fantasia","A abóbora","de chapéu pontudo","Que magia uma pequena abóbora pode esconder sob o chapéu?"],
    'boneco-de-neve': ["Aventura","O boneco de neve","e o sol","Será que um boneco de neve pode aproveitar um dia de sol?"],
  },
  es: {
    [openingShip.id]: ["Misterio","El barco vacío","en la tormenta","Un barco surge de la niebla. Las velas están hinchadas. ¿Dónde está la tripulación?"],
    'ed95d4a6-79f9-444e-8b29-0d6b9c1c05eb': ["Suspense","El tren","nocturno","Una mujer sube al último tren. Hay una maleta roja en su asiento."],
    'f3de57b0-3486-4400-ba72-c9390774d426': ["Aventura","Nueve","en la nieve","Nueve excursionistas cruzan un puerto de montaña. Al amanecer, la tienda está vacía."],
    '7ffd064e-cb37-4a97-a207-70a202bc72b6': ["Historia","El alfabeto","secreto","Un libro de plantas extrañas. Un idioma que nadie sabe leer."],
    '9aacaf46-49d9-46fb-8b7e-ef7d01d77592': ["Ciencia ficción","Una luz","en la oscuridad","Una estrella parpadea dos veces. Una niña enciende su linterna. El cielo responde."],
    'raposa-lanterna': ["Aventura","El zorro","y el farol","Un zorrito ilumina el camino por el bosque con un solo farol."],
    dragaozinho: ["Aventura","El dragoncito","que temía al fuego","Un pequeño dragón se enfrenta a su mayor miedo."],
    wolf: ["Aventura","El pequeño","lobezno","Un joven lobo sale en busca de su propia voz."],
    pumpkin: ["Fantasía","La calabaza","del sombrero de punta","¿Qué magia esconde una pequeña calabaza bajo el sombrero?"],
    'boneco-de-neve': ["Aventura","El muñeco de nieve","y el sol","¿Podrá un muñeco de nieve disfrutar de un día soleado?"],
  },
  de: {
    [openingShip.id]: ["Geheimnis","Das leere Schiff","im Sturm","Ein Schiff taucht aus dem Nebel auf. Die Segel sind voll. Wo ist die Besatzung?"],
    'ed95d4a6-79f9-444e-8b29-0d6b9c1c05eb': ["Thriller","Der Zug","durch die Nacht","Eine Frau steigt in den letzten Zug. Auf ihrem Platz liegt ein roter Koffer."],
    'f3de57b0-3486-4400-ba72-c9390774d426': ["Abenteuer","Neun","im Schnee","Neun Wanderer überqueren einen Bergpass. Am Morgen ist ihr Zelt leer."],
    '7ffd064e-cb37-4a97-a207-70a202bc72b6': ["Geschichte","Das geheime","Alphabet","Ein Buch voller seltsamer Pflanzen. Eine Sprache, die niemand lesen kann."],
    '9aacaf46-49d9-46fb-8b7e-ef7d01d77592': ["Science-Fiction","Ein Licht","im Dunkeln","Ein Stern blinkt zweimal. Ein Mädchen gibt ein Lichtsignal. Der Himmel antwortet."],
    'raposa-lanterna': ["Abenteuer","Der Fuchs","und die Laterne","Ein kleiner Fuchs erhellt mit einer einzigen Laterne den Weg durch den Wald."],
    dragaozinho: ["Abenteuer","Der kleine Drache","mit Angst vor Feuer","Ein kleiner Drache begegnet seiner größten Angst."],
    wolf: ["Abenteuer","Der junge","Wolf","Ein junger Wolf macht sich auf die Suche nach seiner eigenen Stimme."],
    pumpkin: ["Fantasie","Der Kürbis","mit dem Spitzhut","Was für einen Zauber verbirgt ein kleiner Kürbis unter seinem Hut?"],
    'boneco-de-neve': ["Abenteuer","Der Schneemann","und die Sonne","Kann ein Schneemann einen sonnigen Tag genießen?"],
  },
  fr: {
    [openingShip.id]: ["Mystère","Le navire vide","dans la tempête","Un navire surgit de la brume, toutes voiles dehors. Où est l’équipage ?"],
    'ed95d4a6-79f9-444e-8b29-0d6b9c1c05eb': ["Suspense","Le train","de nuit","Une femme monte dans le dernier train. Une valise rouge occupe sa place."],
    'f3de57b0-3486-4400-ba72-c9390774d426': ["Aventure","Neuf","dans la neige","Neuf randonneurs franchissent un col. À l’aube, leur tente est vide."],
    '7ffd064e-cb37-4a97-a207-70a202bc72b6': ["Histoire","L’alphabet","secret","Un livre rempli de plantes étranges. Une langue que personne ne sait lire."],
    '9aacaf46-49d9-46fb-8b7e-ef7d01d77592': ["Science-fiction","Une lueur","dans la nuit","Une étoile clignote deux fois. Une fille allume sa lampe. Le ciel répond."],
    'raposa-lanterna': ["Aventure","Le renard","et la lanterne","Un petit renard éclaire le chemin dans la forêt avec une seule lanterne."],
    dragaozinho: ["Aventure","Le petit dragon","qui craignait le feu","Un minuscule dragon se retrouve face à sa plus grande peur."],
    wolf: ["Aventure","Le petit","louveteau","Un jeune loup part à la recherche de sa propre voix."],
    pumpkin: ["Fantastique","La citrouille","au chapeau pointu","Quelle magie une petite citrouille peut-elle cacher sous son chapeau ?"],
    'boneco-de-neve': ["Aventure","Le bonhomme de neige","et le soleil","Un bonhomme de neige peut-il profiter d’une journée ensoleillée ?"],
  },
  it: {
    [openingShip.id]: ["Mistero","La nave vuota","nella tempesta","Una nave emerge dalla nebbia a vele spiegate. Dov’è l’equipaggio?"],
    'ed95d4a6-79f9-444e-8b29-0d6b9c1c05eb': ["Thriller","Il treno","notturno","Una donna sale sull’ultimo treno. Una valigia rossa occupa il suo posto."],
    'f3de57b0-3486-4400-ba72-c9390774d426': ["Avventura","Nove","nella neve","Nove escursionisti attraversano un valico. All’alba la loro tenda è vuota."],
    '7ffd064e-cb37-4a97-a207-70a202bc72b6': ["Storia","L’alfabeto","segreto","Un libro pieno di piante strane. Una lingua che nessuno sa leggere."],
    '9aacaf46-49d9-46fb-8b7e-ef7d01d77592': ["Fantascienza","Una luce","nel buio","Una stella lampeggia due volte. Una bambina accende la torcia. Il cielo risponde."],
    'raposa-lanterna': ["Avventura","La volpe","e la lanterna","Una piccola volpe illumina il sentiero nel bosco con una sola lanterna."],
    dragaozinho: ["Avventura","Il draghetto","che temeva il fuoco","Un piccolo drago affronta la sua paura più grande."],
    wolf: ["Avventura","Il piccolo","lupo","Un giovane lupo parte alla ricerca della propria voce."],
    pumpkin: ["Fantasia","La zucca","col cappello a punta","Quale magia può nascondere una piccola zucca sotto il cappello?"],
    'boneco-de-neve': ["Avventura","Il pupazzo di neve","e il sole","Può un pupazzo di neve godersi una giornata di sole?"],
  },
}

export function stageLanguage(language: string) {
  return Object.prototype.hasOwnProperty.call(localized, language) ? language : 'en'
}

export function stageCover(id: string, language: string): Cover {
  return localized[language]?.[id] ?? covers[id]
}
