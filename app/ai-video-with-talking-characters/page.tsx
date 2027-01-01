import { dataDoVideo } from '@/lib/seo/dataDoVideo3112'
import { Fragment } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import Footer from '@/components/Footer'
import ArrivalIdeaForm from '@/components/seo/ArrivalIdeaForm'
import { TRIAL_CREDITS_SHOWN, creditCostForDuration } from '@/lib/credits/vitrine2701'
import { FREE_FILM_POLICY, PAISES_FILME_GRATIS_CONTA_NOVA } from '@/lib/freeFilmPolicy'

const TITLE = 'Make two cartoon characters talk to each other'
const URL = 'https://www.usekineo.com/ai-video-with-talking-characters'
const DESCRIPTION = 'Write a scene for two cartoon animals or objects. Make a 15-second vertical video in English with a different voice for each character.'
const COST = creditCostForDuration('cinematic_ai', true, 15)
const EXAMPLE = 'A tired gray cat and a cheeky brown mouse argue about who pays the rent this month.'
const IDEAS = [
  'A fox and an owl argue about who gets the night shift.',
  'A toaster and a kettle argue about who woke everyone up.',
  'A penguin asks a fridge why it feels so warm inside.',
]

// Our own film, made in Kineo from the idea below and approved by the owner for this page.
const film = {
  src: '/previews/falam-3112/rent-talks.mp4', poster: '/previews/falam-3112/rent-talks.jpg', title: 'Rent Talks: Cat vs. Mouse',
  caption: 'Turn the sound on to hear both voices.',
  idea: 'A lazy orange cat and a nervous gray mouse share an apartment and argue about the rent.',
  lines: [
    ['Cat', 'We really need to discuss how we’re splitting the rent.'],
    ['Mouse', 'I pay more because you just sleep all day long.'],
    ['Cat', 'But I keep the place safe from any uninvited guests.'],
    ['Mouse', 'Right, like you’re so ferocious.'],
  ],
}
const VIDEO = {
  '@context': 'https://schema.org', '@type': 'VideoObject', name: film.title,
  description: 'A 15-second cartoon made in Kineo. The cat and the mouse each speak with their own voice.',
  thumbnailUrl: ['https://www.usekineo.com' + film.poster], contentUrl: 'https://www.usekineo.com' + film.src,
  uploadDate: dataDoVideo('2026-12-31T00:00:00-03:00'), duration: 'PT15S', inLanguage: 'en',
  transcript: film.lines.map(([who, says]) => who + ': ' + says).join(' '),
}

export const metadata: Metadata = {
  title: TITLE, description: DESCRIPTION, alternates: { canonical: URL },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL, type: 'website', images: [film.poster] },
  twitter: { card: 'summary', title: TITLE, description: DESCRIPTION, images: [film.poster] },
}

const regions = new Intl.DisplayNames(['en'], { type: 'region' })
const countries = PAISES_FILME_GRATIS_CONTA_NOVA.map(code => regions.of(code) ?? code).sort().join(', ')
const FAQ = [
  { q: 'How do I make two animals talk in an AI video?', a: 'Name both animals and give them one thing to disagree about. Edit the cat and mouse story above, then open the Film editor. Cartoon and Characters talk are already selected.' },
  { q: 'Can each character have a different voice?', a: 'Yes. With Characters talk, each speaker gets a different voice. Play the film back to check who says each line and how the mouths move.' },
  { q: 'How long is the video?', a: 'You get a 15-second vertical film. Longer films use a narrator.' },
  { q: 'Which languages can the characters speak?', a: 'English only. Write your idea in English. Other languages use a narrator.' },
  { q: 'Is the first one free?', a: TRIAL_CREDITS_SHOWN >= COST
    ? `Eligible new accounts${FREE_FILM_POLICY === 'pais_rico' ? ' in supported countries' : ''} get ${TRIAL_CREDITS_SHOWN} trial credits. That covers one 15-second Standard film with a watermark if you have at least ${COST} credits left.`
    : `A 15-second Standard film costs ${COST} credits. The ${TRIAL_CREDITS_SHOWN} trial credits do not cover it.` },
  { q: 'Can people talk too?', a: 'You can try cartoon adults or choose Realistic for up to two adults. Dialogue between people can fail, especially in family scenes. Animals and objects work more reliably.' },
]

const css = `
.talk-page{background:radial-gradient(ellipse 1100px 650px at 0 0,#12233b,transparent 72%),#090e16;color:#edf3fc;--kpl-text:#edf3fc;--kpl-bg:#090e16;--kpl-border:#3b4f6b;font:16px/1.55 var(--font-sans,Arial),sans-serif;color-scheme:dark}
.talk-page *{box-sizing:border-box}
.talk-wrap{max-width:1024px;margin:auto;padding:24px clamp(16px,4vw,40px) 64px}
.talk-wrap a{color:#91bcff;text-underline-offset:4px}
.talk-wrap nav{display:flex;gap:12px;align-items:center;justify-content:space-between;font-size:14px}
.talk-wrap nav a:first-child{font-size:23px;font-weight:800;letter-spacing:-.05em;color:inherit;text-decoration:none}
.talk-hero{display:grid;grid-template-columns:minmax(0,1fr) clamp(252px,30vw,310px);gap:clamp(24px,5vw,64px);align-items:center;margin:48px 0}
.talk-wrap h1,.talk-wrap h2,.talk-wrap h3,.talk-wrap p,.talk-wrap figure{margin:0}
.talk-wrap h1{font-size:clamp(32px,4.3vw,56px);letter-spacing:-.045em;line-height:1.04;text-wrap:balance}
.talk-wrap h2{font-size:26px;letter-spacing:-.03em;line-height:1.25;margin-bottom:16px}
.talk-wrap h3{font-size:17px;line-height:1.4;margin-bottom:6px}
.talk-wrap p,.talk-wrap li,.talk-wrap figcaption{color:#bccbe0}
.talk-hero p{margin:14px 0 22px}
.talk-hero form{border:1px solid #324966;border-radius:20px;background:#111b29;padding:clamp(12px,2vw,22px);box-shadow:0 12px 42px #0002}
.talk-hero textarea{resize:vertical;line-height:1.5!important}
.talk-settings,.talk-ideas{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:14px;align-items:center}
.talk-settings{padding:4px 0 10px;color:#d3deed}
.talk-settings strong{color:#92c1ff}
.talk-hero button[type=submit]{width:100%;min-height:48px!important;background:#8abaff!important;color:#071a34!important}
.talk-hero button:hover{filter:brightness(1.12)}
.talk-ideas{margin-top:10px;gap:0}
.talk-ideas>strong{color:#a8b8ce}
.talk-ideas button{background:none;color:#c9dbf5;text-align:left;border:none;border-bottom:1px solid #2a3b52;width:100%;font:inherit;line-height:1.4;cursor:pointer;min-height:44px;padding:10px 0;display:flex;gap:10px;align-items:center}
.talk-ideas button:last-child{border:0}
.talk-ideas button:before{content:'↖';font-size:18px;color:#91bcff}
.talk-ideas button[aria-pressed=true]{color:#91bcff}
.talk-wrap video{display:block;width:100%;height:auto;aspect-ratio:9/16;border:1px solid #324966;background:#080c12;border-radius:18px}
.talk-wrap figcaption{font-size:14px;margin-top:10px}
.talk-wrap figcaption strong{display:block;color:#edf3fc;font-size:16px}
.talk-info{border-top:1px solid #2a3b52;padding:32px 0;max-width:760px}
.talk-info ul{padding-left:20px;margin:0}
.talk-info li{margin-bottom:8px}
.talk-info li::marker,.talk-info summary{color:#91bcff}
.talk-info summary{cursor:pointer;padding:12px 0}
.talk-info article{margin-top:22px}
.talk-lines{display:grid;grid-template-columns:auto 1fr;gap:8px 16px;margin:16px 0 0}
.talk-lines dt{color:#91bcff;font-weight:600}
.talk-lines dd{margin:0;color:#edf3fc}
@media(max-width:720px){.talk-hero{grid-template-columns:minmax(0,1fr);margin:28px 0;gap:24px}.talk-hero figure{width:min(68vw,280px);margin:0 auto;text-align:center}.talk-hero p{margin:12px 0 16px}.talk-wrap{padding-top:16px}}
`

export default function TalkingCharactersPage() {
  const schema = {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: FAQ.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  }
  return (
    <main className="talk-page">
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="talk-wrap">
        <nav aria-label="Main"><Link href="/">Kineo</Link><Link href="/pricing">See plans</Link></nav>
        <section className="talk-hero">
          <div>
            <h1>{TITLE}</h1>
            <p>Give the cat and the mouse their own voices in a 15-second vertical film, in English. {TRIAL_CREDITS_SHOWN >= COST
              ? `The first one is free for new accounts${FREE_FILM_POLICY === 'pais_rico' ? ' in supported countries' : ''}. After that, it costs ${COST} credits on Standard.`
              : `It costs ${COST} credits on Standard.`}</p>
            <ArrivalIdeaForm campaign="seo_talking_characters" example={EXAMPLE} talkingCartoon={IDEAS} />
          </div>
          <figure>
            <video controls playsInline preload="none" src={film.src} poster={film.poster} aria-label={film.title} width={360} height={640} />
            <figcaption><strong>{film.title}</strong>{film.caption}</figcaption>
          </figure>
        </section>
        <section className="talk-info">
          <h2>What they say in this film</h2>
          <p>The idea was one sentence: “{film.idea}”</p>
          <dl className="talk-lines">{film.lines.map(([who, says]) => <Fragment key={says}><dt>{who}</dt><dd>{says}</dd></Fragment>)}</dl>
        </section>
        <section className="talk-info">
          <h2>What to expect</h2>
          <ul>
            <li>One or two grown-up cartoon characters can speak. Try animals, creatures, objects or adults.</li>
            <li>Keep it to one short exchange. Longer films and other languages use a narrator.</li>
            <li>Family conversations can fail. Check the voices and lip sync before sharing.</li>
          </ul>
        </section>
        <section className="talk-info">
          <h2>Questions</h2>
          {FAQ.map(({ q, a }) => <article key={q}>
            <h3>{q}</h3><p>{a}</p>
            {q === 'Is the first one free?' && FREE_FILM_POLICY === 'pais_rico' && <details><summary>Supported countries and regions</summary><p>{countries}</p></details>}
          </article>)}
        </section>
        <a href="#talking-cartoon-idea">Edit your story ↑</a>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(VIDEO).replace(/</g, '\\u003c') }} />
      <Footer />
    </main>
  )
}
