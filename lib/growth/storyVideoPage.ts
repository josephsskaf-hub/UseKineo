import { STARTER_MONTH, STARTER_CREDITS, creditsPerReferenceVideo } from '@/lib/marketingPrice'

export const STORY_VIDEO_UPDATED = '2026-12-14'
const cost = creditsPerReferenceVideo('cinematic_ai')

export const STORY_VIDEO_COPY = {
  description: 'Write a prompt or paste a script for a narrated story video. Edit the idea, choose a format and review your settings before generating.',
  intro: 'A short story works best with one clear turn. Name the character, show what changes and describe the final shot. Keep one distinctive detail in every scene.',
  costAnswer: `The standard 60-second story uses ${cost} credits. Plans start at ${STARTER_MONTH} for ${STARTER_CREDITS} monthly credits. Other creations share that balance. Trial eligibility and watermark terms are shown in Studio and on the plans page.`,
  engineAnswer: 'Choose Standard for a narrated film with generated scenes. For directed scenes, check Kling 4.0 availability and the credit cost for your chosen length in Film.',
  faq: [
    { q: 'Can I start from my own story script?', a: 'Yes. Kineo accepts an idea or a finished narration script. Review the prepared script and settings in Studio before generating.' },
    { q: 'Will the same character look identical in every scene?', a: 'Character identity, faces, hands and small details can vary between generated scenes. Review continuity in the finished film. This workflow does not guarantee identical characters, exact product reproduction or lip-synced dialogue.' },
    { q: 'Do the example films prove the current model?', a: 'Existing example films retain their original engine labels. A historical Seedance film remains a Seedance example. Review the current engine description separately.' },
    { q: 'How long will my story take to generate?', a: 'The requested film length differs from generation time. Waiting time depends on the model, duration and retries. Review progress in Studio. A fixed completion time or audience result is not guaranteed.' },
  ],
}
