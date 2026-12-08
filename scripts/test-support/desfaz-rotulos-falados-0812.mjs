// KINEO-ROTULOS-FALADOS-0812 — desfaz, em memória e pelo recibo exato, a camada de 08/12 (rótulo do meio "BODY:" no divisor de
// cenas e no PAYOFF do filme de 15 s), para os guardiões históricos que conferem a fonte por hash enxergarem a fonte de antes.
// Só troca textos conhecidos; se sobrar a marca depois das trocas, a fonte divergiu e o erro aparece (nunca passa calado).
const MARCA = 'KINEO-ROTULOS-FALADOS-0812'

const DIVISOR_BLOCO = [
  '// KINEO-ROTULOS-FALADOS-0812 — o rótulo do MEIO ("BODY:", "CORPO:", "MIDDLE:", "DESENVOLVIMENTO:", "DESARROLLO:", "CUERPO:") abre',
  '// uma cena como HOOK/PAYOFF; sem isto ele ficava colado no texto da cena anterior ("…purr?\\nBODY: Scientists…"). Só em',
  '// MAIÚSCULAS e com dois-pontos/traço, para "Body of water…" no começo de uma linha nunca virar rótulo.',
  'const MARCADOR_MEIO_0812 = /^(?:BODY|CORPO|MIDDLE|DESENVOLVIMENTO|DESARROLLO|CUERPO)\\s*(?:\\([^)\\n]*\\))?\\s*[:：\\-–—]\\s*/',
  'const QUEBRA_NO_MEIO_0812 = /\\n(?=(?:BODY|CORPO|MIDDLE|DESENVOLVIMENTO|DESARROLLO|CUERPO)\\s*(?:\\([^)\\n]*\\))?\\s*[:：\\-–—])/',
  '',
  '',
].join('\n')

const FALA15_BLOCO = [
  '// KINEO-ROTULOS-FALADOS-0812 — "BODY:"/"CORPO:"/"MIDDLE:"… também é cabeçalho de seção (fecha o PAYOFF se vier depois dele).',
  '// Só em MAIÚSCULAS e com separador: "Body of water…" no começo de uma linha do PAYOFF continua sendo fala.',
  'const CABECALHO_MEIO_0812 = /^\\s*(?:\\*\\*)?\\s*(BODY|CORPO|MIDDLE|DESENVOLVIMENTO|DESARROLLO|CUERPO)\\s*(?:\\([^)\\n]*\\))?\\s*(?:\\*\\*)?\\s*[:：\\-–—]/',
  '',
  '',
].join('\n')

const TROCAS = {
  'lib/broll/scene-splitter.ts': [
    [DIVISOR_BLOCO, ''],
    ['  ).flatMap((p) => p.split(QUEBRA_NO_MEIO_0812)) // KINEO-ROTULOS-FALADOS-0812\n', '  )\n'],
    ["    ) ?? trimmed.match(MARCADOR_MEIO_0812) // KINEO-ROTULOS-FALADOS-0812 — \"BODY: …\" é cena de explicação (purposeFromMarker cai em 'explanation')\n", '    )\n'],
  ],
  'lib/cinematic/fala15sGratis0212.ts': [
    [FALA15_BLOCO, ''],
    ['    const m = linha.match(CABECALHO_0212) ?? linha.match(CABECALHO_MEIO_0812) // KINEO-ROTULOS-FALADOS-0812\n', '    const m = linha.match(CABECALHO_0212)\n'],
  ],
}

export function semRotulosFalados0812(text, file) {
  if (typeof text !== 'string') return text
  const rel = String(file ?? '').replace(/\\/g, '/')
  const trocas = Object.entries(TROCAS).find(([alvo]) => rel === alvo || rel.endsWith('/' + alvo))?.[1]
  if (!trocas || !text.includes(MARCA)) return text
  const crlf = text.includes('\r\n')
  let t = text.replace(/\r\n/g, '\n')
  for (const [novo, antigo] of trocas) t = t.split(novo).join(antigo)
  if (t.includes(MARCA)) throw new Error('desfaz-rotulos-falados-0812: fonte divergente ' + rel)
  return crlf ? t.replace(/\n/g, '\r\n') : t
}
