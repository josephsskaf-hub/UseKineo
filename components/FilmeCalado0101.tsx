'use client'

import { useRef, useState } from 'react'
import type { MenuLanguage } from '@/lib/ui/interfaceLanguage'
import { decidir0101, leituraValida0101, type Leitura0101 } from '@/lib/cinematic/filmeCalado0101'

type Frases = [curto: string, legenda: string, longo: string, desfazer: string, gerar: string, normal: string]
const texto: Record<MenuLanguage, Frases> = {
  en: ['No narrator, no captions', 'No captions', 'No captions. Narration stays on for this length.', 'Undo', 'Generate film', 'Narrator and captions'],
  pt: ['Sem narrador, sem legendas', 'Sem legendas', 'Sem legendas. Nesta duração, a narração continua.', 'Desfazer', 'Gerar filme', 'Com narrador e legendas'],
  es: ['Sin narrador ni subtítulos', 'Sin subtítulos', 'Sin subtítulos. Para esta duración se mantiene la narración.', 'Deshacer', 'Generar película', 'Con narrador y subtítulos'],
  fr: ['Sans narration ni sous-titres', 'Sans sous-titres', 'Sans sous-titres. La narration reste pour cette durée.', 'Annuler', 'Créer le film', 'Avec narration et sous-titres'],
  de: ['Ohne Erzähler und Untertitel', 'Ohne Untertitel', 'Ohne Untertitel. Bei dieser Länge bleibt die Erzählstimme.', 'Rückgängig', 'Film erstellen', 'Mit Erzähler und Untertiteln'],
  it: ['Senza narratore né sottotitoli', 'Senza sottotitoli', 'Senza sottotitoli. Per questa durata resta la voce narrante.', 'Annulla', 'Crea film', 'Con narratore e sottotitoli'],
  nl: ['Geen verteller of ondertitels', 'Geen ondertitels', 'Geen ondertitels. Bij deze lengte blijft de verteller.', 'Ongedaan maken', 'Film maken', 'Met verteller en ondertitels'],
  pl: ['Bez narratora i napisów', 'Bez napisów', 'Bez napisów. Przy tej długości narracja zostaje.', 'Cofnij', 'Utwórz film', 'Z narratorem i napisami'],
  ru: ['Без диктора и субтитров', 'Без субтитров', 'Без субтитров. При такой длине озвучка остаётся.', 'Отменить', 'Создать фильм', 'С диктором и субтитрами'],
  uk: ['Без диктора й субтитрів', 'Без субтитрів', 'Без субтитрів. За такої тривалості озвучення залишається.', 'Скасувати', 'Створити фільм', 'З диктором і субтитрами'],
  tr: ['Anlatıcı ve altyazı yok', 'Altyazı yok', 'Altyazı yok. Bu sürede anlatım devam eder.', 'Geri al', 'Film oluştur', 'Anlatıcı ve altyazı var'],
  he: ['ללא קריינות וללא כתוביות', 'ללא כתוביות', 'ללא כתוביות. באורך הזה הקריינות נשארת.', 'ביטול', 'יצירת סרט', 'עם קריינות וכתוביות'],
  ar: ['بلا راوٍ ولا ترجمة', 'بلا ترجمة', 'بلا ترجمة. يبقى التعليق الصوتي لهذه المدة.', 'تراجع', 'إنشاء الفيلم', 'مع تعليق صوتي وترجمة'],
  ur: ['بغیر راوی اور سب ٹائٹلز کے', 'بغیر سب ٹائٹلز کے', 'سب ٹائٹلز نہیں ہوں گے۔ اس دورانیے میں راوی کی آواز رہے گی۔', 'واپس لیں', 'فلم بنائیں', 'راوی اور سب ٹائٹلز کے ساتھ'],
  hi: ['बिना कथावाचक और सबटाइटल के', 'बिना सबटाइटल के', 'बिना सबटाइटल के। इस अवधि में कथावाचन रहेगा।', 'पूर्ववत करें', 'फ़िल्म बनाएँ', 'कथावाचक और सबटाइटल के साथ'],
  id: ['Tanpa narator dan teks terjemahan', 'Tanpa teks terjemahan', 'Tanpa teks terjemahan. Narasi tetap ada untuk durasi ini.', 'Urungkan', 'Buat film', 'Dengan narator dan teks terjemahan'],
  vi: ['Không lời dẫn, không phụ đề', 'Không phụ đề', 'Không phụ đề. Thời lượng này vẫn có lời dẫn.', 'Hoàn tác', 'Tạo phim', 'Có lời dẫn và phụ đề'],
}

async function consultar(ideia: string, generationId: string, fechar = false) {
  const controle = new AbortController()
  const timer = setTimeout(() => controle.abort(), 4_000)
  try {
    const res = await fetch('/api/filme-calado', { method: 'POST', signal: controle.signal,
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ideia, generationId, ...(fechar && { fechar: true }) }) })
    if (res.status === 202 || res.status >= 500) return undefined
    return res.ok ? leituraValida0101(await res.json()) : null
  } catch { return undefined } finally { clearTimeout(timer) }
}

type Resposta = Leitura0101 | 'desfeito' | 'falha_leitura' | null
type Filme = { generationId: string; ideia: string; escolha: Promise<Resposta>; pendente: boolean }
type Revisao = { frase: string; concluir: (desfeito: boolean) => void }
export function useFilmeCalado0101(idioma: MenuLanguage) {
  const ultima = useRef<Filme | null>(null)
  const lendo = useRef(0)
  const [revisao, mostrar] = useState<Revisao | null>(null)
  const [desfeito, desfazer] = useState(false)
  const [, , , voltar, gerar, normal] = texto[idioma]
  // Da leitura até a escolha da pessoa, a tela não está parada: a saída automática do estúdio espera.
  async function confirmar(...args: Parameters<typeof perguntar>): Promise<Resposta> {
    lendo.current++
    try { return await perguntar(...args) } finally { lendo.current-- }
  }
  async function perguntar(filme: Filme, segundos: number, atual: () => boolean, fechar = false): Promise<Resposta> {
    const leitura = await consultar(filme.ideia, filme.generationId, fechar)
    filme.pendente = leitura === undefined
    if (!leitura) return 'falha_leitura'
    const d = decidir0101(leitura, segundos)
    if (!d || ultima.current !== filme || !atual()) return null
    const frases = texto[idioma]
    // A duração só segura o narrador. Quem não falou de legenda continua com ela.
    const frase = d.motivo !== 'duracao' ? frases[d.narration === 'none' ? 0 : 1]
      : d.captions === 'none' ? frases[2] : frases[2].replace(/^[^.।۔]+[.।۔]\s*/u, '')
    desfazer(false)
    return new Promise(resolve => mostrar({ frase, concluir: undo => {
      mostrar(null)
      resolve(undo ? 'desfeito' : leitura)
    } }))
  }
  function revisar(ideia: string, segundos: number, atual: () => boolean, generationId: string) {
    // A confirmação e as edições do roteiro continuam no mesmo filme.
    if (ultima.current?.generationId !== generationId) {
      const filme: Filme = { generationId, ideia, escolha: Promise.resolve(null), pendente: false }
      ultima.current = filme
      filme.escolha = confirmar(filme, segundos, atual)
    }
    return ultima.current.escolha
  }
  async function encerrar(generationId: string, segundos: number, atual: () => boolean) {
    const filme = ultima.current
    if (filme?.generationId !== generationId) return undefined
    if (filme.pendente) {
      // Sem nova chamada ao modelo. Recupera a resposta ou encerra como narrado.
      filme.escolha = confirmar(filme, segundos, atual, true)
    }
    const escolha = await filme.escolha
    return filme.pendente ? undefined : escolha
  }
  const tela = revisao && <main className="fluxo-filme mx-auto max-w-2xl px-5 py-10" dir="auto">
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border p-4" style={{ background: 'var(--surface)' }}>
      <span role="status" className="font-semibold">{desfeito ? normal : revisao.frase}</span>
      {!desfeito && <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => desfazer(true)}>{voltar}</button>}
    </div>
    <button type="button" className="mt-4 rounded-full px-5 py-3 font-bold" style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}
      onClick={() => revisao.concluir(desfeito)}>{gerar}</button>
  </main>
  return { revisar, encerrar, tela, ocupado: () => lendo.current > 0 }
}
