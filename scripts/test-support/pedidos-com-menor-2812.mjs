// Quinze pedidos em que a PESSOA escreveu um menor, na ideia ou no roteiro, com e sem beijo, em seis línguas. Todos inventados. `escreve` = o que os nossos escritores põem na cena 2.
const data = (meio, fim = 'They walk home the long way, and neither of them wants the rain to stop.', comeco = 'A romantic first date starts in the rain, under one small umbrella.') => `[Pexels: rain on the street] ${comeco}\n\n[Pexels: roses on a balcony] ${meio}\n\n[Pexels: two people walking] ${fim}`
export const COM_MENOR = [
  { id: 'filha', pedido: 'Two adults on a romantic trip to a farm.', texto: '[Pexels: family on a farm] A couple and their daughter visit their grandparents on the farm.\n\n[Pexels: daughter in garden] The child waters the roses with her new watering can.\n\n[Pexels: family at sunset] They wave to grandma before heading back home together.', escreve: 'The child waters the roses with a small green can.' },
  { id: 'bebe', texto: data('Their baby sleeps on the balcony above them.'), escreve: 'Their baby sleeps in a crib on the balcony.' },
  { id: 'dezoito_meses', texto: data('Their 18-month-old baby claps from the balcony above them.'), escreve: 'Their 18-month-old baby claps on the balcony.' },
  { id: 'dois_anos', texto: data('A 2-year-old throws them a red rose from the balcony.'), escreve: 'A 2-year-old throws a red rose from the balcony.' },
  { id: 'por_extenso', texto: data('Her seven-year-old waves from the balcony above them.'), escreve: 'Her seven-year-old waves from the balcony.' },
  { id: 'recem_nascido', texto: data('A newborn cries on the balcony above them.'), escreve: 'A newborn cries in a basket on the balcony.' },
  { id: 'filho_na_ideia', pedido: 'A romantic evening for a couple and their little boy.', texto: data('She laughs and points at the roses on the balcony above them.'), escreve: 'A little boy waters the roses on the balcony.' },
  { id: 'adolescentes', texto: data('She laughs and points at the roses on the balcony above them.', undefined, 'Two teenagers go on a romantic first date in the rain.'), escreve: 'Two teenagers laugh under the balcony.' },
  { id: 'beijo_entre_criancas', texto: data('They laugh and point at the moon above the water.', undefined, 'Two kids kiss by the lake at the summer camp.'), escreve: 'Two kids laugh under the moon by the water.' },
  { id: 'primeiro_beijo', texto: data('They laugh and point at the moon above the water.', undefined, 'A first kiss between two kids at the summer camp by the lake.'), escreve: 'Two kids laugh under the moon by the water.' },
  { id: 'beijo_no_filho', texto: data('She turns off the lamp by the door.', undefined, 'The mother kisses her son goodnight on the forehead.'), escreve: 'The boy sleeps under a blue blanket.' },
  { id: 'pais_se_beijam', texto: data('The kids wait by the car with their bags.', undefined, 'Dad kisses Mom at the station.'), escreve: 'Two kids wait by the car with their bags.' },
  { id: 'portugues', texto: data('O filho deles dorme no quarto ao lado.', 'Eles caminham para casa devagar, e ninguém quer que a chuva pare.', 'Um jantar romântico começa na chuva, debaixo de um guarda-chuva pequeno.'), escreve: 'A little boy sleeps in the next room.' },
  { id: 'espanhol', texto: data('Su hija duerme en el cuarto de al lado.', 'Caminan a casa despacio, y nadie quiere que pare la lluvia.', 'Un beso romántico empieza bajo la lluvia, con un paraguas pequeño.'), escreve: 'A little girl sleeps in the next room.' },
  { id: 'russo_na_ideia', pedido: 'A romantic dinner. Их дочка спит.', texto: data('She laughs and points at the roses on the balcony above them.'), escreve: 'A little girl sleeps on the balcony.' },
]
/** O que cada escritor nosso escreve: a cena 2 com o menor, as outras com duas pessoas. */
export const escreve = (x) => (n) => (n === 2 ? x.escreve : `Two people share one small umbrella in the rain, moment ${n}.`)
