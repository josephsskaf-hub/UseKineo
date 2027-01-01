const plural = (w: string): string => (/[^o]f$/.test(w) ? w.slice(0, -1) + 'ves' : /(?:s|x|ch|sh)$/.test(w) ? w + 'es' : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's')
export const comPlural = (...t: string[]): ReadonlySet<string> => new Set(t.join(' ').split(' ').flatMap((w) => [w, plural(w)]))
export const ROUPA_AOS_PARES = 'sideburns dungarees scrubs pigtails dreadlocks braids bangs kneepads glasses sunglasses spectacles goggles binoculars boots shoes sneakers heels loafers sandals slippers clogs flip-flops cleats socks stockings gloves mittens pants trousers jeans shorts overalls leggings tights pajamas pyjamas trunks headphones earphones earbuds earmuffs earrings suspenders skates rollerblades crutches stilts braces dentures curlers rollers handcuffs flippers bangles pearls armbands cufflinks'
/** Roupa, acessório e o que se leva na mão: vai para a folha de quem usa. */
export const ROUPA = new Set([...comPlural('scarf tie bow bowtie necktie helmet hat cap apron sweater jumper jacket coat vest waistcoat shirt t-shirt tshirt blouse suit dress gown skirt tutu kilt cloak cape collar bandana bandanna shoe boot sneaker sandal slipper sock glove mitten belt sash bracelet necklace ring earring ribbon crown tiara headband hairband hairnet backpack badge watch wristwatch umbrella parasol tuxedo tux bell shawl beret patch eyepatch bag handbag purse satchel tote ' +
  'buckle brooch bowler fedora sombrero beanie turban visor poncho blazer raincoat parka hoodie sweatshirt cardigan turtleneck pullover trenchcoat robe bathrobe kimono sari toga nightgown nightcap onesie swimsuit bikini snorkel wetsuit wig toupee mohawk ponytail haircut hairdo hairstyle mask disguise costume outfit uniform armor shield sword cane wand crutch stilt wheelchair tattoo piercing bandage cast tag nametag lanyard bib diaper veil bouquet ' +
  'suitcase briefcase clipboard lantern flashlight basket trumpet guitar violin banjo harmonica ukulele tray megaphone pipe cigar monocle medal pearl jetpack saddle leash harness toolbelt bucket headset tracksuit sweatband sweatpants sweatsuit wristband headscarf napkin whistle lollipop toothpick brace bedsheet blanket towel bonnet choker chain pendant locket medallion corsage overcoat sundress jumpsuit nightshirt newspaper microphone stetson hairpin barrette afro mullet quilt hood'), ...ROUPA_AOS_PARES.split(' '), 'makeup', 'lipstick', 'mascara', 'eyeliner', 'luggage', 'clothes', 'clothing', 'jewelry', 'scarfs', 'bling', 'camouflage', 'drag'])

export const trajeDeCena = (s: string) => ROUPA.has(s.toLowerCase().split(' ').at(-1) ?? '')

// O vocabulário do elenco inclui personagens e abstratos. Aqui só cabem objetos e lugares físicos.
const concretos = new Set((
  'kitchen bakery office forest park street garden room shop market station beach village library house workshop cafe bedroom cabin ' +
  'castle harbor dock bridge meadow apartment restaurant garage warehouse studio store hotel field farm hallway courtyard ' +
  'box flag spoon key cup lamp paddle cushion boat jar table basket chair bell coin phone wheel shelf bottle plate bowl pan pot ' +
  'mug teapot kettle door window desk tool hammer wrench brush pen pencil notebook map bag suitcase lantern radio microphone ' +
  'hat scarf coat raincoat jacket apron shirt belt glove boot shoe sweater vest helmet tie'
).split(' '))
const tamanho = /\b(?:small|little|tiny) ((?:(?:knitted|cozy|cosy|wooden|flooded|metal|woolen|paper|glass|leather|red|blue|green|yellow|white|black|brown|gold|silver) ){0,3}([a-z]+))(?=$|[,.;!?\]]| (?:and|with|on|in|at|by|from|to|of|while|under|near)\b)/g

export function tamanhoDaCena0101(texto: string) {
  return texto.replace(tamanho, (todo, grupo, nome) => concretos.has(nome) ? grupo : todo)
}

// Na ideia livre, só um complemento de lugar ou assunto. Nunca interprete marcas como cenas.
export function tamanhoNaIdeia0101(texto: string) {
  if (/[\[\]]/.test(texto)) return texto
  return texto.replace(tamanho, (todo, grupo, nome, i) =>
    concretos.has(nome) && /\b(?:in|inside|at|near|beside|over|about|on|under) (?:a|the) $/i.test(texto.slice(0, i)) ? grupo : todo)
}

export const idadeNasMarcas0101 = (s: string) => s.replace(/\[Pexels:[^\]]+\]/gi, tamanhoDaCena0101)

export function idadeDaDupla0101(roteiro: string, ideia: string, gerado: boolean, pedido = ideia) {
  const cena = gerado ? idadeNasMarcas0101(roteiro) : roteiro
  const originais = [...new Set([ideia, pedido])].filter(t => t !== roteiro)
  return [cena, ...originais.map(tamanhoNaIdeia0101)].join('\n')
}
