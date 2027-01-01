import OrganicCtaLink from '@/components/OrganicCtaLink'
import CopyButton from '@/components/CopyButton'
import { creditCostForDuration, TRIAL_FREE_FILM_CREDITS } from '@/lib/credits/vitrine2701'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { buildPromptedSignupHref } from '@/lib/growth/publicCreationIntent'
import { STANDARD_DURATIONS, type StandardDuration } from '@/lib/standardDurations'

const pacing: Record<StandardDuration, string> = {
  15: 'A single action and a reveal',
  30: 'A trailer that sets up a threat and cuts to a question',
  35: 'A character, a choice and an immediate consequence',
  45: 'A mystery with a clue, a false lead and a discovery',
  60: 'A complete story with room for a quiet ending',
}

const ideas = [
  {
    title: 'Short story',
    action: 'Open story in Film',
    tip: 'Give the character a decision. Show us what changes after they make it.',
    prompt: 'Tell a story about a baker who finds a tiny dragon asleep in her cold oven. She gives it her last loaf. At sunrise, the dragon lights every oven on the street.',
  },
  {
    title: 'Movie trailer',
    action: 'Open trailer in Film',
    tip: 'Give away the danger and keep the ending secret.',
    prompt: 'Make a suspense trailer. A radio operator on the last train hears a warning in her own voice. Cut from the flickering dial to an empty bridge ahead. End just as she reaches for the brake.',
  },
  {
    title: 'Cinematic scene',
    action: 'Open scene in Film',
    tip: 'Stay in one place. Let a change in light or movement tell the story.',
    prompt: 'Show a diver in a red suit kneeling on the seabed at dusk. A line of lights comes on beneath the sand. Pull back slowly to reveal the outline of a sunken city.',
  },
]

export default function ShortFilmGuide({ campaign }: { campaign: string }) {
  return (
    <div className="short-film-guide">
      <style>{`
        .short-film-guide { margin-top:40px; color:#d4d7df; font-size:1rem; line-height:1.6 }
        .short-film-guide h2 { font-size:clamp(1.35rem,3.5vw,1.7rem); line-height:1.25; margin:36px 0 12px; color:#fff; text-wrap:balance }
        .short-film-guide .ideas { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,225px),1fr)); gap:12px; margin-top:18px }
        .short-film-guide article { display:flex; flex-direction:column; padding:18px; border-radius:16px; background:#161618; border:1px solid #323235 }
        .short-film-guide article header { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:6px; margin-bottom:10px }
        .short-film-guide h3 { color:#f4b66b; font-size:1.15rem }
        .short-film-guide header button { display:flex; align-items:center; gap:4px; border-radius:10px; padding:7px 9px; font-size:.9rem; font-weight:650; cursor:pointer }
        .short-film-guide article p { color:#bdc0c9; font-size:.94rem }
        .short-film-guide blockquote { margin:14px 0 18px; color:#fff; user-select:all }
        .short-film-guide article a { margin-top:auto; border-radius:30px; padding:11px 8px; background:#fafafa; color:#101012; text-decoration:none; text-align:center; font-weight:800 }
        .short-film-guide :is(a,button):focus-visible { outline:3px solid #f4b66b; outline-offset:4px }
        .short-film-guide table { width:100%; margin:18px 0 10px; border-spacing:0; border-radius:14px; background:#141416; font-variant-numeric:tabular-nums }
        .short-film-guide :is(th,td) { text-align:left; padding:13px; border-bottom:1px solid #323235 }
        .short-film-guide thead th { color:#f4b66b }
        .short-film-guide tbody th { white-space:nowrap; color:white }
        .short-film-guide tr:last-child td,.short-film-guide tbody tr:last-child th { border-bottom:none }
        .short-film-guide tr > :nth-child(n+3) { text-align:center }
        @media(max-width:560px) {
          .short-film-guide table { font-size:.92rem; line-height:1.4 }
          .short-film-guide :is(th,td) { padding:11px 5px }
          .short-film-guide tr > :last-child { width:20% }
        }
      `}</style>
      <section aria-labelledby="film-ideas">
        <h2 id="film-ideas">AI Short Film Generator: One Paragraph In, a Narrated Film Out</h2>
        <p>Copy a prompt or open it in Film. Change the setting, the character or the final image before you generate. Each example is for a narrated, vertical 9:16 film.</p>
        <div className="ideas">
          {ideas.map(({ title, action, tip, prompt }) => (
            <article key={title}>
              <header><h3>{title}</h3><CopyButton text={prompt} variant="small" /></header>
              <p>{tip}</p>
              <blockquote>{prompt}</blockquote>
              <OrganicCtaLink source={campaign} placement="film_example"
                href={buildPromptedSignupHref({ prompt, campaign, creationIntent: 'trial_best' })}>
                {action} →
              </OrganicCtaLink>
            </article>
          ))}
        </div>
      </section>
      <section aria-labelledby="film-lengths">
        <h2 id="film-lengths">How much story fits in a short film?</h2>
        <p>Read the narration aloud at a natural pace. Leave a pause for the moment the audience needs to see, such as the first light coming on under the sand.</p>
        <table aria-labelledby="film-lengths" aria-describedby="film-trial">
          <thead><tr><th scope="col">Length</th><th scope="col">What fits</th><th scope="col">Standard credits</th><th scope="col">Free first film</th></tr></thead>
          <tbody>
            {STANDARD_DURATIONS.map(seconds => {
              const credits = creditCostForDuration('cinematic_ai', true, seconds)
              const covered = seconds === TRIAL_FREE_FILM_SECONDS && credits <= TRIAL_FREE_FILM_CREDITS
              return <tr key={seconds}><th scope="row">{seconds} s</th><td>{pacing[seconds]}</td><td>{credits}</td><td>{covered ? 'Yes' : 'No'}</td></tr>
            })}
          </tbody>
        </table>
        <p id="film-trial">The free first film is watermarked and available to eligible new accounts in supported countries. Costs shown are for one Standard film. Check the selected engine and total in Film before generating.</p>
      </section>
    </div>
  )
}
