// KINEO-ROTEIRO-DA-CASA-NAO-E-PLANO-0612 [dono 06/12 16:00 · caso conta 6d163062]:
// O escritor da casa (/api/generate-script) devolve roteiros curtos de 15 s (~30-44 palavras faladas)
// com rótulos (HOOK:, MICRO REWARD 1:, CLIMAX:, PAYOFF:) e notas de imagem [Pexels: close-up ...].
// Desde a4f0c00b9 (02/12), o total bruto passou a ficar <= 60 palavras; quando uma nota [Pexels: ...]
// traz palavra de câmera ("close-up", "slow-motion" etc.) sem frase de NARRATIVE_RE, detectShotSpec
// marcava falso positivo como "camera_language" -> pedidoDeFilmeDoPlano transformava o roteiro inteiro
// em direção visual -> checarFalaDoFilmeCurto estimava 23 s (> 22,5 s) e recusava 422 (3x seguidas).
//
// Regra pura (NÃO altera lib/cinematic/shotSpec.ts, que o modo clipe e a tela usam):
//   · Roteiro no formato da casa com fala (parseUserScript(texto) com hasMarkers && segments.length > 0
//     && narration não vazia) NUNCA é plano de câmera nas chamadas da rota /api/generate-video-cinematic.
//   · Chave de 1 linha ROTEIRO_DA_CASA_NAO_E_PLANO_0612 = true (false = b1b87a8a8 byte a byte).
import { parseUserScript } from '@/lib/scriptParser'
import { CLIP_DEFAULT_SECONDS, detectShotSpec, type ShotSpec } from '@/lib/cinematic/shotSpec'

/** Chave de 1 linha para reverter o conserto. `false` = b1b87a8a8 byte a byte. */
export const ROTEIRO_DA_CASA_NAO_E_PLANO_0612: boolean = true
export const ROTEIRO_DA_CASA_NAO_E_PLANO_VERSAO = 'roteiro_da_casa_nao_e_plano_0612_v1'

/**
 * Verdadeiro quando o texto está no formato de roteiro da casa (marcadores [Pexels: ...])
 * com ao menos um segmento e fala real extraída. Planos JSON, blocos `camera:/style:` e
 * prosa curta sem marcador devolvem false.
 */
export function ehRoteiroDaCasaComFala0612(texto: string): boolean {
  const raw = String(texto ?? '').trim()
  if (!raw) return false
  const parsed = parseUserScript(raw)
  return parsed.hasMarkers === true && parsed.segments.length > 0 && parsed.narration.trim().length > 0
}

/**
 * Invólucro de `detectShotSpec` exclusivo da rota `/api/generate-video-cinematic`:
 * roteiro no formato da casa com fala nunca é classificado como plano de câmera.
 * `detectShotSpec` permanece intacto para o modo clipe e para a tela.
 */
export function detectarPlanoNaRota0612(
  texto: string,
  chave: boolean = ROTEIRO_DA_CASA_NAO_E_PLANO_0612,
): ShotSpec {
  const raw = String(texto ?? '').trim()
  if (chave === true && ehRoteiroDaCasaComFala0612(raw)) {
    return {
      isShotSpec: false,
      seconds: CLIP_DEFAULT_SECONDS,
      prompt: raw,
      keys: [],
      reason: 'narrative',
    }
  }
  return detectShotSpec(raw)
}
