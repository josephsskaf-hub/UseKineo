export const CHATGPT_INSTALL_GUIDE_ENABLED = process.env.NEXT_PUBLIC_KINEO_CHATGPT_INSTALL_GUIDE_0612 !== 'false'

export const CHATGPT_PLUGINS_URL = 'https://chatgpt.com/plugins'
export const CHATGPT_SCRIPTS_LISTING_URL = 'https://chatgpt.com/plugins/plugin_asdk_app_6aecf36fb8148191a9588909d082662b'
export const CHATGPT_PLUGIN_DEMO_ID = 'sgI8QS0Oiec'
export const CHATGPT_PLUGIN_PROMPTS = [
  { label: 'Draft a narration', prompt: 'Help me prepare a short video narration about urban gardens.' },
  { label: 'Check formats', prompt: 'What durations and frame shapes can I use for my video script?' },
  { label: 'Review before saving', prompt: 'Review my narration, then ask before saving it to Kineo.' },
] as const
export const CHATGPT_CUSTOM_MCP_HELP_URL = 'https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt'

export const CHATGPT_STUDIO_ACCESS_EN = 'Creating a film from ChatGPT requires a Kineo account and permission to use write actions in a Business, Enterprise or Edu workspace. An administrator or owner can manage access in workspace settings.'
export const CHATGPT_STUDIO_ACCESS_PT = 'Criar um filme pelo ChatGPT exige uma conta Kineo e permissão para usar ações de escrita em um workspace Business, Enterprise ou Edu. Um administrador ou proprietário pode gerenciar o acesso nas configurações do workspace.'

export const CHATGPT_STUDIO_STEPS_EN = [
  ['Add Kineo Studio', 'On ChatGPT web, open Plugins. Choose + and Add custom MCP server, name it Kineo Studio, paste the Studio URL and select OAuth. Review the warning and choose Create as a plugin. In Business, an admin or owner adds the plugin.'],
  ['Connect your Kineo account', 'Sign in to Kineo and choose Allow. If Kineo Studio is already available in your workspace, connect it without adding another copy.'],
  ['Select Kineo Studio in a chat', 'In a new chat, type @ and choose Kineo Studio. Check your balance first. Film requests require your confirmation before a render starts.'],
] as const

export const CHATGPT_STUDIO_STEPS_PT = [
  ['Adicione o Kineo Studio', 'No ChatGPT pela web, abra Plugins. Escolha + e Adicionar servidor MCP personalizado, dê o nome Kineo Studio, cole a URL do Studio e selecione OAuth. Leia o aviso e escolha Criar como plugin. No Business, um administrador ou proprietário adiciona o plugin.'],
  ['Conecte sua conta Kineo', 'Entre na Kineo e selecione Permitir. Se o Kineo Studio já estiver disponível no workspace, conecte-o sem adicionar outra cópia.'],
  ['Selecione o Kineo Studio no chat', 'Em uma conversa nova, digite @ e escolha Kineo Studio. Consulte o saldo primeiro. O pedido de filme exige sua confirmação antes de começar a produção.'],
] as const
