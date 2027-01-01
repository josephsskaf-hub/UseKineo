export const CHATGPT_INSTALL_GUIDE_ENABLED = process.env.NEXT_PUBLIC_KINEO_CHATGPT_INSTALL_GUIDE_0612 !== 'false'

export const CHATGPT_PLUGINS_URL = 'https://chatgpt.com/plugins'
export const CHATGPT_SCRIPTS_LISTING_URL = 'https://chatgpt.com/plugins/plugin_asdk_app_6aecf36fb8148191a9588909d082662b'
export const CHATGPT_CUSTOM_MCP_HELP_URL = 'https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt'

export const CHATGPT_PLUGIN_NAME = 'AI Video Generator by Kineo'
export const CHATGPT_FILM_SECONDS: readonly number[] = [15, 30, 35, 60]
export const CHATGPT_FILM_LENGTHS = new Intl.ListFormat('en-GB', { type: 'disjunction' }).format(CHATGPT_FILM_SECONDS.map(String))
export const CHATGPT_PLUGIN_CTA = 'Get Kineo in ChatGPT'
export const CHATGPT_PLUGIN_REVIEW = `Use ${CHATGPT_PLUGIN_NAME} and show me the review before you start.`
export const CHATGPT_PLUGIN_HELP = `If ${CHATGPT_PLUGIN_NAME} is not on in this chat, first show me how to add it: ${CHATGPT_SCRIPTS_LISTING_URL}`
export const CHATGPT_PLUGIN_SUMMARY = 'Turn an idea or script into a narrated film in ChatGPT. Review the script, length and credits before you start. Follow progress and play the film in supported chats or open it in your Kineo Library.'
export const CHATGPT_STUDIO_ACCESS_EN = 'You need a Kineo account to make or browse films. You see the credit cost up front. No credits are spent until you confirm. Plugin availability depends on your ChatGPT plan and region.'
export const CHATGPT_SCRIPT_ACCESS = 'Without signing in, you can check script options and save an approved narration. Anyone with the link can read it for seven days.'

export const CHATGPT_STUDIO_STEPS_EN = [
  ['Add the plugin', `Open ${CHATGPT_PLUGIN_NAME} in ChatGPT and choose Install plugin.`],
  ['Ask for a film', `Describe your idea or paste a script. Choose ${CHATGPT_FILM_LENGTHS} seconds. Review the script, length and credits. Sign in to Kineo when prompted.`],
  ['Confirm and watch', 'Choose “Create film” with the credit cost shown. Follow progress and play the film in supported chats. It also stays in your Kineo Library.'],
] as const

export const CHATGPT_PLUGIN_PROMPTS = [
  { label: 'Make a film', prompt: 'Make a 15-second vertical film about a paper boat in a rainstorm. Show me the review first.' },
  { label: 'Check formats', prompt: 'What lengths and frame shapes can I use for a narration?' },
  { label: 'Browse films', prompt: 'Show my three most recent Kineo films.' },
] as const

export const CHATGPT_STUDIO_ACCESS_PT = 'Entre na sua conta Kineo para criar ou consultar filmes. Você vê o custo antes e só gasta créditos após confirmar. A disponibilidade dos plugins depende do plano e da região do ChatGPT.'
export const CHATGPT_STUDIO_STEPS_PT = [
  ['Adicione o plugin', `Abra ${CHATGPT_PLUGIN_NAME} no ChatGPT e escolha Install plugin.`],
  ['Peça um filme', 'Descreva a ideia ou cole o roteiro. Escolha 15, 30, 35 ou 60 segundos. Confira roteiro, duração e créditos. Entre na Kineo quando solicitado.'],
  ['Confirme e assista', 'Confira o custo e escolha “Create film”. Acompanhe e assista nas conversas compatíveis. O filme também fica na sua biblioteca da Kineo.'],
] as const
