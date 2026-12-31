// KINEO-DESENHO-FALA-PUBLICO-2412 [dono 24/12: "Pode abrir"] — o desenho que fala, para todos. Para falar, o personagem precisa da FOLHA dele no motor, e a chave da
// folha (DESENHO_FICHA_ROTA_0312) continua só da casa. Aqui a folha abre ao cliente SÓ no filme que vai sair falado; o desenho narrado segue como era.
// Puro: sem rede, sem banco.
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import type { ModoDesenhoFichaRota0312 } from '@/lib/cinematic/desenhoFichaRota0312'
import { admitirReferenciaComDesenho0312, type MotivoClienteSemReferencia2411 } from '@/lib/cinematic/referenciaUnica2411'
import { elencoDoDialogo2412, type MotivoDoFilmeFalado2412, type SecaoFalada2412 } from '@/lib/cinematic/dialogoVira2412'
import { semFilhote2512 } from '@/lib/cinematic/quemFala2512'

/** O modo da folha NESTE filme: elenco falado admitido, desenho com a chave da fala e fora do desenho infantil = aberta. Senão, o de sempre. */
export const modoDaFolhaFalada2412 = (modo: ModoDesenhoFichaRota0312, a: { falantes: readonly unknown[] | null | undefined; bicho: boolean; infantil: boolean; dupla?: boolean }): ModoDesenhoFichaRota0312 =>
  (a.falantes?.length === 1 && a.bicho && !a.infantil || (a.dupla && a.falantes?.length === 2 && a.bicho && !a.infantil)) ? 'public' : modo

/** A régua que decide a folha DEPOIS da cobrança, lida antes dela sobre a ficha de quem fala, como se a folha tivesse saído. null = passa. */
export function recusaDaFolha2412(elenco: readonly FichaDePersonagem[], textoDoFilme: string, estilizado: boolean, dupla = false): MotivoClienteSemReferencia2411 | null {
  const retrato = { characters: elenco.map((f) => ({ ...f })), characterReferences: elenco.map((f, i) => ({ nome: f.nome, url: dupla ? `https://folha.invalid/prevista-${i}.png` : 'https://folha.invalid/prevista.png' })), approvedStills: [] }
  const r = admitirReferenciaComDesenho0312('public_humano', null, retrato as unknown as Parameters<typeof admitirReferenciaComDesenho0312>[2], { estilizado, dupla, textoDoFilme: !dupla && elenco.every((f) => f.tipo !== 'humano') ? semFilhote2512(textoDoFilme) : textoDoFilme /* gente: o texto cru */ })
  return r === null ? 'sem_referencia' : 'motivo' in r ? r.motivo : null
}
/** Bicho ou objeto falando em filme que não é desenho: para o cliente a pergunta diz isso, e não "descreva a pessoa". */
export function bichoForaDoDesenho2412(secoes: readonly SecaoFalada2412[], textoDoFilme: string): boolean {
  const r = elencoDoDialogo2412(secoes, textoDoFilme, { estilizado: false })
  return 'elenco' in r && r.elenco.some((f) => f.tipo !== 'humano')
}
/** A mesma recusa nas palavras da pergunta de antes da cobrança. */
export const motivoDaFolha2412 = (m: MotivoClienteSemReferencia2411): MotivoDoFilmeFalado2412 => (m === 'duas_figura_conhecida' || m === 'figura_conhecida' ? 'conhecida' : m === 'duas_menor' || m === 'desenho_menor' ? 'menor' : m === 'mais_de_um' || m === 'mais_de_um_humano' ? 'muitos' : 'sem_descricao')

/** O filme da casa visto como CLIENTE: só na conta do ensaio e só no motor padrão. Falado, só 15 s com dry_run; narrado, também gravando de verdade
 *  (KINEO-TESTE-FIEL-2512): sem isto o filme de teste liga dezenas de chaves que o cliente não tem, e a nota dele não diz nada. O e-mail neutro não está em lista nenhuma. */
export const EMAIL_DO_ENSAIO_2412 = 'cliente@ensaio.invalid'
export function ensaioComoCliente2412(corpo: unknown, contaDoEnsaio: boolean): boolean {
  const b = (corpo ?? {}) as Record<string, unknown>
  const narrado = b.voice_mode === undefined || b.voice_mode === 'narrator'
  if (!contaDoEnsaio || b.como_cliente !== true || b.engine !== 'seedance') return false
  if (!narrado) return b.voice_mode === 'characters' && b.duration === 15 && b.dry_run === true
  return typeof b.duration === 'number' && [15, 30, 35, 45, 60, 90].includes(b.duration) &&
    (b.dry_run === undefined || typeof b.dry_run === 'boolean')
}
