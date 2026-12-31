// KINEO-PLUGIN-FILMA-2912. No dia 05/11 o host do plugin anônimo descobria
// o OAuth de outro recurso, o Studio. O plugin só anuncia sua própria
// audiência quando ligado. A sessão do navegador continua em www.
import { createHash } from 'node:crypto'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import type { SupabaseClient } from '@supabase/supabase-js'
import { inPluginFilm, PLUGIN_FILME_ABERTO_3012, inPluginReview, pluginPath, pluginFilmaEnabled, pluginFilmaMode } from '@/lib/mcp/pluginFilma'
import { STUDIO_CANONICAL_ORIGIN, STUDIO_SCOPE_OFFLINE } from '@/lib/mcp/studioLaunch'
import { authorizationServerMetadata } from '@/lib/mcp/studioOauth'

export const PLUGIN_ISSUER = 'https://plugin.usekineo.com'
export const PLUGIN_RESOURCE = `${PLUGIN_ISSUER}/api/mcp/chatgpt`
export const PLUGIN_REDIRECT = 'https://chatgpt.com/connector_platform_oauth_redirect'
// KINEO-VOLTA-DO-PLUGIN-3112 — o portal da OpenAI dá a cada plugin um endereço de volta próprio e manda copiar o exato
// (https://developers.openai.com/apps-sdk/build/auth). Este é o do plugin da Kineo e só vale no caminho que filma.
export const PLUGIN_REDIRECT_PORTAL = 'https://chatgpt.com/connector/oauth/vWVput9jRoHU'
export const pluginRedirectOk = (uri: string) => uri === PLUGIN_REDIRECT || (inPluginFilm() && uri === PLUGIN_REDIRECT_PORTAL)
export const PLUGIN_SCOPE = 'kineo:video'
export const PLUGIN_SCOPES = [PLUGIN_SCOPE, STUDIO_SCOPE_OFFLINE] as const

// RFC 8414 inserts /.well-known/oauth-authorization-server before the
// issuer path. The root issuer and root resource stay closed in public off.
export const pluginResource = () => PLUGIN_ISSUER + pluginPath()
export const pluginIssuer = () => inPluginReview() || inPluginFilm() ? pluginResource() : PLUGIN_ISSUER
export const pluginOauthPath = () => pluginPath() + '/oauth'

function requestHost(headers: Headers): string {
  return (headers.get('x-forwarded-host') ?? headers.get('host') ?? '').split(',')[0].trim().toLowerCase().split(':')[0]
}

export function isPluginHost(headers: Headers): boolean {
  return requestHost(headers) === 'plugin.usekineo.com'
}

export function pluginOauthEnabled(headers: Headers): boolean {
  return pluginFilmaEnabled() && requestHost(headers) === 'www.usekineo.com'
}

const DEMO_SHA256 = 'c0da969bde8ebe1cf461f63717e916d61da9cbc3ef1013aa226483d658bb9da8'

function demoAccount(userId: string): boolean {
  return !!userId && createHash('sha256').update(userId.toLowerCase()).digest('hex') === DEMO_SHA256
}

// Use the authenticated identity, never profile fields supplied by the client.
export function canFilm(email: string | null, userId: string): boolean {
  return PLUGIN_FILME_ABERTO_3012 === 'all' ||
    (PLUGIN_FILME_ABERTO_3012 === 'demo' && (demoAccount(userId) || contaDaCasaExata(email)))
}

export function pluginAllowsEmail(email: string | null, userId?: string): boolean {
  const mode = pluginFilmaMode()
  // A single provisioned demo identity. Never grant financial privileges
  // to a domain, an analytics pattern or a self-asserted profile address.
  if (inPluginReview() && mode === 'internal' && userId && demoAccount(userId)) return true
  return mode === 'public' || (mode === 'internal' && contaDaCasaExata(email))
}

export async function reviewIdentity(db: SupabaseClient, userId: string) {
  const { data, error } = await db.auth.admin.getUserById(userId)
  const user = data?.user
  if (error || !user?.email || user.id !== userId || !pluginAllowsEmail(user.email, userId)) return null
  return user.email
}

// Tokens opacos. Somente o grant deste resource recebe o escopo exclusivo.
// O refresh preserva o mesmo escopo, e o Studio exige o dele na outra direção.
export function pluginTokenScope(scope: string): boolean {
  if (typeof scope !== 'string') return false
  const scopes = scope.split(' ')
  return scopes.includes(PLUGIN_SCOPE) && scopes.every(s => s === PLUGIN_SCOPE || s === STUDIO_SCOPE_OFFLINE)
}

export function pluginAuthorizationServerMetadata() {
  const base = `${STUDIO_CANONICAL_ORIGIN}${pluginOauthPath()}`
  return {
    ...authorizationServerMetadata(pluginIssuer()),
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
    resource: pluginResource(),
    authorization_servers: [pluginIssuer()],
    scopes_supported: [...PLUGIN_SCOPES],
    bearer_methods_supported: ['header'],
    resource_name: 'Kineo AI',
    resource_documentation: `${STUDIO_CANONICAL_ORIGIN}/chatgpt`,
  }
}

export function pluginAuthenticateHeader(error?: 'invalid_token' | 'insufficient_scope'): string {
  return `Bearer realm="Kineo AI", resource_metadata="${PLUGIN_ISSUER}/.well-known/oauth-protected-resource${pluginPath()}", scope="${PLUGIN_SCOPE}"`
    + (error ? `, error="${error}"` : '')
}
