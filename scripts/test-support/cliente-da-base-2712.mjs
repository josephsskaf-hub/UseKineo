// KINEO-FOTO-COM-FICHA-2612 — o texto e o tipo que o cliente recebia ANTES desta entrega, nos três lugares em que ela mexe no texto: a ficha travada, a folha e o plano. As saídas em cliente-da-base-2712.json foram gravadas
// rodando estes mesmos casos na main d91758aed. Enquanto a chave 'texto' não abre, o cliente tem de receber exatamente isto. Histórias inventadas. Só para teste.
import { readFileSync } from 'node:fs'
const L = 'lib/cinematic/', F = (nome, d, tipo, nucleo, x = {}) => ({ nome, nucleo: nucleo ?? nome.replace(/^the /, ''), tipo, canonica: `${nome}, ${d}`, origem: 'autor', protagonista: true, genero: null, ...x })
const REAL = { look: 'photoreal', lookPhrase: 'photorealistic, ultra-detailed' }, TRES = { look: 'animated3d', lookPhrase: 'stylized 3D animated film look, soft rounded shapes, bright saturated colors, not photorealistic' }
const BEBE = F('the baby', 'a newborn baby', 'animal'), ROSA = F('Rosa', 'a woman in her thirties', 'humano', 'Rosa', { genero: 'woman' })
const ELENCOS = [[BEBE], [BEBE, ROSA], [F('the stickman', 'a stickman', 'animal'), ROSA], [F('the skeleton', 'a skeleton made of glass', 'animal')], [F('Rex', 'a German shepherd with a black collar', 'animal', 'dog')]]
const ESTRELAS = ['a small golden star', 'an anthropomorphic star with long arms', 'a star with a sleepy face', 'exactly as the author wrote: "estrella sin rostro"', 'a star with a human body', 'a faceless star that haunts a village', 'a star with a smiling face and two arms']
const RUTH = F('Ruth', 'a tall woman with short silver hair', 'humano', 'Ruth', { genero: 'woman' }), ROSE = F('Dr. Rose', 'a young man with a red beard', 'humano', 'Dr. Rose', { genero: 'man', protagonista: false }), id = (x) => ` Identity: ${x.canonica}.`
const R = ' Ruth (the person in the first reference image) clearly visible in the foreground.', D = ' Dr. Rose (the person in the second reference image) clearly visible in the foreground.', DOIS = ' Both Ruth (the person in the first reference image) and Dr. Rose (the person in the second reference image) clearly visible together in the foreground performing the action.'
const PLANOS = ['A heavy steel door in the dark.' + id(RUTH) + R + ' Mouth closed, no speaking.', 'Ruth opens a steel door.' + id(RUTH) + R, 'An old clock on a wall.' + DOIS, 'Dr. Rose reads a letter.' + id(RUTH) + DOIS, 'Hands open a drawer.' + R, 'Hands open a drawer.' + id(ROSE) + D, 'Two people dance in the rain.' + DOIS, 'An empty street at night.' + R]
export const CASOS = [
  ...[REAL, TRES].flatMap((look) => ELENCOS.map((elenco) => ['ficha', elenco, look])),
  ...[REAL, TRES].flatMap((look) => [...ESTRELAS.map((d) => F('Lumi', d, 'criatura', 'star')), F('the moon', 'a pale moon in a horror story', 'criatura', 'moon')].map((f) => ['folha', f, look])),
  ...PLANOS.map((p) => ['bloco', `HEAD. REFERENCES: the first reference image shows Ruth.\n0-4 s (shot 1, hard cut): ${p}`, [RUTH, ROSE]]), ...PLANOS.map((p) => ['foto', p, [RUTH, ROSE]]),
]
/** `casa`: a mesma coisa como a conta da casa recebe. */
export function saida2712(load, [o, a, b], casa = false) {
  const texto = casa ? [undefined, true] : [], x = o === 'ficha' ? load(L + 'elencoTrava.ts').travarEstiloDoElenco(a, b, '', ...(casa ? [true] : [])).elenco.map((f) => [f.nome, f.tipo, f.canonica])
    : o === 'folha' ? load(L + 'folhaDePersonagem.ts').promptDaFolha(a, b, false, ...(casa ? [{ historia: '' }] : []))
      : o === 'bloco' ? load(L + 'planoFiel2612.ts').blocoFiel2612(a, b, ...(casa ? [undefined, false, true] : [])) : load(L + 'planoFiel2612.ts').fotoFiel2612(a, b, ...texto)
  return JSON.parse(JSON.stringify(x))
}
export const daBase2712 = () => JSON.parse(readFileSync(new URL('./cliente-da-base-2712.json', import.meta.url), 'utf8'))
