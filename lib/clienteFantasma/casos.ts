import { STANDARD_DURATIONS, type StandardDuration } from '@/lib/standardDurations'

export type Caso = {
  caso: string
  texto: string
  segundos: StandardDuration
  lingua: 'en' | 'es' | 'de'
  colado?: boolean
  fala?: string
  personagens?: 1 | 2
  gratis?: boolean
}

const titulo = 'What makes a shadow turn blue?'
const legenda = 'Stand beside a white wall on a sunny morning and hold a leaf above the surface. The leaf blocks the direct light from the sun. Light from the rest of the sky still reaches the wall underneath it. That light carries a faint blue tint. Your eyes usually adjust so quickly that you never notice the difference. Put a piece of white paper beside the shadow and take a picture of both together. Now compare the two colors in the picture and look for the cool edge around the leaf.'
const textos = [
  `At sunrise the baker found a tiny paper boat inside the empty flour bin. There was a map folded into its sail. She followed the blue line down to the river and saw her brother standing on the opposite bank with a basket of oranges. The bridge had washed away in spring. Every morning since then he had tried to send a message across the water. This time he had asked the miller for help. By noon the whole village was carrying planks to the river. By supper the first loaf of orange bread was already cooling on the other side before sunset.`,
  `Nobody on our street knew who was painting the benches. Each morning another seat appeared in a different color, always dry by the time the first bus arrived. On Monday the bench outside the library turned yellow. On Tuesday the one beside the pharmacy went green. By Friday a red stripe ran along the seats in the market square. My sister suggested we stay awake and watch. We packed sandwiches and sat behind the curtains until a small bicycle stopped under the lamp. An old woman climbed down and took two brushes from her basket. We recognized our former music teacher. She had spent years teaching children to read notes by color. Now her husband was losing his sight. He could still see bright colors from a distance. The benches marked his favorite walk from their apartment to the river and back again. At breakfast we knocked on her door with a tin of blue paint. She gave us the address of the last bench. It stood outside the little theater where they had met during a rehearsal for the school concert on a warm evening many long years ago.`,
  `For almost a century the clock above the station had been running seven minutes slow. People in town set their watches by the radio and ignored the hands above the entrance. Visitors sometimes missed a train. The station manager put a sign beside the ticket window explaining the difference, but nobody could tell him why the clock refused to keep time. When I started working there as an apprentice, he handed me a brass key and told me to find out.

A narrow staircase led to the space behind the dial. There was dust on every surface except a small wooden table by the window. On the table stood a kettle, two chipped cups and a notebook bound in faded green cloth. Someone had recorded the arrival of every morning train for the last forty years. Each entry ended with a single word written in pencil.

I took the notebook downstairs and showed it to the woman who sold newspapers. She turned to the first page and smiled. Her father had worked in the signal box before the railway replaced it with electric switches. His closest friend drove the early train from the coast. Every morning the two men shared a cup of tea while the crew unloaded baskets of fish and crates of vegetables. The train was allowed seven minutes at the platform.

When the new timetable reduced the stop to one minute, the friends had to invent another way to meet. One man moved into the room behind the dial. The other began catching the earlier train as a passenger on his days off. The notebook recorded the weather at the coast. The clock had already been slow when they first climbed those stairs.

We went back up together and opened the metal case around the gears. A little brass plate had come loose and was resting against the minute hand. Underneath it we found the original instructions for setting the clock. The last line explained that the town had once kept its own local time. The railway used the time in the capital. The difference between the two was exactly seven minutes.

That evening the station manager asked whether I could finally put the clock right. I told him it would take less than a minute. He looked at the queue of people waiting for the last train and then at the old sign beside the window. We agreed to wait until morning. Before leaving I washed both cups, filled the kettle and wrote the weather in the notebook for the first time as the last train rolled away into the hills.`,
  `Cuando terminó la lluvia, Clara salió al patio con una taza de café y encontró un camino de huellas diminutas sobre las baldosas. Las marcas empezaban junto a la puerta de la cocina y terminaban debajo de una maceta de barro. Levantó la maceta con cuidado y descubrió una llave de hierro envuelta en un trozo de tela azul. La reconoció enseguida porque su abuelo llevaba otra igual colgada del cinturón cuando trabajaba en el mercado.

Durante años la familia había buscado la llave del pequeño armario que guardaban en el pasillo. Clara secó el metal con la manga y probó la cerradura. La puerta se abrió sin hacer ruido. Dentro encontró varias cajas de botones, un cuaderno de cuentas y una fotografía de la plaza tomada antes de que construyeran la fuente.

Al darle la vuelta vio un dibujo de la casa con una flecha que señalaba la pared del patio. Allí había una piedra suelta. Detrás de la piedra apareció una lata llena de semillas y una nota escrita por su abuela. Eran las últimas flores del jardín que habían cuidado juntos. Clara pasó toda la tarde preparando la tierra. Al caer la noche descubrió al autor de las huellas. Un ratón cruzó el patio arrastrando otro pedazo de tela azul hacia el hueco que quedaba debajo de la maceta y desapareció en silencio mientras las primeras estrellas se encendían sobre los tejados rojos del barrio antiguo.`,
  `The first snow arrived before the geese had left the lake. A girl in a red coat stood on the wooden pier counting their footprints. One trail went straight into the reeds and stopped. She parted the tall grass and found a silver bell tied to a ribbon. When she rang it, a sleepy dog came bounding out of the snow and sat beside her with one ear pointing up.`,
  '**' + titulo + '**\n🌤️ ' + legenda + ' 🍃\n#light #sky',
]

export const casos: Caso[] = [
  ...textos.map((texto, i): Caso => ({
    caso: String(i+1), texto, colado: true, ...(i === 5 && { fala: titulo + ' ' + legenda }), lingua: i === 3 ? 'es' : 'en',
    segundos: ([35, 60, 60, 60, 35, 35] as const)[i],
  })),
  ...STANDARD_DURATIONS.map((segundos): Caso => ({
    caso: '7-' + segundos, segundos, lingua: 'en', texto: 'A lighthouse keeper finds a garden growing inside a glass bottle.',
  })),
  { caso: '8', segundos: 30, lingua: 'de', texto: 'Wie ein kleiner Vogel im Winter seinen Weg nach Hause findet.' },
  { caso: '9', segundos: 15, lingua: 'en', personagens: 2, texto: 'A cat and a mouse argue about the rent' },
  { caso: '10', segundos: 15, lingua: 'en', personagens: 1, texto: 'A cartoon bear talks to the camera about his first day as a baker.' },
  { caso: '11', segundos: 35, lingua: 'en', texto: 'Create a video about how paper is made from old notebooks. Start with a torn page, follow the pulp through the press and end with a child drawing on the new sheet.' },
  { caso: '12', segundos: 15, lingua: 'en', gratis: true, texto: 'A tiny snail wins a race across a wet window.' },
  { caso: '13', segundos: 60, lingua: 'en', colado: true,
    texto: 'Every evening the lighthouse keeper climbed the narrow wooden stairs and lit the lamp before the sun touched the sea. One winter night he noticed a second light blinking far beyond the rocks. He flashed his lantern twice. The distant light answered twice. For weeks they traded signals across the water. Then a storm shattered the lamp and the tower went dark. By morning a little fishing boat was waiting at the foot of the stairs. A girl stepped ashore carrying a box of matches and a note. It said that tonight it was her turn to keep the light burning.' },
  { caso: '14', segundos: 35, lingua: 'en', colado: true, texto: [
    'Step 1: Fold a sheet of paper in half and place the folded edge at the top.',
    'Step 2: Bring both top corners together in the middle to make a small triangle with two flaps.',
    'Step 3: Fold the loose edges up against the triangle and tuck the corners behind the paper.',
    'Step 4: Open the bottom and press the two sides together until the paper forms a square.',
    'Step 5: Pull the corners apart and set your little paper boat on the surface of the water.',
  ].join('\n') },
]
