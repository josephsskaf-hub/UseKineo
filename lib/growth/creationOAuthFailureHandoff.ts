import { editorReturn } from '@/lib/auth/editorReturn'
import { normalizeInternalRedirect } from '@/lib/authRedirect'
import {
  buildAuthenticatedCreationSignupPreview,
  buildExampleRemixSignupPreview,
  buildFreeScriptSignupPreview,
} from '@/lib/growth/signupCreationPreview'

export const CREATION_OAUTH_FAILURE_HANDOFF_VERSION = 'creation_oauth_failure_handoff_v1' as const

export type SavedCreationKind = 'example_remix' | 'free_script' | 'public_creation'

export type CreationOAuthFailureTelemetry = {
  creation_oauth_failure_handoff_version: typeof CREATION_OAUTH_FAILURE_HANDOFF_VERSION
  has_saved_creation: boolean
  saved_creation_kind: SavedCreationKind | null
}

export type CreationOAuthFailureHandoff = {
  loginPath: string | null
  telemetry: CreationOAuthFailureTelemetry
}

// Só volta à revisão do roteiro ou à tela de autorização. A própria rota
// confere o cliente registrado e o endereço de retorno antes de pedir consentimento.
function connectorReview(path: string): boolean {
  if (/^\/go\/[A-Za-z0-9_-]{16,64}$/.test(path)) return true
  const authorize = '/api/mcp/studio/oauth/authorize?'
  if (!path.startsWith(authorize) || path.includes('#') || path.length > 16_384) return false
  const q = new URLSearchParams(path.slice(authorize.length))
  const fields = ['client_id', 'redirect_uri', 'response_type', 'state', 'scope', 'resource', 'code_challenge', 'code_challenge_method']
  return Array.from(q.keys()).every(key => fields.includes(key) && q.getAll(key).length === 1) &&
    Boolean(q.get('client_id')?.trim() && q.get('redirect_uri')?.trim()) &&
    q.get('response_type') === 'code' && q.get('code_challenge_method') === 'S256' &&
    /^[A-Za-z0-9_-]{43,128}$/.test(q.get('code_challenge') ?? '')
}

/**
 * Keep saved-work proof separate from the connector return path.
 * Generic, malformed and external destinations fail closed.
 * The destination is used for navigation only and never enters telemetry.
 */
export function buildCreationOAuthFailureHandoff(
  rawNext: string | null | undefined,
): CreationOAuthFailureHandoff {
  const draft = editorReturn(rawNext)
  const normalized = draft?.href ?? normalizeInternalRedirect(rawNext)
  const savedCreationKind: SavedCreationKind | null = draft ? 'public_creation' : normalized
    ? buildExampleRemixSignupPreview(normalized)
      ? 'example_remix'
      : buildFreeScriptSignupPreview(normalized)
        ? 'free_script'
        : buildAuthenticatedCreationSignupPreview(normalized)
          ? 'public_creation'
          : null
    : null
  const telemetry: CreationOAuthFailureTelemetry = {
    creation_oauth_failure_handoff_version: CREATION_OAUTH_FAILURE_HANDOFF_VERSION,
    has_saved_creation: Boolean(savedCreationKind),
    saved_creation_kind: savedCreationKind,
  }

  const resumeConnector = normalized && normalized === rawNext && connectorReview(normalized)
  if (!normalized || (!savedCreationKind && !resumeConnector)) {
    return { loginPath: null, telemetry }
  }

  const params = new URLSearchParams({
    error: 'oauth_failed',
    redirect: normalized,
  })

  return {
    loginPath: `/login?${params.toString()}`,
    telemetry,
  }
}
