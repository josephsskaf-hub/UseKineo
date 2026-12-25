// SEGUNDO-FILME-2512 — quem compra é quem tenta o segundo filme (60 dias, países compradores: 7 de 59 pagaram; dos outros 202, ninguém). Ao tentar, essa pessoa caía
// numa janela antiga por cima do estúdio, com outra conta de filmes e sem a ideia dela. Agora vai à página de planos, com a ideia no topo. Preço, plano, cobrança e a
// volta depois de pagar são os de sempre: o rascunho já era guardado, e a tela de sucesso já o devolve com "Start my film". Módulo puro.
import type { MenuLanguage } from '@/lib/ui/interfaceLanguage'
import { readCardEntryDraft } from '@/lib/growth/cardEntryResumeDraft'
import { ideiaDoCartao } from '@/lib/growth/paywallFilmePrimeiro'
import { TAMANHOS_DO_FILME, type TamanhoDoFilme } from '@/lib/contaDeFilmes'

export type ModoSegundoFilme2512 = 'off' | 'public'
/** 'off' = a janela de antes, byte a byte. */
export const SEGUNDO_FILME_2512: ModoSegundoFilme2512 = 'public'
export const SEGUNDO_FILME_EVENTO = 'second_film_plans_opened'
export const SEGUNDO_FILME_HREF = '/pricing?from=next_film&intent_campaign=second_film_2512'

/** Só a conta que nunca pagou, já viu um filme pronto e ficou sem crédito para o próximo. Sem prova de qualquer uma das três coisas, vale a janela de antes. */
export function vaiAosPlanos2512(a: { filmesEntregues: number | null; nuncaPagou: boolean; pagante: boolean; motivo: string; ideia: string }, modo: ModoSegundoFilme2512 = SEGUNDO_FILME_2512): boolean {
  return modo === 'public' && a.nuncaPagou && !a.pagante && (a.filmesEntregues ?? 0) >= 1
    && (a.motivo === 'credits' || a.motivo.startsWith('trial_')) && ideiaDoCartao(a.ideia) !== null
}

export interface ProximoFilme { ideia: string; tamanho: TamanhoDoFilme | null }
/** A ideia guardada pelo estúdio nesta aba, já curta, e o tamanho pedido na régua da página. null = nada a mostrar. */
export function lerProximoFilme2512(busca: string, guardado: string | null, agora: number, dono: string | null): ProximoFilme | null {
  if (new URLSearchParams(busca).get('from') !== 'next_film') return null
  const r = readCardEntryDraft(guardado, agora, dono)
  const ideia = r?.fresh ? ideiaDoCartao(r.prompt.replace(/\[[^\]]*\]/g, ' ').replace(/(?:^|\s)[A-Z][A-Z0-9 ]{2,24}:\s/g, ' '), 150) : null
  if (!r || !ideia) return null
  const s = r.duration
  return { ideia, tamanho: s === null ? null : [...TAMANHOS_DO_FILME].reverse().find((t) => s >= t) ?? TAMANHOS_DO_FILME[0] }
}

export interface ProximoFilmeCopy { label: string; saved: string; edit: string }
const COPY: Partial<Record<MenuLanguage, ProximoFilmeCopy>> & { en: ProximoFilmeCopy } = {
  en: { label: 'Your next film', saved: 'Saved. Pick a plan and start it right after.', edit: 'Edit' },
  es: { label: 'Tu próxima película', saved: 'Guardada. Elige un plan y empiézala enseguida.', edit: 'Editar' },
  de: { label: 'Dein nächster Film', saved: 'Gespeichert. Wähle einen Tarif und starte ihn gleich danach.', edit: 'Bearbeiten' },
  fr: { label: 'Votre prochain film', saved: 'Enregistré. Choisissez une offre et lancez-le juste après.', edit: 'Modifier' },
  it: { label: 'Il tuo prossimo film', saved: 'Salvato. Scegli un piano e avvialo subito dopo.', edit: 'Modifica' },
  nl: { label: 'Je volgende film', saved: 'Bewaard. Kies een abonnement en start hem meteen daarna.', edit: 'Bewerken' },
  pl: { label: 'Twój następny film', saved: 'Zapisany. Wybierz plan i uruchom go zaraz potem.', edit: 'Edytuj' },
  ru: { label: 'Ваш следующий фильм', saved: 'Сохранён. Выберите план и запустите его сразу после оплаты.', edit: 'Изменить' },
  he: { label: 'הסרט הבא שלכם', saved: 'נשמר. בחרו תוכנית והתחילו אותו מיד אחר כך.', edit: 'עריכה' },
  pt: { label: 'Seu próximo filme', saved: 'Guardado. Escolha um plano e comece logo depois.', edit: 'Editar' },
}
export const proximoFilmeCopy = (lingua: MenuLanguage): ProximoFilmeCopy => COPY[lingua] ?? COPY.en
