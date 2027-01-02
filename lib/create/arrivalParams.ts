export const CREATE_TRACKING_PARAM = /^(?:intent_campaign|utm_[a-z_]+|ref|gclid|msclkid|fbclid|ttclid|gad_[a-z_]+|gbraid|wbraid|dclid|srsltid|gclsrc|_gl|igshid|si|mc_[a-z]+)$/

// Known editor inputs and legacy handoffs. Unknown query keys travel with the
// original URL but cannot choose an editor or bypass a functional guard.
export const FILM_FUNCTIONAL_PARAMS = new Set([
  'ideia', 'prompt', 'draft', 'volta', 'engine', 'duration', 'aspect', 'look', 'look_changed', 'language',
  'script_mode', 'voice_mode', 'example', 'welcome', 'signup', 'avancado', 'topic',
  'resume', 'generationId', 'session_id', 'series', 'series_parent', 'studio_continuation',
  'continuation_source', 'mode', 'return', 'episode_return', 'wm_unlock', 'pack',
  'autoanalyze', 'autostart', 'studio', 'preview_style', 'look_source', 'chatgpt_quickstart',
  'create_intent', 'onboarding_goal', 'film60', 'focus', 'avatar', 'kids_cartoon', 'maint',
  'remix_mode', 'handoff_kind', 'clean_copy_video', 'viral_topic', 'free_film_from',
])

export const CARTOON_FUNCTIONAL_PARAMS = new Set(['draft', 'volta', 'resume', 'example', 'character', 'welcome', 'signup'])
export const CLIP_FUNCTIONAL_PARAMS = new Set([...FILM_FUNCTIONAL_PARAMS, 'effect', 'remix', 'image'])
