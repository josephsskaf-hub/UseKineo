'use client'

import React from 'react'
import { UiLabel } from '@/components/InterfaceLanguage'
import { trackEvent } from '@/lib/analytics'
import { CHATGPT_SCRIPTS_LISTING_URL } from '@/lib/mcp/chatgptInstallGuide0612'

export function HomePluginOpening() {
  return <aside className="edition-plugin-card" aria-label="Kineo inside ChatGPT">
    <h2>
      {/* eslint-disable-next-line @next/next/no-img-element -- small, locally served OpenAI symbol */}
      <img src="/home-images/openai-blossom.svg" width={22} height={22} alt="" loading="lazy" decoding="async" />
      <a className="kn-context-link" href="/chatgpt"><UiLabel>Kineo inside ChatGPT</UiLabel></a>
    </h2>
    <div className="edition-plugin-scene">
      <p><UiLabel>Example in ChatGPT</UiLabel></p>
      <span>Make a 15-second film about a ship in a storm.</span>
      <span>Review the script and credits, then confirm and watch in ChatGPT.</span>
    </div>
    <a className="edition-plugin-link" href={CHATGPT_SCRIPTS_LISTING_URL}
      onClick={() => { void trackEvent('home_chatgpt_plugin_clicked', { surface: 'home', destination: 'plugin_listing', posicao: 'hero' }) }}>
      <UiLabel>Get Kineo in ChatGPT</UiLabel><span aria-hidden="true">↗</span>
    </a>
  </aside>
}
