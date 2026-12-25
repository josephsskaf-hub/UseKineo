// KINEO-DESENHO-FALA-PUBLICO-2412 [dono 24/12: "Pode abrir"] — o desenho que fala, para todos. Para falar, o personagem precisa da FOLHA dele no motor, e a chave da
// folha (DESENHO_FICHA_ROTA_0312) continua só da casa. Aqui a folha abre ao cliente SÓ no filme que vai sair falado; o desenho narrado segue como era.
// Puro: sem rede, sem banco.
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import type { ModoDesenhoFichaRota0312 } from '@/lib/cinematic/desenhoFichaRota0312'
import { admitirReferenciaComDesenho0312, type MotivoClienteSemReferencia2411 } from '@/lib/cinematic/referenciaUnica2411'
import { elencoDoDialogo2412, formasDaIdeia2412, type MotivoDoFilmeFalado2412, type SecaoFalada2412 } from '@/lib/cinematic/dialogoVira2412'
import { filhoteNaIdeia2412 } from '@/lib/cinematic/bichoFala2412'
import { criaNoFilme2412 } from '@/lib/cinematic/conhecidoNoDesenho2412'

/** O modo da folha NESTE filme: elenco falado admitido, desenho com a chave da fala e fora do desenho infantil = aberta. Senão, o de sempre. */
export const modoDaFolhaFalada2412 = (modo: ModoDesenhoFichaRota0312, a: { falantes: readonly unknown[] | null | undefined; bicho: boolean; infantil: boolean }): ModoDesenhoFichaRota0312 =>
  a.falantes?.length === 1 && a.bicho && !a.infantil ? 'public' : modo

/** A régua que decide a folha DEPOIS da cobrança, lida antes dela sobre a ficha de quem fala, como se a folha tivesse saído. null = passa. Só para UM falante. */
export function recusaDaFolha2412(elenco: readonly FichaDePersonagem[], textoDoFilme: string, estilizado: boolean): MotivoClienteSemReferencia2411 | null {
  const retrato = { characters: elenco.map((f) => ({ ...f })), characterReferences: elenco.map((f) => ({ nome: f.nome, url: 'https://folha.invalid/prevista.png' })), approvedStills: [] }
  const r = admitirReferenciaComDesenho0312('public_humano', null, retrato as unknown as Parameters<typeof admitirReferenciaComDesenho0312>[2], { estilizado, textoDoFilme })
  return r === null ? 'sem_referencia' : 'motivo' in r ? r.motivo : null
}
/** Um filhote no filme ("an otter pup", "a baby otter", "a puppy and a shell"), na ideia OU no roteiro, mesmo que a ficha diga adulto. `textos` = todos os textos do
 *  pedido, sempre todos: ler um só deixava passar o filhote escrito no outro. Linha a linha, para o fim de uma não colar no começo da outra. */
export const filhoteNoPedido2412 = (elenco: readonly FichaDePersonagem[], textos: readonly string[]): boolean => {
  const linhas = textos.flatMap((x) => formasDaIdeia2412(x)).flatMap((x) => x.split(/\n+/)).filter((x) => x.trim())
  return linhas.some(criaNoFilme2412) || elenco.some((f) => f.tipo !== 'humano' && linhas.some((t) => {
    const perto = [...t.matchAll(new RegExp('(?:[\\p{L}-]+\\s+){0,2}(?<![\\p{L}])' + f.nucleo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}])', 'giu'))].map((m) => m[0])
    return perto.some((trecho) => filhoteNaIdeia2412(t, trecho, f.nucleo))
  }))
}
/** Bicho ou objeto falando em filme que não é desenho: para o cliente a pergunta diz isso, e não "descreva a pessoa". */
export function bichoForaDoDesenho2412(secoes: readonly SecaoFalada2412[], textoDoFilme: string): boolean {
  const r = elencoDoDialogo2412(secoes, textoDoFilme, { estilizado: false })
  return 'elenco' in r && r.elenco.some((f) => f.tipo !== 'humano')
}
/** A mesma recusa nas palavras da pergunta de antes da cobrança. */
export const motivoDaFolha2412 = (m: MotivoClienteSemReferencia2411): MotivoDoFilmeFalado2412 => (m === 'figura_conhecida' ? 'conhecida' : m === 'desenho_menor' ? 'menor' : m === 'mais_de_um' || m === 'mais_de_um_humano' ? 'muitos' : 'sem_descricao')

/** O ensaio da casa visto como CLIENTE: só com dry_run, só na conta do ensaio e só no filme falado de 15 s. O e-mail neutro não está em lista nenhuma. */
export const EMAIL_DO_ENSAIO_2412 = 'cliente@ensaio.invalid'
export function ensaioComoCliente2412(corpo: unknown, contaDoEnsaio: boolean): boolean {
  const b = (corpo ?? {}) as Record<string, unknown>
  return contaDoEnsaio && b.dry_run === true && b.como_cliente === true && b.engine === 'seedance' && b.duration === 15 && b.voice_mode === 'characters'
}
