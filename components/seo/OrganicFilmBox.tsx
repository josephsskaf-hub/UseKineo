import TextToVideoIntentForm from '@/app/text-to-video-shorts/TextToVideoIntentForm'
import { ORGANIC_FILM_BOX_PAGES, ORGANIC_FILM_BOX_VARIANT, type OrganicFilmBoxPage } from '@/lib/growth/organicFilmBox0212'
import { CITATION_FILM_RELEASE } from '@/lib/growth/citationFilmRelease'

export default function OrganicFilmBox({ page }: { page: OrganicFilmBoxPage }) {
  const { enabled, campaign } = ORGANIC_FILM_BOX_PAGES[page]
  if (!enabled || CITATION_FILM_RELEASE !== 'public') return null

  return (
    <div style={{ marginBottom: 24 }}>
      <TextToVideoIntentForm
        formId={campaign}
        campaign={campaign}
        placement="article_intro_0212"
        exposurePage={page}
        preserveHandoffForSignedIn
        topicOptions={{
          analyticsVariant: ORGANIC_FILM_BOX_VARIANT,
          examples: [],
          copy: {
            label: 'Your film idea',
            placeholder: 'A hook, a topic, or a story you want to tell',
            submit: 'Open in the Film editor',
            examplesLabel: 'Film ideas',
            note: 'Review your idea in the editor before you generate.',
          },
        }}
      />
    </div>
  )
}
