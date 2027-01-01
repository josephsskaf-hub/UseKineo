import type { FichaDePersonagem } from './folhaDePersonagem'
import type { FolhaConferida2612 } from './fotosQueCombinam2612'
import { generoPeloNome } from './fichaSemContradicao2412'
import { esperadoDoTexto2612 } from './figurasDaFoto2612'
import { descricaoParaOJuiz, julgarAFolha, lerAFolha, type ModoFormaDaFolha2511 } from './juizDaFolha2411'

export const FICHA_BICHO_FOTO_0101: 'off' | 'internal' | 'public' = 'internal'
export const fotoDeBicho0101 = (casa: boolean, modo: typeof FICHA_BICHO_FOTO_0101 = FICHA_BICHO_FOTO_0101) =>
  modo === 'public' || (modo === 'internal' && casa)

// A abertura do roteirista traz o sujeito literal, sem o prefixo das fichas de elenco.
export async function conferirBicho0101(ficha: FichaDePersonagem, url: string, foto: boolean,
  lookPhrase: string, forma: ModoFormaDaFolha2511, gerar: (instrucao: string) => Promise<string | null>,
  ler = lerAFolha): Promise<FolhaConferida2612> {
  const esperado = esperadoDoTexto2612(ficha, generoPeloNome(ficha.nome))
  const descricaoBicho = ficha.tipo === 'humano' ? undefined :
    descricaoParaOJuiz(ficha) || (ficha.origem === 'autor' ? ficha.canonica.split(';')[0] : '')
  const j = await julgarAFolha({ ficha, url, filmeFotorreal: foto, lookPhrase, esperado, forma, descricaoBicho }, {
    gerar,
    ler: async (texto, imagem) => {
      const r = await ler(texto, imagem, { forma, quem: 'tambem' })
      const l = r.leitura
      if (!l || !l.quem?.ser || l.quem.ser === 'other' || l.meio === 'other') return { ...r, leitura: null }
      return r
    },
  })
  const serve = !!j.url && j.leitura?.personagens === 1 && (!foto || j.leitura.meio === 'photo_or_realistic_render')
  if (!serve) j.relato.serve = false
  return { nome: ficha.nome, lida: url, url: j.url ?? url, ficha: null, eixos: [], relato: j.relato,
    serve, tirar: !serve && (foto || (ficha.tipo !== 'humano' && j.relato.tracos !== 'sem_leitura')), quem: j.leitura?.quem ?? null }
}
