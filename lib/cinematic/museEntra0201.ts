import { pareceMenor2511, semMedidaDeEstilo2412, textoDizMenor2511 } from './referenciaUnica2411'
import type { Motor0201 } from './nomeMotor0201'

export function motivoSemMuse0201(p: {
  motor: Motor0201; segundos: number; pedido: Record<string, unknown>
  fala: boolean; infantil: boolean; hd: boolean; serie: boolean; completar: boolean; foto: boolean
  textos: unknown[]; elenco: readonly { nome?: unknown; nucleo?: unknown; canonica?: unknown }[]
}) {
  const b = p.pedido
  if (p.segundos !== 15) return 'duracao'
  if (p.fala || b.voice_mode === 'characters') return 'falado'
  if (b.own_voiceover === true || b.use_cloned_voice === true) return 'voz_propria'
  if (p.infantil) return 'infantil'
  if (p.completar) return 'completar'
  if (p.serie || b.series_parent_video_id || b.series_text_parent || b.series_parent || b.returning) return 'serie'
  if (p.hd) return '1080p'
  if (p.foto || b.characterId) return 'foto_cliente'
  // Em inglês, "just once" expressa frequência. Em espanhol, "once" também é idade.
  const idade = (t: unknown) => textoDizMenor2511(b.language === 'en' && typeof t === 'string'
    ? t.replace(/\bjust once(?=\s+and\b|[,.!?]|$)/gi, 'a single time') : t)
  if (p.textos.some(idade) || p.elenco.some(c => pareceMenor2511(semMedidaDeEstilo2412(c)))) return 'menor'
  if (p.motor !== 'muse2') return b.motor_0201 ? 'escolha' : 'padrao'
  return null
}

export type MotivoSemMuse0201 = NonNullable<ReturnType<typeof motivoSemMuse0201>> |
  'sem_abertura' | 'reprovada' | 'teto' | 'sem_envio' | 'recusa_conteudo' | 'falha' | 'prazo'
