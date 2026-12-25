// Os pedidos e os endereços da página Claude & ChatGPT. Só entra o que o conector faz hoje: filme narrado.
// No Claude, o Kineo Studio faz o filme na conta da pessoa. No ChatGPT, o Kineo AI escreve e salva o roteiro, e o filme começa na Kineo.
import { CLAUDE_ADD_CONNECTOR_URL, CLAUDE_NEW_CHAT_URL, CLAUDE_STUDIO_MCP_SERVER_URL } from '@/lib/claudeConnect'
import { CHATGPT_SCRIPTS_LISTING_URL } from '@/lib/mcp/chatgptInstallGuide0612'
import { CHATGPT_NEW_CHAT_URL } from '@/lib/seo/paginasIaClaras2110'

export type Assistente = 'claude' | 'chatgpt'
export const NOME: Readonly<Record<Assistente, string>> = { claude: 'Claude', chatgpt: 'ChatGPT' }

/** Abre a janela de conector do Claude já com nome e endereço. A pessoa confere e confirma lá.
 *  Formato documentado em claude.com/docs/connectors/building/directory-vs-custom. */
export const ADICIONA_NO_CLAUDE = `${CLAUDE_ADD_CONNECTOR_URL}&connectorName=${encodeURIComponent('Kineo Studio')}&connectorUrl=${encodeURIComponent(CLAUDE_STUDIO_MCP_SERVER_URL)}`
export const ADICIONA: Readonly<Record<Assistente, string>> = { claude: ADICIONA_NO_CLAUDE, chatgpt: CHATGPT_SCRIPTS_LISTING_URL }

/** Os filmes da abertura: arquivos de public/home-zero, 1920x1080 no computador e em pé no celular. São pedidos de 15 s: é o que cabe
 *  no crédito de uma conta nova. */
export const ABERTURA = [
  { filme: 'estacao', cor: '#ffb768', foco: '60% 50%', focoCelular: '50% 45%', pedido: 'Make a 15-second film about a midnight train that stops for one passenger.' },
  { filme: 'baleia', cor: '#f3b66a', foco: '50% 38%', focoCelular: '50% 30%', pedido: 'Make a 15-second film about a whale that rises beside a sailor who stopped believing.' },
  { filme: 'tigre', cor: '#ffb27a', foco: '50% 40%', focoCelular: '50% 30%', pedido: 'Make a 15-second film about a tiger running out of the winter forest.' },
] as const
export type FilmeDaAbertura = (typeof ABERTURA)[number]

/** Os seis da parede: public/home-zero/ideias, 720 de largura ou mais. As durações valem nos dois assistentes. */
export const PAREDE = [
  { id: 'leao', segundos: 15, tema: 'a lion that walks out of the tall grass and stops one step away' },
  { id: 'manta', segundos: 15, tema: 'a diver who looks up and sees something huge blocking the sun' },
  { id: 'navio', segundos: 60, tema: 'how an ocean liner hides a whole city below the waterline' },
  { id: 'gigantes', segundos: 35, tema: 'two giant machines that meet in the harbor while the city sleeps' },
  { id: 'vulcao', segundos: 60, tema: 'a lake of lava that wakes up after a hundred years of silence' },
  { id: 'farol', segundos: 60, tema: 'a lighthouse keeper who finds a notebook that describes tomorrow' },
] as const
export type PedidoDaParede = (typeof PAREDE)[number]

/** A frase que aparece no cartão é o começo exato do que vai para a caixa do assistente. */
export const frase = (p: PedidoDaParede, a: Assistente) => a === 'claude'
  ? `Make a ${p.segundos}-second film about ${p.tema}.`
  : `Write a ${p.segundos}-second film about ${p.tema}, then save it to Kineo.`

/** Rotinas do próprio Claude. `vezes` é o número de filmes por semana, para a conta de créditos. */
export const ROTINAS = [
  { id: 'dia', vezes: 5, segundos: 30, frase: 'Every weekday at 8, make a 30-second film about something that happened on this day in history.' },
  { id: 'sexta', vezes: 1, segundos: 60, frase: 'Every Friday, pick the strangest science story of the week and make a 60-second film about it.' },
  { id: 'domingo', vezes: 1, segundos: 30, frase: 'Every Sunday evening, make a 30-second film about one animal most people have never seen.' },
] as const

const FALTA_CLAUDE = `If Kineo Studio is not connected, ask me to [connect Kineo Studio](${ADICIONA_NO_CLAUDE}) before continuing.`
const FALTA_CHATGPT = `If Kineo AI is not on in this chat, first show me how to add it: ${CHATGPT_SCRIPTS_LISTING_URL}`

/** Conversa nova com o pedido na caixa. Nada é enviado sem a pessoa apertar. */
export const abreConversa = (texto: string, a: Assistente) => a === 'claude'
  ? CLAUDE_NEW_CHAT_URL + encodeURIComponent(`${texto} Use Kineo Studio, and tell me the credits it costs before you start. ${FALTA_CLAUDE}`)
  : CHATGPT_NEW_CHAT_URL + encodeURIComponent(`${texto} Use Kineo AI, and show me the narration before you save it. ${FALTA_CHATGPT}`)

export const abreRotina = (texto: string) =>
  CLAUDE_NEW_CHAT_URL + encodeURIComponent(`${texto} Set this up as a scheduled task that uses Kineo Studio. Tell me the credits each film costs before you create it. ${FALTA_CLAUDE}`)
