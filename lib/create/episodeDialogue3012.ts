import { episodeStory } from '@/lib/growth/episodeInstructions'

// Used on every edit in Studio as well as before writing. Keep this independent of the server cast reader.
export function crowdedDialogue(text: string) {
  const idea = episodeStory(text)
  const named = idea.match(/\b(?:named|called)\s+[\p{L}'’-]+/giu)
  if (named && named.length > 2 && /\b(?:talk|speak|argue|discuss|chat|debate)\w*\b/i.test(idea)) return true
  return /\b(?:three|four|five|[3-9])\s+(?:(?:\w+\s+)?(?:characters?|speakers?|voices?|friends?)|(?:\w+\s+)?(?:argue|talk|speak|chat|debate|discuss)\w*)\b/i.test(idea)
}
