import type { Ambiente3112 } from './cameraAmbiente3112'

type Tempo = { ref: number; gesto: string; acao: string; texto: string; segundos: number }

export function coreografia0101(nomes: string[], voz: string, fixos: { place: string; stays: string[] }, detalhes: Ambiente3112 | undefined, tempos: Tempo[]) {
  const fichas = new Map<string, string>()
  const acoes = tempos.map(({ acao }) => {
    const partes = acao.replace(/, (?:[23]D )?animated film$/i, '').split(', ')
    while (partes.length >= 3 && nomes.includes(partes[0]) && /^(?:an?|the) /i.test(partes[1])) {
      const [nome, ficha] = partes.splice(0, 2)
      if (!fichas.has(nome)) fichas.set(nome, ficha)
    }
    if (partes.length > 1 && /^(?:in|on|at|by|near|beside|behind|under|inside|outside|next to|along) /i.test(partes.at(-1)!)) partes.pop()
    return partes.join(', ').replace(/ holding (.+?) and ([a-z]+s .+)$/, ' $2 while holding $1').replace(/ while [^,]+ watches$/, '')
  })
  const a = nomes[tempos[0].ref], b = nomes[1 - tempos[0].ref]
  const juntos = acoes[0].includes(b) || tempos[0].acao.includes(' and ' + b) || tempos[1].ref === tempos[0].ref
  const camera = [
    'The camera glides backward just ahead of ' + (juntos ? 'both characters' : a),
    juntos ? 'The camera sweeps sideways toward ' + nomes[tempos[1].ref] : 'The camera swings to the side and reveals ' + b,
    'The camera pulls back and tracks both in frame',
    'The camera keeps moving in a slow arc around both, full bodies in frame',
  ]
  const refs = nomes.map((nome, i) => 'The ' + (i ? 'second' : 'first') + ' reference image shows ' + nome + (fichas.has(nome) ? ', ' + fichas.get(nome) : '') + '.').join(' ')
  const local = [...new Set([fixos.place || 'one setting throughout', ...fixos.stays, detalhes?.corner, detalhes?.life, detalhes?.insert].filter(Boolean))].join(', ')
  const estilo = tempos.some(t => /2D animated film/i.test(t.acao)) ? '2D' : '3D'
  const noAr = /\b(?:fl(?:y|ies|ying|ew|own|ight)|soar\w*|glid(?:es?|ing)|hover\w*|airborne|take[sd]? off|tak(?:ing|en) off|fall\w*|fell|drop\w*|throw\w*|threw|toss\w*|jump\w*|leap\w*|hop(?:s|ped|ping)?|spring\w*|bounc\w*|launch\w*|flap\w*|balloons?|paper (?:air)?planes?)\b/i
  const apoio = [local, ...acoes, ...tempos.map(t => t.gesto)].some(t => noAr.test(t))
    ? 'Keep other objects supported.' : 'Every object rests on a surface, in a grip or in the water; nothing hovers in the air.'
  const cabeca = '15-second vertical 9:16 ' + estilo + ' animated film. ONE continuous moving shot, no cuts. Synchronized spoken dialogue in English. ' +
    'REFERENCES: ' + refs + ' There is only ONE ' + a + ' and only ONE ' + b + ' in the whole film. ' +
    'PLACE: ' + local + '. Place, light and furniture never change. ' + apoio + ' ' +
    'VOICES: ' + voz + ' RULES: Only the quoted lines are spoken, once each, by the character named. Only the speaker’s mouth moves. No narrator, subtitles, letters, numbers or signs. ' +
    'ACTION AND CAMERA, all in one take, with big physical movement in every second:'
  let fim = 0
  return [cabeca, ...tempos.map(({ ref, segundos, texto, gesto }, k) => {
    const inicio = fim
    fim += segundos
    const ouve = nomes[1 - ref]
    const reacao = ouve + ' ' + gesto + (k === 3 ? ' with a bold whole-body movement' : '')
    return inicio + '-' + fim + ' s: ' + acoes[k] + '. ' + camera[k] + '. ' + nomes[ref] + ' says: "' + texto + '" ' +
      (k === 3 ? 'The last word ends at 14 seconds. Only after the last word, ' + reacao + ', both still in frame.'
        : !k && !juntos ? 'As the camera turns, reveal this reaction: ' + reacao + '.' : reacao + '.')
  })].join('\n')
}
