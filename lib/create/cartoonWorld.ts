// These are editable story seeds for the public editor. The writer prefixes each
// idea with the selected character's name. Only the protagonist has a visual sheet.
import type { KidsCharacterId } from '@/lib/kidsCartoon/kidsCartoon'
import { WATCH_PUBLIC_STARTERS } from '@/lib/home/watchStarters'

type WorldId = Extract<KidsCharacterId, 'lumi' | 'fynn' | 'nori' | 'tico' | 'pipa'>
type StoryPath = { label: string; idea: string; friend?: WorldId }
export type CartoonWorld = {
  id: WorldId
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

export function worldFor(character?: string) {
  return CARTOON_WORLDS.find(world => world.id === character)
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
