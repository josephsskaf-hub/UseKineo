import { HANDOFF_TTL_DAYS } from '@/lib/gptHandoff'
import { CHATGPT_LISTING_PAUSED_ENGINES, chatgptTools } from '@/lib/mcp/chatgptContract'
import { buildTools } from '@/lib/mcp/kineoMcp'
import { buildStudioTools, TOOL_ACCOUNT, TOOL_CREATE, TOOL_LIST, TOOL_STATUS } from '@/lib/mcp/studioMcp'
import { inPluginReview } from '@/lib/mcp/pluginFilma'
import { PLUGIN_SCOPE } from '@/lib/mcp/pluginOauth'
import { PLUGIN_CONFIRM_TOOL_META, PLUGIN_PLAYER_TOOL_META } from '@/lib/mcp/pluginPlayer'

export const PLUGIN_VERSION = '1.3.0'
export const PLUGIN_INSTRUCTIONS =
  'Use public tools for script capabilities and saving an approved script. Anyone with its link can read the script. ' +
  'Film creation is separate. First call kineo_create_video without confirmation. Show the duration, engine and credit cost. ' +
  'Let the person approve using the card or the authenticated review link. Never invent an approval or open the link for them. ' +
  'After web approval, repeat the identical request with confirmed true and the returned quote as confirmation. ' +
  'If a job_id is returned, check kineo_video_status about once a minute when requested. A new episode needs a new review. Never publish.'

const descriptions: Record<string, string> = {
  kineo_facts: 'Use this when the user asks about Kineo script lengths, engines or frame shapes. For their own balance use kineo_account.',
  create_video_handoff: `Use this when the user approves saving an exact narration to review later. Anyone with the link can read it for ${HANDOFF_TTL_DAYS} days. Do not use it to start a film or save a draft without approval.`,
  [TOOL_ACCOUNT]: 'Use this when the user asks for their own Kineo credit balance and available video settings. For public script capabilities use kineo_facts.',
  [TOOL_CREATE]: 'Use this when the user wants a narrated short film from an idea or exact script. First request a review without confirmation. Show duration and credits. Start only after the person approves in the card or on Kineo. Repeating the same request returns the same job. Never use for publishing or script-only requests.',
  [TOOL_STATUS]: 'Use this when the user wants the status or finished film for their Kineo job_id. Use kineo_list_videos for library browsing.',
  [TOOL_LIST]: 'Use this when the user asks to browse their recent Kineo films. Do not use to search other accounts or the web.',
}

export const FILM_ENGINES = ['seedance', 'hollywood'] as const
export const FILM_FIELDS = ['idea', 'script', 'engine', 'duration', 'language', 'aspect', 'title', 'retry_of'] as const

/** Keep discovery stable across account balances, flags and transient engine pauses.
 * Runtime validation still uses the live engine list and cost rule. */
export function pluginTools() {
  const publicTools = chatgptTools(buildTools({ pausedEngines: CHATGPT_LISTING_PAUSED_ENGINES }))
  const privateTools = buildStudioTools({ pausedEngines: ['kling'] })
  return [...publicTools, ...privateTools].map(tool => {
    const { name } = tool
    const secured = inPluginReview() || privateTools.some(t => t.name === name)
    const securitySchemes = secured ? [{ type: 'oauth2', scopes: [PLUGIN_SCOPE] }] : [{ type: 'noauth' }]
    const title = name === TOOL_ACCOUNT ? 'Check my Kineo credits' : name === TOOL_CREATE ? 'Review and create my film' : tool.title
    const ui = name === TOOL_CREATE ? PLUGIN_CONFIRM_TOOL_META : name === TOOL_STATUS ? PLUGIN_PLAYER_TOOL_META : { ui: { visibility: ['model'] } }
    let inputSchema = tool.inputSchema
    if (name === TOOL_CREATE) {
      const properties = inputSchema.properties as Record<string, unknown>
      inputSchema = {
        type: 'object', additionalProperties: false,
        properties: {
          idea: properties.idea, script: properties.script,
          title: { type: 'string', maxLength: 120, description: 'Optional short label for this film request.' },
          retry_of: { type: 'string', minLength: 8, maxLength: 100, description: 'Only when the person explicitly requests a new review after a failed or refunded film. Supply that job_id. A new approval is required.' },
          language: properties.language, aspect: properties.aspect,
          engine: { type: 'string', enum: [...FILM_ENGINES], default: 'seedance', description: 'Use seedance for Standard. Check kineo_account for available engines.' },
          duration: { type: 'integer', enum: [15, 30, 35, 60], default: 15, description: 'Length in seconds. Standard at 15 seconds is vertical.' },
          confirmed: { type: 'boolean', description: 'Set true only after the person approves this exact review.' },
          confirmation: { type: 'string', maxLength: 256, description: 'Approved card receipt or the unchanged quote after the person approves on Kineo. Omit for review.' },
        },
      }
    } else if (name === 'create_video_handoff') {
      const properties = inputSchema.properties as Record<string, Record<string, unknown>>
      inputSchema = { ...inputSchema, properties: { ...properties, engineHint: { ...properties.engineHint, description: 'Preferred engine for this saved script. Use seedance unless the person specifies another.' } } }
    }
    return {
      ...tool, title, description: descriptions[name], inputSchema, securitySchemes,
      annotations: { ...tool.annotations, title },
      _meta: { securitySchemes, ...ui },
    }
  })
}
