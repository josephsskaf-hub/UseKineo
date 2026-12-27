// PARTE-DO-AUTOR-2612 — cada prova escolhe o estado das duas chaves e vale seja qual for o do repositório ('internal' até a CEO ver um filme; depois 'public').
const ARQUIVO = 'lib/cinematic/parteDoAutor2612.ts'
export const comParteDoAutor2612 = (modo, olhar = modo) => (rel, texto) => {
  if (rel.replace(/\\/g, '/') !== ARQUIVO) return texto
  const novo = texto.replace(/(PARTE_DO_AUTOR_2612: ModoParteDoAutor2612 = )'\w+'/, `$1'${modo}'`).replace(/(SEGUNDO_OLHAR_2612: ModoParteDoAutor2612 \| 'ultima' = )'\w+'/, `$1'${olhar}'`)
  if (!novo.includes(`PARTE_DO_AUTOR_2612: ModoParteDoAutor2612 = '${modo}'`) || !novo.includes(`SEGUNDO_OLHAR_2612: ModoParteDoAutor2612 | 'ultima' = '${olhar}'`)) throw new Error('as chaves da PARTE-DO-AUTOR-2612 mudaram de forma')
  return novo
}
