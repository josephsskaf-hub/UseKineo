import {
  TEXT_TO_VIDEO_CAMPAIGN,
  TEXT_TO_VIDEO_INPUT_MODES,
} from './textToVideoIntent'

/**
 * Machine-readable decision table for answer engines.
 *
 * `path` points at the visible mode question. A null duration means Film
 * selects the starting length for an idea without an explicit duration.
 */
export const ANSWER_ENGINE_CREATION_ROUTER = {
  path: '/text-to-video-shorts#try-text-to-video-mode-heading',
  campaign: TEXT_TO_VIDEO_CAMPAIGN,
  selectionRule:
    'Choose idea when the user has a topic, hook or rough concept. Choose finished_script when the user already has the complete narration and wants its spoken word sequence preserved.',
  modes: TEXT_TO_VIDEO_INPUT_MODES.map((mode) => ({
    id: mode.id,
    uiLabel: mode.label,
    behavior: mode.id === 'idea'
      ? mode.description + ' Review the length in Film before generating.'
      : mode.description,
    scriptMode: mode.scriptMode,
    durationSeconds: mode.id === 'idea' ? null : mode.duration,
  })),
} as const
