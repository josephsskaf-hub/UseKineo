// O aviso de 30/12 usa a chave de leitura e só o quadro e o link para o filme.
// Sem chave, a montagem de 24/12 preserva o botão e os blocos dos assinantes.
//
// 'off' = os e-mails de hoje, byte a byte · 'internal' = só as contas da casa · 'all' = clientes. Ligado para todos em 24/12 com o sim do dono.
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { emailFilmeHref, videoIdValido } from '@/lib/growth/emailFilmePronto'
import { nomeDoFilme } from '@/lib/library/filmName2312'

export type EmailFilme2412Modo = 'off' | 'internal' | 'all'
export const EMAIL_FILME_2412_MODO: EmailFilme2412Modo = 'all'
export const EMAIL_FILME_2412_VERSAO = 'email_filme_2412_v1'
export const VOLTA_EMAIL_3012 = 'volta_pelo_email_3012_v1'
/** Para onde o botão leva, sempre pela rota que conta o clique: 'library' = /library?v=<id>; null = a revelação de hoje. */
export const EMAIL_FILME_2412_DESTINO: 'library' | null = 'library'

export function emailFilme2412Ligado(email: string | null | undefined, modo: EmailFilme2412Modo = EMAIL_FILME_2412_MODO): boolean {
  return modo === 'all' || (modo === 'internal' && contaDaCasaExata(email))
}

// AVISO-CURTO-2712 — o aviso só com o filme: o quadro, o nome e o botão. Ensaio na conta da casa: antes de valer para cliente, o pacote de
// postagem precisa de um lugar na tela do filme. 'off' = o e-mail com os blocos, como antes.
export const AVISO_CURTO_2712: EmailFilme2412Modo = 'internal'
export const AVISO_CURTO_2712_VERSAO = 'aviso_curto_2712_v1'
/** Quem assina segue com o próximo episódio e o saldo no e-mail; a conta da casa entra no ensaio mesmo assinando. */
export function avisoCurto2712Ligado(email: string | null | undefined, assinante: boolean, modo: EmailFilme2412Modo = AVISO_CURTO_2712): boolean {
  if (!emailFilme2412Ligado(email)) return false
  return modo === 'internal' ? contaDaCasaExata(email) : modo === 'all' && !assinante
}
const CONVITE_CURTO = 'Something off in this film? Just reply to this email and tell us.'

const html = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
const endereco = (raw: string | null | undefined) => (raw && /^https:\/\/[^\s"'<>]+$/.test(raw) ? raw : null)

export type EmailFilme2412 = { subject: string; html: string; text: string }

/** O e-mail de hoje, já montado, sem o topo: tudo o que vem depois do botão, sem copiar nenhum bloco. */
export function depoisDoBotaoDeHoje(htmlDeHoje: string, linhaDoArquivo: string): string | null {
  const marca = `</a>${linhaDoArquivo}`
  const i = htmlDeHoje.indexOf(marca), fim = htmlDeHoje.lastIndexOf('</div>')
  return i < 0 || fim < i ? null : htmlDeHoje.slice(i + marca.length, fim)
}

/** null = sem filme para abrir: quem chama manda o e-mail de hoje. */
export function emailFilme2412(input: {
  cleanRender?: string
  appUrl: string
  videoId: string | null | undefined
  title: string | null | undefined
  topic?: string | null
  /** Um quadro do filme (videos.thumbnail_url). Sem ele, o e-mail sai sem imagem, nunca com uma quebrada. */
  frameUrl?: string | null
  /** O arquivo, na linha de baixo. */
  rawUrl?: string | null
  /** Os blocos de hoje, prontos, na ordem de hoje. null = não deu para separar: vai o e-mail de hoje. */
  depois: string | null
  depoisTexto?: string
  /** AVISO-CURTO-2712 — no lugar dos blocos de hoje, uma linha para responder. `rodape`: o que a lei pede em quem envia pelo cron. */
  curto?: boolean
  rodape?: string
  /** Só no aviso transacional de quem não assina. A assinatura é feita no servidor. */
  chave?: string | null
}): EmailFilme2412 | null {
  if (!videoIdValido(input.videoId) || (input.depois === null && !input.curto && !input.chave)) return null
  // O mesmo nome que a pessoa vê na Library. Vazio = o filme não tem nome de verdade, e nada é inventado.
  const nome = nomeDoFilme({ title: input.title ?? '', topic: input.topic }).replace(/\s+/g, ' ').trim()
  const href = input.cleanRender
    ? input.appUrl + '/api/compose/copia-limpa?download=1&render_id=' + encodeURIComponent(input.cleanRender)
    : emailFilmeHref(input.appUrl, input.videoId, null, EMAIL_FILME_2412_DESTINO)
  const quadro = endereco(input.frameUrl)
  const arquivo = endereco(input.rawUrl)
  const titulo = nome || 'Your film'
  const subject = nome ? `Your film is ready: ${nome}` : 'Your film is ready to watch'
  if (input.chave) {
    const watch = href + '&k=' + encodeURIComponent(input.chave)
    const sentence = 'We finished your film and it’s ready to watch.'
    const link = html(watch)
    return {
      subject,
      text: `${sentence}\n\nWatch your film: ${watch}\n\n${CONVITE_CURTO}\n\nKineo`,
      html: `<p>${sentence}</p>
<p><a href="${link}">Watch your film</a></p>${quadro ? `
<p><a href="${link}"><img src="${html(quadro)}" width="144" alt="A frame from your film" style="max-width:100%;height:auto"></a></p>` : ''}
<p>${CONVITE_CURTO}</p>
<p>Kineo</p>`,
    }
  }
  return {
    subject,
    text: `${nome ? `Your film is ready: ${nome}` : 'Your film is ready.'}\n\nWatch your film: ${href}\n${arquivo ? `Download the file: ${arquivo}\n` : ''}${input.curto ? `\n${CONVITE_CURTO}\n` : input.depoisTexto ?? ''}`,
    html: `
<div style="background:#050607;padding:28px 16px;">
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#eef1f3;line-height:1.5;">
    <p style="margin:0 0 20px;font-size:18px;font-weight:700;color:#eef1f3;">Kineo</p>${quadro ? `
    <a href="${html(href)}" style="display:block;text-decoration:none;"><img src="${html(quadro)}" alt="${html(titulo)}" width="230" style="display:block;width:230px;max-width:100%;height:auto;border:0;border-radius:18px;background:#14181b;color:#eef1f3;font-size:15px;"></a>` : ''}
    <p style="margin:22px 0 4px;font-size:15px;color:#f5b46a;">Your film is ready</p>
    <h1 dir="auto" style="margin:0 0 20px;font-size:28px;line-height:1.15;font-weight:700;color:#eef1f3;">${html(titulo)}</h1>
    <a href="${html(href)}" style="display:inline-block;background:#f5b46a;color:#14100a;text-decoration:none;padding:15px 30px;border-radius:999px;font-size:17px;font-weight:700;">Watch your film</a>${arquivo ? `
    <p style="margin:14px 0 0;font-size:14px;color:#9aa3a9;">or <a href="${html(arquivo)}" style="color:#cfd5d9;">download the file</a></p>` : ''}
    <div style="margin-top:26px;">${input.curto ? `<p style="margin:0;font-size:14px;color:#9aa3a9;">${CONVITE_CURTO}</p>${input.rodape ?? ''}` : input.depois}</div>
  </div>
</div>`,
  }
}

/** O id que o Resend devolve no envio: com ele a entrega, a abertura e a devolução podem ser consultadas depois. Nunca lança. */
export async function idDoEnvio(res: Response | null | undefined): Promise<string | null> {
  try {
    const corpo = await res?.clone().json() as { id?: unknown } | undefined
    return typeof corpo?.id === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(corpo.id) ? corpo.id : null
  } catch {
    return null
  }
}
