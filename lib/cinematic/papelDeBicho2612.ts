// KINEO-PAPEL-DE-BICHO-2612 — "the secretary bird" virou "the secretary, a person in their thirties… wearing a grey wool coat" numa cena de pássaros. Só nomes compostos conhecidos, par a par: uma lista aberta de
// bichos tirava a pessoa de "A farmer plants a seed" e "The soldier ducks behind a wall". Quando a segunda palavra também é verbo ("the monk seals the letter"), quem decide é o que vem depois; na dúvida, a pessoa
// fica. Aqui está só o pedaço de expressão que os leitores de elenco usam no lugar da lista de papéis. Módulo puro, sem import.
export type ModoPapelDeBicho2612 = 'off' | 'public'
export const PAPEL_DE_BICHO_2612: ModoPapelDeBicho2612 = 'public'

const FANTASIA = 'costume|uniform|statue|figurine'
/** papel → o que, colado nele, faz o nome de outra coisa. À direita, os plurais que também são verbo. */
const COMPOSTOS: Record<string, [string, string?]> = {
  secretary: ['birds?'],
  nurse: [`sharks?|bees?|${FANTASIA}`],
  queen: [`bees?|ants?|wasps?|hornets?|termites?|angelfish|conch|palm|size|${FANTASIA}`, 'palms'],
  king: [`cobras?|penguins?|crab|snake|vultures?|salmon|mackerel|prawns?|cheetahs?|eiders?|protea|proteas|palm|cake|size|sized(?=\\s+(?:bed|mattress|pillow|blanket|sheet)s?(?![A-Za-z]))|${FANTASIA}`, 'crabs|snakes|palms'],
  monk: ['seal|parakeets?', 'seals'],
  soldier: [`ants?|beetles?|termites?|crab|${FANTASIA}`, 'crabs'],
  hunter: ['spiders?'],
  worker: ['bees?|ants?|termites?'],
  pirate: [`ship|boat|flag|hat|${FANTASIA}`, 'ships|flags|hats'],
  cowboy: [`hat|boot|${FANTASIA}`, 'hats|boots'],
  princess: [`dress|${FANTASIA}`],
  knight: [FANTASIA],
  witch: [`hat|${FANTASIA}`],
  baby: ['elephant|lion|tiger|leopard|cheetah|giraffe|zebra|rhino|hippo|panda|bear|wolf|fox|deer|monkey|gorilla|chimpanzee|orangutan|kangaroo|koala|sloth|otter|seal|whale|dolphin|shark|octopus|turtle|tortoise|crocodile|alligator|dinosaur|dragon|bird|owl|penguin|eagle|duck|chick|goat|sheep|horse|cow|pig|rabbit|squirrel|hedgehog'],
}
const FIM = "(?![A-Za-z0-9'’-])"
/** Depois de um verbo vem o que ele pega ("seal the door", "ship his gold"). */
const OBJETO = 'the|an?|his|her|their|its|my|your|our|this|these|those|it|him|them|up|off'
const SO_NOME = `(?!\\s+(?:${OBJETO})${FIM})`
/** O plural que também é verbo só é nome quando logo depois vem o verbo DELE, no plural: "the monk seals swim", "the cowboy boots are red". "The pirate ships gold" continua com o pirata. */
const PLURAL_NOME = `(?=\\s+(?:are|were|have|swim|dive|rest|sleep|lie|sit|stand|shine|glow|gleam|hang|sail|float|drift|move|crawl|slither|hunt|eat|live|gather|wait|sway|grow|wave)${FIM})`
const depois = (papel: string): string => {
  const par = COMPOSTOS[papel.toLowerCase()]
  return par ? `[\\s-]+(?:(?:${par[0]})${FIM}${SO_NOME}${par[1] ? `|(?:${par[1]})${FIM}${PLURAL_NOME}` : ''})` : ''
}

/** "king" + "cobra rises": o papel é o começo do nome do bicho, da planta ou da coisa. */
export const coladoNaCoisa2612 = (papel: string, resto: string, modo: ModoPapelDeBicho2612 = PAPEL_DE_BICHO_2612): boolean => modo === 'public' && !!depois(papel) && new RegExp('^' + depois(papel), 'i').test(' ' + resto)

/** A lista de papéis, em que o papel que começa um nome composto conhecido não conta como gente. Os outros ficam letra por letra. */
export const comoGente2612 = (papeis: string, modo: ModoPapelDeBicho2612 = PAPEL_DE_BICHO_2612): string => (modo !== 'public' ? papeis : papeis.split('|').map((p) => (depois(p) ? `${p}(?!${depois(p)})` : p)).join('|'))
