// KINEO-PLUGIN-FILMA-2912. No dia 05/11 o host do plugin anônimo descobria
// o OAuth de outro recurso, o Studio. O plugin só anuncia sua própria
// audiência quando ligado. A sessão do navegador continua em www.
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { pluginFilmaEnabled, pluginFilmaMode } from '@/lib/mcp/pluginFilma'
import { STUDIO_CANONICAL_ORIGIN, STUDIO_SCOPE_OFFLINE } from '@/lib/mcp/studioLaunch'
import { authorizationServerMetadata } from '@/lib/mcp/studioOauth'

export const PLUGIN_ISSUER = 'https://plugin.usekineo.com'
export const PLUGIN_RESOURCE = `${PLUGIN_ISSUER}/api/mcp/chatgpt`
export const PLUGIN_OAUTH_PATH = '/api/mcp/chatgpt/oauth'
export const PLUGIN_REDIRECT = 'https://chatgpt.com/connector_platform_oauth_redirect'
export const PLUGIN_SCOPE = 'kineo:video'
export const PLUGIN_SCOPES = [PLUGIN_SCOPE, STUDIO_SCOPE_OFFLINE] as const
const PLUGIN_METADATA = `${PLUGIN_ISSUER}/.well-known/oauth-protected-resource/api/mcp/chatgpt`

function requestHost(headers: Headers): string {
  return (headers.get('x-forwarded-host') ?? headers.get('host') ?? '').split(',')[0].trim().toLowerCase().split(':')[0]
}

export function isPluginHost(headers: Headers): boolean {
  return requestHost(headers) === 'plugin.usekineo.com'
}

export function pluginOauthEnabled(headers: Headers): boolean {
  return pluginFilmaEnabled() && requestHost(headers) === 'www.usekineo.com'
}

export function pluginAllowsEmail(email: string | null): boolean {
  const mode = pluginFilmaMode()
  return mode === 'public' || (mode === 'internal' && contaDaCasaExata(email))
}

// Tokens opacos. Somente o grant deste resource recebe o escopo exclusivo.
// O refresh preserva o mesmo escopo, e o Studio exige o dele na outra direção.
export function pluginTokenScope(scope: string): boolean {
  if (typeof scope !== 'string') return false
  const scopes = scope.split(' ')
  return scopes.includes(PLUGIN_SCOPE) && scopes.every(s => s === PLUGIN_SCOPE || s === STUDIO_SCOPE_OFFLINE)
}

export function pluginAuthorizationServerMetadata() {
  const base = `${STUDIO_CANONICAL_ORIGIN}${PLUGIN_OAUTH_PATH}`
  return {
    ...authorizationServerMetadata(PLUGIN_ISSUER),
    authorization_response_iss_parameter_supported: true,
    authorization_endpoint: `${base}/authorize`,
    token_endpoint: `${base}/token`,
    registration_endpoint: `${base}/register`,
    revocation_endpoint: `${base}/revoke`,
    scopes_supported: [...PLUGIN_SCOPES],
    service_documentation: `${STUDIO_CANONICAL_ORIGIN}/chatgpt`,
  }
}

export function pluginResourceMetadata() {
  return {
    resource: PLUGIN_RESOURCE,
    authorization_servers: [PLUGIN_ISSUER],
    scopes_supported: [...PLUGIN_SCOPES],
    bearer_methods_supported: ['header'],
    resource_name: 'Kineo AI',
    resource_documentation: `${STUDIO_CANONICAL_ORIGIN}/chatgpt`,
  }
}

export function pluginAuthenticateHeader(error?: 'invalid_token' | 'insufficient_scope'): string {
  return `Bearer realm="Kineo AI", resource_metadata="${PLUGIN_METADATA}", scope="${PLUGIN_SCOPE}"`
    + (error ? `, error="${error}"` : '')
}
