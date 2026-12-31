import { episodeStory } from '@/lib/growth/episodeInstructions'

// Used on every edit in Studio as well as before writing. Keep this independent of the server cast reader.
function verbs(base: string, irregular: string) {
  const forms = new Set(irregular.split(' '))
  for (const word of base.split(' ')) {
    const stem = word.replace(/e$/, '')
    forms.add(word)
    forms.add(word + (/(?:s|ch|sh)$/.test(word) ? 'es' : 's'))
    forms.add(stem + 'ed')
    forms.add(stem + 'ing')
  }
  return forms
}
const speech = verbs(
  'talk speak chat discuss say sing ask warn answer respond interrupt whisper shout yell tell explain bicker quarrel disagree complain ' +
  'insist protest exclaim mock call add demand joke tease reveal counter mutter advise suggest declare promise plead confess greet ' +
  'argue debate announce chime converse reply negotiate accuse scold reassure remind persuade beg echo apologize',
  'replies replied cries said told spoke sang chatted chatting admitted admitting begged begging')
const action = verbs(
  'meet find see visit encounter hear run walk arrive enter sit stand discover spot notice buy watch eat bring return open look wait ' +
  'stop share invite face search travel stumble approach listen play cross pick pass turn',
  'met saw heard found ran sat went bought')

// A compound subject can introduce the pair before anyone speaks. Keep its members
// across clauses, but never treat a list after the verb as a list of speakers.
function extraSpeaker(idea: string) {
  const participants = new Set<string>()
  let heardSpeech = false
  for (const clause of idea.toLowerCase().split(/[.!?;:\n]|\b(?:but|while|when|then|until|because|whereas)\b/)) {
    const words = clause.replace(/^\s*(?:after|before|at|in|on|during|later|meanwhile|finally|today)\b[^,]*,/, '')
      .match(/[\p{L}\p{M}'’-]+|,/gu) ?? []
    let start = 0
    for (const [i, word] of words.entries()) {
      const speaking = speech.has(word)
      if (!speaking && !action.has(word)) continue
      let subject = words.slice(start, i).join(' ')
      // After a predicate, skip its object up to the next clause boundary.
      if (start) subject = /\b(?:who|which)$/.test(subject)
        ? subject.replace(/\s*,?\s*\b(?:who|which)$/, '')
        : subject.replace(/^[^,]*?(?:,|\band\b|$)/, '')
      const members = subject.split(/,|\band\b/).map(s => s.trim()
        .replace(/^(?:an?|the|both|and|then)\s+/, '')
        .replace(/\s+(?:can|will|are|is|was|were|\w+ly)$/, ''))
        .filter(s => s && !/^(?:he|she|it|they|we|both|them|and|who)$/.test(s))
      if (speaking || members.length > 1) {
        heardSpeech ||= speaking
        for (const member of members) participants.add(member)
        if (heardSpeech && participants.size > 2) return true
      }
      start = i + 1
    }
  }
  return false
}

export function crowdedDialogue(text: string) {
  const idea = episodeStory(text)
  const named = idea.match(/\b(?:named|called)\s+[\p{L}'’-]+/giu)
  if (named && named.length > 2 && /\b(?:talk|speak|argue|discuss|chat|debate)\w*\b/i.test(idea)) return true
  return /\b(?:three|four|five|[3-9])\s+(?:(?:\w+\s+)?(?:characters?|speakers?|voices?|friends?)|(?:\w+\s+)?(?:argue|talk|speak|chat|debate|discuss)\w*)\b/i.test(idea) ||
    extraSpeaker(idea)
}
