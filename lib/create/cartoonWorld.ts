// These are editable story seeds for the public editor. The writer prefixes each
// idea with the selected character's name. Only the protagonist has a visual sheet.
import type { KidsCharacterId } from '@/lib/kidsCartoon/kidsCartoon'
import { WATCH_PUBLIC_STARTERS } from '@/lib/home/watchStarters'

type FeaturedId = Extract<KidsCharacterId, 'lumi' | 'fynn' | 'nori' | 'tico' | 'pipa'>
type PortraitId = Extract<KidsCharacterId, 'zuri' | 'kiko' | 'nina' | 'orbit' | 'yara' | 'miso' | 'bento' | 'lila' | 'theo' | 'nimbo' | 'otto' | 'tilly'>
type StoryPath = { label: string; idea: string; friend?: FeaturedId; teaser?: string }
export type CartoonWorld = {
  id: FeaturedId
  example: string
  title: string
  paths: readonly [StoryPath, StoryPath, StoryPath]
}

export const CARTOON_WORLDS: readonly CartoonWorld[] = [
  { id: 'lumi', example: 'raposa-lanterna', title: 'Fox and the lantern', paths: [
    { label: 'Fireflies', idea: 'follows fireflies through a misty forest. When the last one loses its glow, Lumi lifts the lantern and lights its way home.' },
    { label: 'Secret door', idea: 'shines the lantern on a tiny door in an oak tree. Behind it, Lumi finds a library where the books whisper bedtime stories.' },
    { label: 'With Fynn', friend: 'fynn', idea: 'meets Fynn, a tiny green dragon, on a dark path. Fynn puffs a smoke ring and Lumi shines the lantern through it to make a moon.' },
  ] },
  { id: 'fynn', example: 'dragaozinho', title: 'The little dragon', paths: [
    { label: 'First spark', idea: 'is afraid of his own fire. Fynn starts with a puff of smoke, then lights a birthday candle and grins.' },
    { label: 'Cloud race', idea: 'puffs a cloud shaped like a bunny. Fynn races the breeze to give it two long ears before it floats away.' },
    { label: 'With Nori', friend: 'nori', idea: 'hears Nori, a little wolf pup, singing to the moon. Fynn puffs a tiny smoke ring for each note until the sky is full of music.' },
  ] },
  { id: 'nori', example: 'wolf', title: 'The little wolf pup', paths: [
    { label: 'First howl', idea: 'tries to howl at the moon but lets out a squeak. Nori listens to the echo and turns it into a song.' },
    { label: 'Paw prints', idea: 'follows tiny tracks around a snowy pine tree. When a snowflake lands on one paw, Nori realizes the tracks are a perfect match.' },
    { label: 'With Tico', friend: 'tico', idea: 'finds Tico, a snowman in a red scarf, holding a blue umbrella. Nori shakes snow off a branch and they share a tiny snowstorm.' },
  ] },
  { id: 'tico', example: 'boneco-de-neve', title: 'The shy snowman', paths: [
    { label: 'Sunny day', idea: 'hides from the sun under a blue umbrella. Tico notices the shade makes a perfect stage for a shadow show.' },
    { label: 'Snow boat', idea: 'turns the blue umbrella upside down. Tico sails it down a snowdrift and lands in a soft pile of snow.' },
    { label: 'With Pipa', friend: 'pipa', idea: 'finds Pipa, a tiny pumpkin in a pointed hat, shivering in the snow. Tico shares a red scarf and they leave matching tracks.' },
  ] },
  { id: 'pipa', example: 'pumpkin', title: 'The pointed hat', paths: [
    { label: 'Lost hat', idea: 'chases a pointed hat through a pumpkin patch. Pipa finally catches it and finds a sleepy ladybug inside.' },
    { label: 'Tiny garden', idea: 'finds a seed in the tip of a pointed hat. Pipa plants it and wakes up to a flower wearing a tiny hat of its own.' },
    { label: 'With Lumi', friend: 'lumi', idea: 'invites Lumi, a little fox with a lantern, to a moonlit party. Pipa tilts a pointed hat over the light to project stars on the trees.' },
  ] },
]

// These stories have original portrait art, not a recorded video. Keep them
// out of WATCH_PUBLIC_STARTERS so they can never yield an invented movie URL.
export type PortraitStory = {
  id: PortraitId
  title: string
  paths: readonly [StoryPath, StoryPath, StoryPath]
}
export const PORTRAIT_STORIES: readonly PortraitStory[] = [
  { id: 'zuri', title: 'The golden pawprint', paths: [
    { label: 'Glow trail', teaser: 'One extra pawprint', idea: 'finds a glowing pawprint on a leaf. Zuri puts a paw beside it and the two prints light a path to a sleeping firefly.' },
    { label: 'Night drum', teaser: 'A rhythm in the rain', idea: 'taps a wet leaf in the jungle. A raindrop taps back, and Zuri plays a duet with the rain.' },
    { label: 'Red sail', teaser: 'A rescue on a leaf', idea: 'spots a beetle stranded on a leaf. Zuri blows into the curled edge and sails the little leaf safely to shore.' },
  ] },
  { id: 'kiko', title: 'Beyond the clouds', paths: [
    { label: 'First flight', teaser: 'A plane for a seed', idea: 'sets a tiny seed in a wooden glider. Kiko chases it through the clouds until the seed lands in an empty flowerpot.' },
    { label: 'Cloud port', teaser: 'An invisible runway', idea: 'follows a line of golden feathers above the clouds. Kiko touches down on a rainbow just as the sun comes up.' },
    { label: 'Wind song', teaser: 'A whistle in the wing', idea: 'hears a whistle from a wooden glider. Kiko shifts one feather and plays a melody on the wind.' },
  ] },
  { id: 'nina', title: 'A whisper in the shell', paths: [
    { label: 'Echo', teaser: 'A reply from the river', idea: 'hears a squeak inside a shell. Nina squeaks back and a tiny crab peeks out to join the conversation.' },
    { label: 'Moon pool', teaser: 'Two moons at once', idea: 'cups a reflection of the moon in a shell. Nina pours it back into the river and watches two moons become one.' },
    { label: 'Drift race', teaser: 'A start at the finish', idea: 'launches a leaf and a shell down a stream. Nina finds the leaf has picked up the shell and they finish together.' },
  ] },
  { id: 'orbit', title: 'A letter for the moon', paths: [
    { label: 'Star mail', teaser: 'An impossible address', idea: 'unfolds a paper star addressed to the moon. Orbit refolds it into a tiny airplane and the wind lifts it into the sky.' },
    { label: 'Lost beep', teaser: 'A tiny rooftop voice', idea: 'hears a soft beep inside the mailbag. Orbit opens it and a windup bird springs out singing the same tune.' },
    { label: 'Night shift', teaser: 'A light for every door', idea: 'leaves a paper star at a dark window. Orbit smiles as a whole row of windows answers with little lights.' },
  ] },
  { id: 'yara', title: 'The pocket windmill', paths: [
    { label: 'Still air', teaser: 'One breath of wind', idea: 'builds a tiny windmill but the blades stay still. Yara blows on them and the workshop fills with spinning pinwheels.' },
    { label: 'Clockwork', teaser: 'A winding flower', idea: 'fits a spare brass gear into a metal flower. Yara turns it and the petals open to reveal a ticking heart.' },
    { label: 'Cloud jar', teaser: 'Rain for a seedling', idea: 'catches a tiny cloud in a jar. Yara opens it over a dry seedling and one drop wakes a new leaf.' },
  ] },
  { id: 'miso', title: 'The runaway roll', paths: [
    { label: 'Big heart', teaser: 'Dough with a pulse', idea: 'puts two small pieces of dough together. Miso watches them rise into one big heart and shares the warm bread.' },
    { label: 'Flour trail', teaser: 'A clue in the bakery', idea: 'follows little pawprints across the flour. They lead back to the mixing bowl, and Miso notices flour on both paws.' },
    { label: 'The escape', teaser: 'A roll on the run', idea: 'chases a bread roll down the counter. Miso catches it in a basket and bows as the kitchen timer rings.' },
  ] },
  { id: 'bento', title: 'The singing cave', paths: [
    { label: 'North', teaser: 'A compass points down', idea: 'sees a compass needle spin in a cave. Bento brushes away sand and uncovers a sparkling magnetic stone.' },
    { label: 'Cave song', teaser: 'A crystal sings back', idea: 'taps one blue crystal and hears a note. Bento taps a second and the whole cave answers in harmony.' },
    { label: 'Daybreak', teaser: 'A tunnel of light', idea: 'spots a ray of sun on the cave wall. Bento turns the shiny compass lid until a hidden way out lights up.' },
  ] },
  { id: 'lila', title: 'The last bubble', paths: [
    { label: 'Bubble wish', teaser: 'A star trapped in air', idea: 'finds a starfish curled inside a bubble. Lila nudges it to a soft coral bed and the starfish stretches out.' },
    { label: 'Sea bells', teaser: 'A concert in the reef', idea: 'sends three bubbles through a coral arch. Lila listens as each bubble rings a different note.' },
    { label: 'Garden', teaser: 'A pearl with roots', idea: 'catches a falling white bead. Lila tucks it into the sand and a tiny sea flower unfolds.' },
  ] },
  { id: 'theo', title: 'The missing star', paths: [
    { label: 'Star map', teaser: 'The dot that moves', idea: 'spots an extra star through a telescope. Theo pulls back and finds a firefly resting on the lens.' },
    { label: 'Snow sky', teaser: 'A constellation below', idea: 'uses a stick to join footprints in fresh snow. Theo looks up and sees the same shape in the stars.' },
    { label: 'Green light', teaser: 'A dance in the sky', idea: 'waves at a green aurora from a snowy hill. Theo twirls and the light curls into a matching spiral.' },
  ] },
  { id: 'nimbo', title: 'A puddle in the sky', paths: [
    { label: 'Upside down', teaser: 'Rain going up', idea: 'jumps into a puddle on a cloud. Nimbo watches the drops float up and gather into a tiny rainbow.' },
    { label: 'Boot prints', teaser: 'A path of flowers', idea: 'stomps through a dusty garden. Nimbo turns around and finds a yellow flower in every wet boot print.' },
    { label: 'Sundown', teaser: 'One more sunset', idea: 'catches the last sunbeam in a puddle. Nimbo taps it with one red boot and sends pink ripples across the sky.' },
  ] },
  { id: 'otto', title: 'The last green leaf', paths: [
    { label: 'One leaf', teaser: 'A garden in two hands', idea: 'finds the last green leaf in an old greenhouse. Otto carries it into the sun and a whole garden wakes up around it.' },
    { label: 'Rain dance', teaser: 'A leak in the roof', idea: 'hears a drip on a rusty shoulder. Otto moves a dry flowerpot under the leak and the first bud opens.' },
    { label: 'New friend', teaser: 'A nest in the wrong place', idea: 'wakes up with a bird nest on top of the head. Otto stands very still until the chicks learn to fly.' },
  ] },
  { id: 'tilly', title: 'The giant who slept', paths: [
    { label: 'Wake up', teaser: 'A hill that breathes', idea: 'holds a lantern up to a mossy hill in the forest. The hill opens two kind eyes, and Tilly shares the light with a sleepy giant.' },
    { label: 'Lost path', teaser: 'Lights in the rain', idea: 'loses the path home in the rain. Tilly lifts the lantern and the mushrooms glow one by one along the way.' },
    { label: 'Small hello', teaser: 'A shadow with a wave', idea: 'sees a huge shadow on the trees. Tilly turns the lantern and finds a tiny hedgehog waving back.' },
  ] },
]

export function worldFor(character?: string) {
  return CARTOON_WORLDS.find(world => world.id === character) ?? PORTRAIT_STORIES.find(world => world.id === character)
}

// The server only forwards the trusted Watch starter. It used to introduce
// the fox/dragon as a companion because they weren't selectable at the time.
// Never transform arbitrary text or a saved draft. An explicit cast choice wins.
export function cartoonArrival(personagemInicial?: string, ideiaInicial = '') {
  const source = ideiaInicial ? CARTOON_WORLDS.find(world => WATCH_PUBLIC_STARTERS[world.example] === ideiaInicial) : undefined
  const world = personagemInicial ? worldFor(personagemInicial) : source
  if (!world || (ideiaInicial && source !== world)) return { personagemInicial, ideiaInicial }
  return { personagemInicial: world.id, ideiaInicial: world.paths[0].idea }
}
