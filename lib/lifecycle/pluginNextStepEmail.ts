import type { SupabaseClient } from '@supabase/supabase-js'
import { emailFooterHtml, emailFooterText } from '@/lib/emailSuppression'
import { CHATGPT_SCRIPTS_LISTING_URL } from '@/lib/mcp/chatgptInstallGuide0612'
import { PLUGIN_FIRST_PROMPT } from '@/lib/mcp/pluginNextStep'
import { matchesOauthClient } from '@/lib/mcp/studioOauth'

export const PLUGIN_NEXT_STEP_EMAIL: 'off' | 'live' = 'live'
const destination = '/api/mcp/chatgpt/film/oauth/authorize'

export async function needsPluginPrompt(db: SupabaseClient, userId: string): Promise<boolean> {
  if (PLUGIN_NEXT_STEP_EMAIL !== 'live') return false
  try {
    // Include rotated tokens. A new token alone does not establish first use.
    const tokens = await db.from('mcp_oauth_tokens')
      .select('client_id,last_used_at,revoked_at,access_expires_at,refresh_expires_at', { count: 'exact' })
      .eq('user_id', userId)
    if (tokens.error || !tokens.data || tokens.count !== tokens.data.length) return false
    const film = tokens.data.filter(row => matchesOauthClient(row.client_id, true, false, true))
    if (film.some(row => row.last_used_at)) return false
    const now = Date.now()
    if (!film.some(row => !row.revoked_at &&
      (Date.parse(row.access_expires_at) > now || Date.parse(row.refresh_expires_at) > now))) return false

    const signals = await db.from('events')
      .select('name,destination:metadata->>destination_path', { count: 'exact' })
      .eq('user_id', userId)
      .in('name', ['auth_callback_completed', 'chatgpt_plugin_logged_in', 'chatgpt_plugin_called',
        'chatgpt_plugin_confirmed', 'chatgpt_plugin_filmed', 'mcp_studio_tool_called'])
    if (signals.error || !signals.data || signals.count !== signals.data.length) return false
    const origin = signals.data.some(row => row.name === 'chatgpt_plugin_logged_in' ||
      (row.name === 'auth_callback_completed' && row.destination === destination))
    return origin && signals.data.every(row => row.name === 'auth_callback_completed' || row.name === 'chatgpt_plugin_logged_in')
  } catch {
    return false
  }
}

export function pluginNextStepEmail(userId: string, base: string) {
  const site = `${base}/generate?utm_source=lifecycle&utm_medium=email&utm_campaign=d0_activation`
  const subject = 'Your Kineo plugin is ready. Here is what to type'
  const intro = 'You connected Kineo to ChatGPT. Open a new chat, choose Kineo and paste this idea.'
  const review = 'You’ll see the length and credit cost before you decide to make the film.'
  const text = `Hey,

${intro}

${PLUGIN_FIRST_PROMPT}

${review}

Open the Kineo plugin in ChatGPT: ${CHATGPT_SCRIPTS_LISTING_URL}
Prefer the website? Make your film on Kineo: ${site}

Kineo Team
usekineo.com${emailFooterText(userId)}`
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#111;line-height:1.6;max-width:480px;">
  <p style="margin:0 0 14px;">Hey,</p>
  <p style="margin:0 0 14px;">${intro}</p>
  <p style="padding:16px;margin:0 0 14px;background:#eff6ff;border-left:3px solid #0a84ff;font-weight:bold;">${PLUGIN_FIRST_PROMPT}</p>
  <p style="margin:0 0 18px;">${review}</p>
  <p style="margin:0 0 14px;"><a href="${CHATGPT_SCRIPTS_LISTING_URL}" style="display:inline-block;background:#075fc4;color:#fff;font-weight:bold;text-decoration:none;padding:11px 20px;border-radius:10px;">Open the Kineo plugin in ChatGPT &rarr;</a></p>
  <p style="margin:0 0 22px;">Prefer the website? <a href="${site}" style="color:#075fc4;">Make your film on Kineo</a></p>
  <p style="margin:0 0 2px;">Kineo Team</p>
  <p style="margin:0;"><a href="https://www.usekineo.com" style="color:#2997ff;">usekineo.com</a></p>
</div>
${emailFooterHtml(userId)}`
  return { subject, text, html }
}
