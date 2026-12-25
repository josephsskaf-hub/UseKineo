// VOZ-NO-DESENHO-2512 [CEO 25/12: quem procura desenho entra por /create/cartoon, e ali não havia como escolher a fala] — o desenho em que o personagem fala, pedido na tela Cartoons.
// O pedido é o MESMO da tela Films com Cartoon + "Characters talk" (15 s, inglês, um personagem, look animated3d, voice_mode characters). O personagem nasce da ideia: a imagem do elenco
// não entra nesse caminho, e a tela não promete que é ele. O visitante passa pelo cadastro e volta em Films com a ideia, o desenho e a fala ligada, como quem começou lá.
import { filmSignup, type GuestFilmDraft } from '@/lib/create/publicEditor'
import { pedidoDoStudioSimples } from '@/lib/growth/studioSimples'

export const VOZ_DO_DESENHO_SEGUNDOS_2512 = 15
/** O exemplo segue em inglês em toda língua da tela: a fala sai em inglês e a ideia precisa estar em inglês. */
export const EXEMPLO_COM_FALA_2512 = 'A lazy cat explains why Mondays should be illegal'
export const LINHA_DA_FALA_2512 = '15 seconds · English · one character'

const rascunho = (texto: string): GuestFilmDraft => ({
  text: texto, duration: VOZ_DO_DESENHO_SEGUNDOS_2512, aspect: '9:16', language: 'en', verbatim: false, engine: 'seedance', look: 'animated3d',
  // `dialogue` é o que o Films guarda de antes da fala: com ele, a volta do cadastro abre com a fala ligada, e "undo" lá volta ao narrador.
  dialogue: { look: 'animated3d', engine: 'seedance', duration: VOZ_DO_DESENHO_SEGUNDOS_2512, aspect: '9:16', language: 'auto' },
})

/** Para onde o Gerar leva. Lança quando o navegador bloqueia o rascunho do visitante. */
export function pedidoComFala2512(ideia: string, visitante: boolean): string {
  const texto = ideia.trim()
  if (visitante) return filmSignup(rascunho(texto))
  // O mesmo recado que o Films deixa para a tela seguinte começar sozinha.
  try { sessionStorage.removeItem('kineo:studio:estrela:v1'); sessionStorage.setItem('kineo:studio:go:v1', JSON.stringify({ t: Date.now(), engine: 'seedance', prompt: texto, language: 'en' })) } catch { /* sem armazenamento, o endereço basta */ }
  return pedidoDoStudioSimples({ motor: 'seedance', texto, duracao: VOZ_DO_DESENHO_SEGUNDOS_2512, formato: '9:16', lingua: 'en', palavraPorPalavra: false, campanha: 'cartoon_voice', look: 'animated3d', publicFilm: true, voiceMode: 'characters' })
}
