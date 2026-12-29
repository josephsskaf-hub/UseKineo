import { semRotulosFalados0812 } from './desfaz-rotulos-falados-0812.mjs' // KINEO-ROTULOS-FALADOS-0812 — a camada mais nova (08/12, rótulo BODY no divisor e no PAYOFF de 15 s) sai primeiro, pelo recibo exato
import { semK4Sempre0511 } from './desfaz-k4-sempre-0511.mjs' // KINEO-K4-SEMPRE-0511 — a camada mais nova (05/11) sai primeiro
import { semK4FaixaTeto0511 } from './desfaz-k4-faixa-teto-0511.mjs' // KINEO-K4-FAIXA-TETO-0511 — camada mais nova (05/11, laço do revisor) sai primeiro
import { semDuracaoColadaSaldo0411 } from './desfaz-duracao-colada-saldo-0411.mjs' // KINEO-DURACAO-COLADA-SALDO-0411 — camada mais nova (04/11, laço do revisor) sai primeiro
import { semVozNativaHollywood0211 } from './desfaz-voz-nativa-hollywood-0211.mjs' // KINEO-VOZ-NATIVA-HOLLYWOOD-0211 — [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)]: a camada mais nova (voz nativa na estrada hollywood) sai primeiro, pelo recibo exato
import { semAnoInventado0211 } from './desfaz-ano-inventado-0211.mjs' // KINEO-ANO-INVENTADO-0211 — [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)]: a camada mais nova (generate-script + analyze-idea: o escritor nunca inventa o ano) sai primeiro, pelo recibo exato
import { semFilmeGratisComeca0211 } from './desfaz-filme-gratis-comeca-0211.mjs' // KINEO-FILME-GRATIS-COMECA-0211 — [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)]: a camada mais nova (GenerateClient: o clique do filme grátis começa o filme) sai primeiro, pelo recibo exato
import { semK4PagoSilencio0211 } from './desfaz-k4-pago-silencio-0211.mjs' // KINEO-K4-PAGO-SILENCIO-0211 — camada mais nova (02/11, laço do revisor) sai primeiro
import { semK4Despacho0211 } from './desfaz-k4-despacho-0211.mjs' // KINEO-K4-DESPACHO-0211 — camada mais nova (02/11, laço do revisor) sai primeiro
import { semK4PagoCabe0211 } from './desfaz-k4-pago-cabe-0211.mjs' // KINEO-K4-PAGO-CABE-0211 — camada mais nova (02/11, laço do revisor) sai primeiro
import { semCasaFichaSemLetras0211 } from './desfaz-casa-ficha-sem-letras-0211.mjs' // KINEO-CASA-FICHA-SEM-LETRAS-0211 — camada mais nova (02/11, laço do revisor) sai primeiro
import { semLegendaMilhar0211 } from './desfaz-legenda-milhar-0211.mjs' // KINEO-LEGENDA-MILHAR-0211 — camada mais nova (02/11, laço do revisor) sai primeiro
import { semK4NarracaoCabe0111 } from './desfaz-k4-narracao-cabe-0111.mjs' // KINEO-K4-NARRACAO-CABE-0111 — camada mais nova (01/11, laço do revisor) sai primeiro
import { semProtagonistaSeedance0111 } from './desfaz-protagonista-seedance-0111.mjs' // KINEO-PROTAGONISTA-SEEDANCE-0111 — camada mais nova (01/11, depois do revisor) sai primeiro
import { semRoteiroNoTamanho0111 } from './desfaz-roteiro-no-tamanho-0111.mjs' // KINEO-ROTEIRO-NO-TAMANHO-0111 — camada mais nova (01/11, laço do revisor) sai primeiro
import { semJuizPlano0111 } from './desfaz-juiz-plano-0111.mjs' // KINEO-JUIZ-PLANO-0111 — camada mais nova (01/11, juiz do plano) sai primeiro
import { semK4SujeitoFinal0111 } from './desfaz-k4-sujeito-final-0111.mjs' // KINEO-K4-SUJEITO-0111 + KINEO-FINAL-RESPOSTA-0111 — camada mais nova (01/11, "vai tudo") sai primeiro
import { semRevisor100111 } from './desfaz-revisor-10-0111.mjs' // KINEO-REVISOR-10-0111 — camada mais nova (01/11) sai primeiro
import { semLegendaCena3110 } from './desfaz-legenda-cena-3110.mjs' // KINEO-LEGENDA-CENA-3110 — camada mais nova (31/10) sai primeiro
import { semFluxoLeva13010 } from './desfaz-fluxo-leva1-3010.mjs' // KINEO-FLUXO-LEVA1-3010 — camada mais nova (30/10) sai primeiro
import { semConsertos2710 } from './desfaz-consertos-2710.mjs' // KINEO-CONSERTOS-2710 — as 6 entregas de 27/10 (camada mais nova) saem primeiro
import { semApresentadores2410 } from './desfaz-apresentadores-2410.mjs' // KINEO-APRESENTADORES-2410
// KINEO-IDIOMAS-FORMATOS-2410 — exact leaf layer; no import of another task's undo chain.
import { semCompraAvulsa2410 } from './desfaz-compra-avulsa-2410.mjs' // KINEO-COMPRA-AVULSA-2410 — exact newer leaf before historical assertions.
import { readFileSync } from 'node:fs'
import { semDesenho15s2710 } from './desfaz-desenho-15s-aceita-2710.mjs' // KINEO-DESENHO-15S-ACEITA-2710 — camada mais nova sai primeiro
import { createHash } from 'node:crypto'
import { semVideoFiel2610 } from './desfaz-video-fiel-2610.mjs' // VIDEO-FIEL-2610: exact later layer, historical readers only.
import { semCardsGiro2410 } from './desfaz-cards-giro-2410.mjs' // KINEO-CARDS-GIRO-2410 — remove the exact newer layer before every historical chain.
import { semAmostraAnuncio2410 } from './desfaz-amostra-anuncio-2410.mjs'

import { semCartoonTracao2210 } from './desfaz-cartoon-tracao-2210.mjs' // KINEO-CARTOON-TRACAO-2210

export const IDIOMAS_FORMATOS_2410_BASE = 'dd0abba8cc711be4bde2faaac39f0aef29f3f90d'
export const IDIOMAS_FORMATOS_2410_MANIFEST = JSON.parse(readFileSync(new URL('./desfaz-idiomas-formatos-2410-fontes.json', import.meta.url), 'utf8'))
const sourceHash = text => createHash('sha256').update(text).digest('hex')
function verifiedBefore(known, integrated, rel) {
  const text = integrated ? known.integratedBefore : known.before
  const expected = integrated ? known.integratedBeforeHash : known.beforeHash
  if (typeof text !== 'string' || typeof expected !== 'string' || sourceHash(text) !== expected) throw new Error('desfaz-idiomas-formatos-2410: manifesto divergente ' + rel)
  return text
}
/** KINEO-CREDITO-POR-SEGUNDO-2612 — camada mais nova (26/12) sai primeiro: a sugestão de motor passou a dizer o preço pela regra do crédito da conta. */
const semCreditoPorSegundo2612 = (text, file) => (typeof text !== 'string' || String(file ?? '').replace(/\\/g, '/') !== 'app/api/generate-video-fast/route.ts' ? text
  : text.replace(/import \{ regraParaMostrar \} from '@\/lib\/credits\/regraDaConta2701'[^\n]*\n/, '').replace('requestedForFit, await regraParaMostrar(supabase, user.id))', 'requestedForFit)'))
// Only the receipt of 24/10 projects this table. Never substitute a different
// revision, an unrelated change or a mutant for the accepted source.
function duracaoEm2410(text, file) {
  if (typeof text !== 'string' || String(file ?? '').replaceAll('\\', '/') !== 'lib/durationByEngine.ts') return text
  let lf = text.replaceAll('\r\n', '\n')
  // A extração do catálogo só trocou o import. Exija o recibo integral antes e depois.
  if (sourceHash(lf) === '65f461b7e5db2ede8efdcb0011f74496138d6af3e4b29cb871d178ae7127e519')
    lf = lf.replace("from '@/lib/narrationCatalog'", "from '@/lib/textLanguage'")
  if (sourceHash(lf) !== '8160cf62ea4dc800988eabbffc51318be57d44ecae33daa8b239f97583a84c99') return text // 36273d3c1
  for (const [current, previous] of [
    ["import { STANDARD_FILM_NAME } from './seo/citacoesRotina1711'\nimport { STANDARD_DURATIONS } from '@/lib/standardDurations'\nimport { standardFilm15Offer } from './cinematic/standardFilmOffer0212'\n\n",""],
    ["export const SEEDANCE_DURATIONS = [...STANDARD_DURATIONS, 90] as const\n","export const SEEDANCE_DURATIONS = [15, 35, 60, 90] as const\n"],
    ["  if (k === 'hollywood' || k === 'cinematic_hollywood') return 'Kling 4.0' // KINEO-MOTORES-SAEM-0511 — recusa de pedido novo fala o nome da oferta\n","  if (k === 'hollywood' || k === 'cinematic_hollywood') return 'Kling 3'\n"],
    ["  if (k === 'h3_max_turbo') return 'MiniMax H3 Turbo'\n  return STANDARD_FILM_NAME\n","  return 'Seedance 1.5'\n"],
    ["const verticalStandard15 = standardFilm15Offer(15, '9:16')\nexport const ONLY_SEEDANCE_15S_MESSAGE = verticalStandard15\n  ? `For Standard at 15 seconds in 9:16: ${verticalStandard15}. Some other engines also support short films; pick 35 s for this engine.`\n  : `Short films are available on Standard (${STANDARD_FILM_NAME}) and Kling 4.0. Pick 35 s for this engine.`\nexport const SEEDANCE_DURATION_NOT_OFFERED_MESSAGE = verticalStandard15\n  ? `Standard films offer ${SEEDANCE_DURATIONS.join(', ')} seconds. Pick one of those. At 15 seconds in 9:16: ${verticalStandard15}. Nothing was charged.`\n  : `Standard films (${STANDARD_FILM_NAME}) are ${SEEDANCE_DURATIONS.join(', ')} seconds long; pick one of those. Nothing was charged.`\n","export const ONLY_SEEDANCE_15S_MESSAGE = 'Short films are available on Seedance 1.5, Kling 2.5, Veo 3.1, Kling 3, MiniMax H3, Omni and Seedance 2.5; pick 35 s for this engine.'\nexport const SEEDANCE_DURATION_NOT_OFFERED_MESSAGE = `Seedance 1.5 films are ${SEEDANCE_DURATIONS.join(', ')} seconds long; pick one of those. Nothing was charged.`\n"],
  ]) {
    if (lf.split(current).length !== 2) throw new Error('durationByEngine: ambiguous 27/12 receipt')
    lf = lf.replace(current, () => previous)
  }
  if (sourceHash(lf) !== IDIOMAS_FORMATOS_2410_MANIFEST.sources['lib/durationByEngine.ts'].afterHash)
    throw new Error('durationByEngine: invalid projection to 020e839bb')
  return text.includes('\r\n') ? lf.replaceAll('\n', '\r\n') : lf
}
export function semIdiomasFormatos2410(text, file) {
  text = duracaoEm2410(text, file)
  text = semCreditoPorSegundo2612(text, file)
  text = semRotulosFalados0812(text, file) // KINEO-ROTULOS-FALADOS-0812
  text = semK4Sempre0511(text, file)
  text = semK4FaixaTeto0511(text, file) // KINEO-K4-FAIXA-TETO-0511
  text = semDuracaoColadaSaldo0411(text, file) // KINEO-DURACAO-COLADA-SALDO-0411
  text = semVozNativaHollywood0211(text, file) // KINEO-VOZ-NATIVA-HOLLYWOOD-0211
  text = semAnoInventado0211(text, file) // KINEO-ANO-INVENTADO-0211
  text = semFilmeGratisComeca0211(text, file) // KINEO-FILME-GRATIS-COMECA-0211
  text = semK4PagoSilencio0211(text, file) // KINEO-K4-PAGO-SILENCIO-0211
  text = semK4Despacho0211(text, file) // KINEO-K4-DESPACHO-0211
  text = semK4PagoCabe0211(text, file) // KINEO-K4-PAGO-CABE-0211
  text = semCasaFichaSemLetras0211(text, file) // KINEO-CASA-FICHA-SEM-LETRAS-0211
  text = semLegendaMilhar0211(text, file) // KINEO-LEGENDA-MILHAR-0211
  text = semK4NarracaoCabe0111(text, file) // KINEO-K4-NARRACAO-CABE-0111
  text = semProtagonistaSeedance0111(text, file) // KINEO-PROTAGONISTA-SEEDANCE-0111
  text = semRoteiroNoTamanho0111(text, file) // KINEO-ROTEIRO-NO-TAMANHO-0111
  text = semJuizPlano0111(text, file) // KINEO-JUIZ-PLANO-0111
  text = semK4SujeitoFinal0111(text, file) // KINEO-K4-SUJEITO-0111 + KINEO-FINAL-RESPOSTA-0111
  text = semRevisor100111(text, file) // KINEO-REVISOR-10-0111
  text = semLegendaCena3110(text, file) // KINEO-LEGENDA-CENA-3110
  text = semFluxoLeva13010(text, file) // KINEO-FLUXO-LEVA1-3010
  text = semConsertos2710(text, file) // KINEO-CONSERTOS-2710
  text = semDesenho15s2710(text, file) // KINEO-DESENHO-15S-ACEITA-2710 — camada mais nova sai primeiro
  text = semVideoFiel2610(text, file)
  text = semCardsGiro2410(text, file) // KINEO-CARDS-GIRO-2410 — leaf has no older imports, so this creates no cycle.
  const rel = String(file ?? '').replace(/\\/g, '/')
  const known = IDIOMAS_FORMATOS_2410_MANIFEST.sources[rel]
  if (!known || typeof text !== 'string') return text
  const hash = sourceHash(text.replace(/\r\n/g, '\n'))
  if (hash === known.beforeHash) { verifiedBefore(known, false, rel); return text }
  if (known.integratedBeforeHash && hash === known.integratedBeforeHash) { verifiedBefore(known, true, rel); return text }
  // The merged current source restores the upstream source; the original pre-integration
  // source still restores its original dd0 base. Equal after hashes have the same before.
  let before
  if (hash === known.afterHash) before = verifiedBefore(known, Object.hasOwn(known, 'integratedBefore'), rel)
  else if (known.originalAfterHash && hash === known.originalAfterHash) before = verifiedBefore(known, false, rel)
  else {
    // Historical guardians re-enter with older sources and their own mutants.
    // Only an identifiable task layer can be undone; evidence survives removed comments.
    if (!text.includes('KINEO-IDIOMAS-FORMATOS-2410') && !(known.evidence ?? []).some(fragment => text.includes(fragment))) return text
    throw new Error('desfaz-idiomas-formatos-2410: fonte divergente ' + rel)
  }
  return text.includes('\r\n') ? before.replace(/\n/g, '\r\n') : before
}
