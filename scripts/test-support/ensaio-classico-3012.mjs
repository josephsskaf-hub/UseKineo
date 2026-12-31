// O relatório pode ter preparação dentro do if. Exija a conta de ensaio,
// o relatório no mesmo bloco e o vetor de cenas que também alimenta os stills.
export function inicioEnsaioClassico(rota) {
  const bloco = /^    if \(body\.dry_run === true && \(contaDaCasaNoEnsaio2412 \|\| isDryRunAccount\(user\.email\)\)\) \{\r?\n([\s\S]*?)^    \}/m.exec(rota)
  if (!bloco || !/^      const classicReport = classicDryRunReport\(\{\s*scenes: scenes\.map\(\(s, i\) => \(\{ voiceover: s\.voiceover, prompt: classicScenePrompts\[i\] \}\)\),/m.test(bloco[1])) return -1
  return bloco.index
}
