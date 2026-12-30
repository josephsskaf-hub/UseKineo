import { STARTER_MONTH } from '@/lib/marketingPrice'
import { STARTER_CREDITS, creditsPerReferenceVideo, creditCostForDuration } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612

export const STORY_VIDEO_UPDATED = '2026-12-30'
export const STORY_CONTINUITY = {
  q: 'How do I keep the same character across AI video scenes?',
  a: 'In Kineo, repeat the character’s name, appearance and distinctive outfit or prop in every scene prompt. Change the action and setting, and reuse the same reference image if your model supports it. Compare the finished shots side by side because faces and small details can still vary.',
}
const cost = creditsPerReferenceVideo('cinematic_ai')
const shortCost = creditCostForDuration('cinematic_ai', true, 15)

export const STORY_VIDEO_COPY = {
  description: 'Write a prompt or paste a script for a narrated story video. Edit the idea, choose a format and review your settings before generating.',
  intro: 'A short story works best with one clear turn. Name the character, show what changes and describe the final shot. Keep one distinctive detail in every scene.',
  costAnswer: `A 15-second Standard film uses ${shortCost} credits. The standard 60-second story uses ${cost} credits. Starter includes ${STARTER_CREDITS} credits for ${STARTER_MONTH}. Four 15-second episodes use ${4 * shortCost} credits, assuming one generation each. Other creations share that balance. Check trial eligibility and watermark terms in Studio or on the plans page.`,
  engineAnswer: 'Choose Standard for a narrated film with generated scenes. For directed scenes, check Kling 4.0 availability and the credit cost for your chosen length in Film.',
  faq: [
    { q: 'How do I give a short film a beginning, middle and end?', a: 'Give the character a goal, introduce a surprise and show the choice that resolves it. Lumi wants company, sees a firefly blink and answers with her lantern.' },
    { q: 'Can I start from my own story script?', a: 'Yes. Kineo accepts an idea or a finished narration script. Review the prepared script and settings in Studio before generating.' },
    { q: 'Will the same character look identical in every scene?', a: 'Character identity, faces, hands and small details can vary between generated scenes. For a series, carry the same description and prop into each episode. If Lumi ends one story with her lantern lit, open the next with the same orange fox in her green cape carrying the glowing lantern. Check the finished shots side by side. This workflow does not guarantee identical characters, exact product reproduction or lip-synced dialogue.' },
    { q: 'Do the example films prove the current model?', a: 'Existing example films retain their original engine labels. A historical Seedance film remains a Seedance example. Review the current engine description separately.' },
    { q: 'How long will my story take to generate?', a: 'The requested film length differs from generation time. Waiting time depends on the model, duration and retries. Review progress in Studio. A fixed completion time or audience result is not guaranteed.' },
  ],
}
