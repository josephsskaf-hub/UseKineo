// KINEO-ANCHORS-QUADRO-EM-PE-0612 — projeção histórica exata da camada 06/12 em lib/hollywood/anchors.ts.
// Só para guardiões históricos (test-figura-vestida-3011 e cadeia desfaz-qualidade-elenco-2910); nunca usar em lib/app.
// Edição desconhecida, parcial ou a mais continua reprovando com "fonte divergente".
import { createHash } from 'node:crypto'
import { semMapaFoto0201 } from './desfaz-mapa-foto-0201.mjs'

const FILE = 'lib/hollywood/anchors.ts'
const MARCA = 'KINEO-ANCHORS-QUADRO-EM-PE-0612'
const BEFORE_SHA = '5f7cd03811fa76f4a0250f4bb3d0c7423b00d6d5c059bca7d0110df74a9cad4f'
const AFTER_SHA = '84d922968885eab530af1e62e71055ebdf8a9ee8821ed1ec524657ab8764d076'
const lf = (t) => String(t).replace(/\r\n/g, '\n')
const sha = (t) => createHash('sha256').update(t).digest('hex')
const rel = (f) => String(f ?? '').replace(/\\/g, '/')

const HUNKS = [
  {
    after: `// KINEO-ANCHORS-QUADRO-EM-PE-0612 [Missão 10x · 06/12: 0612-0559 Jules Rimet + 0512-1846/0512-1029 rotação 90°]:
// (1) FIGURA_VESTIDA_SEM_ESTATUA_FANTASMA_0612: só injeta os tokens "statue or sculpted figure" no FLUX quando a cena cita estátua/escultura;
//     nas demais cenas (ex.: fachada da CBF, cadinho de ouro), veste pessoas sem atrair estátuas/bustos fantasmas no FLUX dev (sem negative_prompt).
//     Quando a cena cita estátua/escultura, cobre quadril E tronco (evita busto masculino sem camisa).
// (2) QUADRO_EM_PE_STILL_0612: acrescenta cláusula positiva "camera upright, level horizontal horizon" em todo still de cena (exceto folha de personagem).
// Chaves desligadas = origin/main 0982cde96 byte a byte.
export const FIGURA_VESTIDA_SEM_ESTATUA_FANTASMA_0612: boolean = true
export const QUADRO_EM_PE_STILL_0612: boolean = true
export const FIGURA_VESTIDA_PESSOA_0612 = 'Any person who appears is clothed with the hips covered, and any female figure wears opaque clothing covering her chest.'
export const FIGURA_VESTIDA_ESTATUA_0612 = 'Any person, statue or sculpted figure that appears is clothed with the hips and torso covered, and any female figure wears opaque clothing covering her chest.'
export const CAMERA_EM_PE_0612 = 'camera upright, level horizontal horizon'
const CENA_CITA_ESTATUA_0612_RE = /\\b(?:statues?|sculptures?|sculpted|busts?|monuments?|figurines?|carvings?|mannequins?|idols?|effig(?:y|ies))\\b/i
function ajustarStill0612(promptBase: string, cena: string): string {
  let out = promptBase
  const ehFolha = cena.includes(FOLHA_DE_PERSONAGEM_3011)
  if (FIGURA_VESTIDA_SEM_ESTATUA_FANTASMA_0612 && !ehFolha && out.startsWith(\`\${FIGURA_VESTIDA_3011} \`)) {
    const prefixo = CENA_CITA_ESTATUA_0612_RE.test(cena) ? FIGURA_VESTIDA_ESTATUA_0612 : FIGURA_VESTIDA_PESSOA_0612
    out = \`\${prefixo} \${out.slice(FIGURA_VESTIDA_3011.length + 1)}\`
  }
  if (QUADRO_EM_PE_STILL_0612 && !ehFolha && !out.includes(CAMERA_EM_PE_0612)) {
    out = out.replace(', cinematic frame, sharp focus,', \`, cinematic frame, \${CAMERA_EM_PE_0612}, sharp focus,\`)
  }
  return out
}

export function cinematicSceneStillPrompt(args: { scenePrompt: string; styleSuffix: string; aspect?: string | null; adultSuffix?: string }): string | null { // KINEO-ROMANCE-ADULTO-2026-10-13
  const cena = (args.scenePrompt ?? '').replace(/\\s+/g, ' ').trim() // KINEO-ROMANCE-ADULTO-2026-10-13
  if (cena.length < 3) return null // KINEO-ROMANCE-ADULTO-2026-10-13
  const adulto = (args.adultSuffix ?? '').replace(/\\s+/g, ' ').trim() // KINEO-ROMANCE-ADULTO-2026-10-13
  const scene = adulto && !cena.includes(adulto) ? \`\${cena.replace(/[\\s,;.]+$/, '')}\${adulto.startsWith(',') ? '' : ', '}\${adulto}\` : cena // KINEO-ROMANCE-ADULTO-2026-10-13
  const style = (args.styleSuffix ?? '').replace(/\\s+/g, ' ').replace(/^[,\\s]+/, '').trim() // KINEO-ROMANCE-ADULTO-2026-10-13
  const bruto = ( // KINEO-ROMANCE-ADULTO-2026-10-13
    \`\${cena.includes(FIGURA_VESTIDA_3011) || cena.includes(FOLHA_DE_PERSONAGEM_3011) ? '' : \`\${FIGURA_VESTIDA_3011} \`}\` + // KINEO-FIGURA-VESTIDA-3011 — a figura vestida abre todo still de cena (uma vez só); a folha de personagem fica como era
    \`\${scene}\${style ? \`. Consistent look across all scenes: \${style}\` : ''}. \` + // KINEO-ROMANCE-ADULTO-2026-10-13
    \`\${aspectSpec(args.aspect).promptFraming}, cinematic frame, \` + // KINEO-ROMANCE-ADULTO-2026-10-13
    \`sharp focus, \${ONE_FRAME_RULE}, no text, no letters, no watermark, no logo\` // KINEO-ROMANCE-ADULTO-2026-10-13
  ) // KINEO-ROMANCE-ADULTO-2026-10-13
  return ajustarStill0612(bruto, cena)
} // KINEO-ROMANCE-ADULTO-2026-10-13`,
    before: `export function cinematicSceneStillPrompt(args: { scenePrompt: string; styleSuffix: string; aspect?: string | null; adultSuffix?: string }): string | null { // KINEO-ROMANCE-ADULTO-2026-10-13
  const cena = (args.scenePrompt ?? '').replace(/\\s+/g, ' ').trim() // KINEO-ROMANCE-ADULTO-2026-10-13
  if (cena.length < 3) return null // KINEO-ROMANCE-ADULTO-2026-10-13
  const adulto = (args.adultSuffix ?? '').replace(/\\s+/g, ' ').trim() // KINEO-ROMANCE-ADULTO-2026-10-13
  const scene = adulto && !cena.includes(adulto) ? \`\${cena.replace(/[\\s,;.]+$/, '')}\${adulto.startsWith(',') ? '' : ', '}\${adulto}\` : cena // KINEO-ROMANCE-ADULTO-2026-10-13
  const style = (args.styleSuffix ?? '').replace(/\\s+/g, ' ').replace(/^[,\\s]+/, '').trim() // KINEO-ROMANCE-ADULTO-2026-10-13
  return ( // KINEO-ROMANCE-ADULTO-2026-10-13
    \`\${cena.includes(FIGURA_VESTIDA_3011) || cena.includes(FOLHA_DE_PERSONAGEM_3011) ? '' : \`\${FIGURA_VESTIDA_3011} \`}\` + // KINEO-FIGURA-VESTIDA-3011 — a figura vestida abre todo still de cena (uma vez só); a folha de personagem fica como era
    \`\${scene}\${style ? \`. Consistent look across all scenes: \${style}\` : ''}. \` + // KINEO-ROMANCE-ADULTO-2026-10-13
    \`\${aspectSpec(args.aspect).promptFraming}, cinematic frame, \` + // KINEO-ROMANCE-ADULTO-2026-10-13
    \`sharp focus, \${ONE_FRAME_RULE}, no text, no letters, no watermark, no logo\` // KINEO-ROMANCE-ADULTO-2026-10-13
  ) // KINEO-ROMANCE-ADULTO-2026-10-13
} // KINEO-ROMANCE-ADULTO-2026-10-13`,
  },
]

export function semAnchors0612(source, file) {
  if (typeof source !== 'string' || rel(file) !== FILE) return source
  const text = semMapaFoto0201(lf(source), FILE), hash = sha(text)
  if (hash === BEFORE_SHA || !text.includes(MARCA)) return source
  if (hash !== AFTER_SHA) throw Error('desfaz-anchors-0612: fonte divergente ' + FILE)
  let result = text
  for (const h of HUNKS) {
    if (result.split(h.after).length !== 2) throw Error('desfaz-anchors-0612: trecho ausente/ambiguo ' + FILE)
    result = result.replace(h.after, () => h.before)
  }
  if (sha(result) !== BEFORE_SHA) throw Error('desfaz-anchors-0612: resultado divergente ' + FILE)
  return source.includes('\r\n') ? result.replace(/\n/g, '\r\n') : result
}
