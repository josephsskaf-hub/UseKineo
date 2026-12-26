// KINEO-PAPEL-DE-BICHO-2612 — "the secretary bird" virou "the secretary, a person in their thirties… wearing a grey wool coat" numa cena de pássaros. Papel de gente colado num bicho, planta ou coisa é o nome dela:
// nurse shark, king penguin, soldier ant, pirate ship, cowboy hat, king size bed. Aqui fica só o pedaço de expressão que os leitores de elenco usam no lugar da lista de papéis. Módulo puro, sem import.
export type ModoPapelDeBicho2612 = 'off' | 'public'
export const PAPEL_DE_BICHO_2612: ModoPapelDeBicho2612 = 'public'

// singular e plural; bicho e planta que não são verbo depois de um papel no singular ("The captain ships the goods" tem "ships", que não está aqui)
const BICHO = 'birds?|sharks?|bees?|ants?|penguins?|seals?|crabs?|cobras?|snakes?|vipers?|pythons?|rattlesnakes?|moths?|butterfl(?:y|ies)|beetles?|bugs?|wasps?|hornets?|termites?|spiders?|tarantulas?|scorpions?|fish(?:es)?|angelfish|eels?|rays?|salmon|snappers?|mackerels?|prawns?|shrimps?|lobsters?|snails?|slugs?|worms?|jellyfish|octopus(?:es)?|squids?|whales?|dolphins?|orcas?|porpoises?|vultures?|eagles?|hawks?|falcons?|kites?|owls?|parrots?|parakeets?|finch(?:es)?|geese|goose|ducks?|swans?|crows?|ravens?|kingfishers?|woodpeckers?|herons?|storks?|cranes?|pigeons?|doves?|frogs?|toads?|lizards?|geckos?|turtles?|tortoises?|crocodiles?|alligators?|lions?|tigers?|leopards?|cheetahs?|jaguars?|wol(?:f|ves)|fox(?:es)?|bears?|monkeys?|apes?|gorillas?|chimps?|chimpanzees?|elephants?|rhinos?|giraffes?|zebras?|deer|elks?|moose|antelopes?|horses?|pon(?:y|ies)|dogs?|cats?|kittens?|pupp(?:y|ies)|rabbits?|bunn(?:y|ies)|hares?|rats?|mice|mouse|squirrels?|bats?|pigs?|cows?|sheep|goats?|lambs?|chickens?|hens?|chicks?|animals?|insects?|reptiles?|mammals?'
const PLANTA = 'orchids?|lil(?:y|ies)|roses?|palms?|ferns?|thistles?|cact(?:us|i)|mushrooms?|trees?|plants?|flowers?|oaks?|protea|vines?|crops?'
const COISA = 'size|sized|ship|boat|hat|hats|boots|costume|costumes|uniform|uniforms|outfit|doll|dolls|toy|toys|statue|statues|figurine|figurines|puppet|puppets|mask|masks|movie|movies|cartoon|museum|school|office|market|bed|beds|mattress|cake|cakes|crown|throne|chair|table|desk|bench|bag|badge|helmet|suit|dress|shoes|sandwich|salad|soup|pie|bread|cookie|cookies|crab|chess|piece|card|cards|flag|flags|cap|cabin|quarters|robot|robots|game|games|app|software|truck|van|car|bus|station|house|hut|tower|castle|hall|street|island|bay|bridge|valley|mountain'
const GENTE_COMUM = 'boy|girl|man|woman|kid|child|toddler|teen|teenager|person|guy|gentleman|friend|stranger|neighbou?r|villager|elder|mother|father|grandmother|grandfather|grandpa|grandma|sister|brother|son|daughter|uncle|aunt'
const NAO_COLADO = `(?!\\s+(?:${BICHO}|${PLANTA}|${COISA})(?![A-Za-z0-9'’-]))`

const COISA_2612 = new RegExp(`^(?:${BICHO}|${PLANTA}|${COISA})$`, 'i'), COMUM_2612 = new RegExp(`^(?:${GENTE_COMUM})$`, 'i')
/** "king" + "cobra": o papel é o começo do nome do bicho, da planta ou da coisa. */
export const coladoNaCoisa2612 = (papel: string, seguinte: string | undefined, modo: ModoPapelDeBicho2612 = PAPEL_DE_BICHO_2612): boolean => modo === 'public' && !!seguinte && !COMUM_2612.test(papel) && COISA_2612.test(seguinte)

/** A lista de papéis, sem o papel que é o começo do nome de um bicho, planta ou coisa. "Boy", "man" e parentes ficam como estavam ("watch the boy fish"). */
export const comoGente2612 = (papeis: string, modo: ModoPapelDeBicho2612 = PAPEL_DE_BICHO_2612): string => {
  if (modo !== 'public') return papeis
  const comuns = new Set(GENTE_COMUM.replace('neighbou?r', 'neighbor|neighbour').split('|')), todos = papeis.split('|'), fixos = todos.filter((p) => comuns.has(p)), resto = todos.filter((p) => !comuns.has(p))
  return [fixos.join('|'), resto.length ? `(?:${resto.join('|')})${NAO_COLADO}` : ''].filter(Boolean).join('|')
}
