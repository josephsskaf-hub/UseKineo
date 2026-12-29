'use client'

import { useState } from 'react'
import { trackEvent } from '@/lib/analytics'
import {
  CHATGPT_PLUGIN_DEMO_ID,
  CHATGPT_SCRIPTS_LISTING_URL,
  CHATGPT_PLUGIN_PROMPTS,
} from '@/lib/mcp/chatgptInstallGuide0612'

const css = `
  .kcg{color:var(--kpl-text);display:grid;gap:28px;margin:0 0 50px}
  .kcg h1,.kcg h2{margin:0;line-height:1.08;letter-spacing:-.035em}
  .kcg h1{font-size:clamp(2rem,6.2vw,4.3rem);font-weight:650}
  .kcg h2{font-size:clamp(1.25rem,3vw,1.75rem);font-weight:650}
  .kcg p{margin:0;color:var(--kpl-body);line-height:1.55}
  .kcg-intro{display:grid;gap:12px;max-width:600px}
  .kcg-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:4px}
  .kcg-paste{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:9px 17px;border-radius:10px;background:var(--kpl-card);border:1px solid var(--kpl-line2,#a8a9ab);color:var(--kpl-text)!important;font-weight:750;text-decoration:none}
  .kcg-actions a:focus-visible{outline:3px solid currentColor;outline-offset:3px}
  @media(max-width:440px){.kcg .kcg-actions a{justify-content:center;flex:1 0 100%}}
  .kcg-install{justify-self:start;display:inline-flex;align-items:center;min-height:46px;padding:9px 18px;border-radius:10px;background:var(--kpl-accent);color:var(--kpl-on-accent)!important;text-decoration:none;font-weight:750}
  .kcg-guides{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px}
  .kcg-prompts,.kcg-how{display:grid;gap:10px;align-content:start}
  .kcg-prompts ul,.kcg-how ol{margin:0;padding:0}
  .kcg-prompts li{list-style:none;margin:0 0 7px;padding:12px;border:1px solid var(--kpl-line);border-radius:10px;background:var(--kpl-card)}
  .kcg-copy{display:block;margin-top:7px;padding:8px 12px;min-height:36px;font:inherit;font-weight:650;color:var(--kpl-accent);background:transparent;border:1px solid var(--kpl-line);border-radius:8px;cursor:pointer}
  .kcg-how ol{padding-left:1.35rem;display:grid;gap:7px;color:var(--kpl-body)}
  .kcg-video{border:0;display:block;width:100%;aspect-ratio:16/9;border-radius:12px;background:var(--kpl-card)}
  .kcg-demo-link{justify-self:start;color:var(--kpl-accent);font-weight:650}
  @media(max-width:640px){.kcg{gap:22px}.kcg-guides{grid-template-columns:1fr}.kcg h1{max-width:16ch}}
`

export default function ChatgptPluginGuide() {
  const [status, setStatus] = useState<{ index: number; copied: boolean } | null>(null)

  async function copyPrompt(index: number) {
    try {
      await navigator.clipboard.writeText(CHATGPT_PLUGIN_PROMPTS[index].prompt)
      setStatus({ index, copied: true })
      void trackEvent('chatgpt_prompt_copied', { method: 'clipboard', source: 'chatgpt_plugin_guide' })
    } catch {
      setStatus({ index, copied: false })
    }
  }

  return (
    <section className="kcg" aria-labelledby="chatgpt-plugin-title">
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="kcg-intro">
        <h1 id="chatgpt-plugin-title">Kineo AI in ChatGPT</h1>
        <p><a className="kn-context-link" href="/free-script-generator">Draft a video narration</a>, check its length, and save the script you approve. Open the link in Kineo Studio when you’re ready to make the film.</p>
        <div className="kcg-actions">
          <a className="kcg-paste" href="#chatgpt-paste-script"
            onClick={() => void trackEvent('organic_cta_clicked', { source: 'chatgpt_plugin_guide', placement: 'paste_script', destination: '/chatgpt#chatgpt-paste-script' })}>
            Paste my script ↓
          </a>
          <a className="kcg-install" href={CHATGPT_SCRIPTS_LISTING_URL}
            onClick={() => void trackEvent('organic_cta_clicked', { source: 'chatgpt_plugin_guide', placement: 'install', destination: CHATGPT_SCRIPTS_LISTING_URL })}>
            Install Kineo AI
          </a>
        </div>
      </div>

      <div className="kcg-guides">
        <div className="kcg-prompts">
          <h2>Try a prompt</h2>
          <ul>
            {CHATGPT_PLUGIN_PROMPTS.map(({ label, prompt }, index) => (
              <li key={label}>
                <p>{prompt}</p>
                <button className="kcg-copy" type="button" aria-label={`Copy prompt: ${label}`} onClick={() => void copyPrompt(index)}>
                  {status?.index === index && status.copied ? 'Copied' : 'Copy prompt'}
                </button>
                {status?.index === index && <p role="status">{status.copied ? 'Prompt copied.' : 'Select the prompt text to copy it.'}</p>}
              </li>
            ))}
          </ul>
        </div>

        <div className="kcg-how">
          <h2>How it works</h2>
          <ol>
            <li>Open the official listing and choose Install plugin.</li>
            <li>Select Kineo AI in a chat and paste a prompt. <a className="kn-context-link" href="/ai-video-generator/chatgpt-script-to-finished-short">Review the narration and its word count</a>.</li>
            <li>Approve the script before saving it. Use the returned link to open it in Kineo Studio.</li>
          </ol>
          <iframe className="kcg-video" title="Kineo AI narration and saving demonstration" loading="lazy"
            src={`https://www.youtube-nocookie.com/embed/${CHATGPT_PLUGIN_DEMO_ID}`} allowFullScreen />
          <a className="kcg-demo-link" href={`https://youtu.be/${CHATGPT_PLUGIN_DEMO_ID}`}>Watch the demo on YouTube</a>
        </div>
      </div>
    </section>
  )
}
