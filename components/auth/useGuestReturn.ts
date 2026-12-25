'use client'
import { useEffect, useState } from 'react'
import { useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import { accountLocale, accountWords } from '@/lib/auth/accountWords'
import { editorReturn } from '@/lib/auth/editorReturn'
import { kidsCharacter } from '@/lib/kidsCartoon/kidsCartoon'
import { readCartoonReturn } from '@/lib/kidsCartoon/cartoonReturnDraft'
import { pendingHomeFilm, restoreFilm } from '@/lib/create/publicEditor'

/** `language` é o que fica guardado na conta (o hebraico só traduz a tela). `words` fala a língua da tela: seis moram na tabela do cadastro
 *  e as outras vêm do dicionário do site, pela frase em inglês. */
export function useAccountCopy() {
  const language = useInterfaceLanguage(), tela = useInterfaceLanguage('avisos'), t = useUiCopy()
  const daTabela = accountWords(tela), naTabela = accountLocale(tela) === tela
  const words: typeof daTabela = (chave) => naTabela ? daTabela(chave) : t(daTabela(chave))
  return { language, words }
}

export function useGuestReturn() {
  const [back, setBack] = useState<(NonNullable<ReturnType<typeof editorReturn>> & { cast: ReturnType<typeof kidsCharacter> }) | null>(null)
  useEffect(() => {
    function refresh() {
      const params = new URLSearchParams(window.location.search)
      const candidate = (!params.has('reason') || params.get('reason') === 'saved_creation') && params.getAll('redirect').length === 1
        ? editorReturn(params.get('redirect')) : null
      if (!candidate) return setBack(null)
      const key = candidate.draft
      const cartoon = candidate.cartoon ? readCartoonReturn(key, null) : null
      const found = candidate.cartoon ? cartoon : pendingHomeFilm(key) ?? restoreFilm(key)
      // Only use public catalog art, never URLs or markup from storage.
      setBack(found ? { ...candidate, cast: kidsCharacter(cartoon?.character) } : null)
    }
    refresh()
    window.addEventListener('pageshow', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.removeEventListener('pageshow', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return back
}
