import { episodeStory } from '@/lib/growth/episodeInstructions'

// Only an explicit group of speakers. A list of objects or four lines is not a cast.
export function crowdedDialogue(text: string) {
  const idea = episodeStory(text)
  const named = idea.match(/\b(?:named|called)\s+[\p{L}'’-]+/giu)
  if (named && named.length > 2 && /\b(?:talk|speak|argue|discuss|chat|debate)\w*\b/i.test(idea)) return true
  return /\b(?:three|four|five|[3-9])\s+(?:(?:\w+\s+)?(?:characters?|speakers?|voices?|friends?)|(?:\w+\s+)?(?:argue|talk|speak|chat|debate|discuss)\w*)\b/i.test(idea) ||
    /\b(?:an? |the )?[\p{L}-]+,\s*(?:an? |the )?[\p{L}-]+,?\s+and\s+(?:an? |the )?[\p{L}-]+\s+(?:argue|talk|speak|chat|debate|discuss|say|sing|ask|reply)\w*\b/iu.test(idea)
}
