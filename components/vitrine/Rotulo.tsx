'use client'

import { useTextoDaVitrine } from '@/lib/home/useTextoDaVitrine'

/** Um texto da página Made with Kineo, no idioma da tela, para quem a monta no servidor. */
export default function RotuloDaVitrine({ children, formatos }: { children: string; formatos?: boolean }) {
  const texto = useTextoDaVitrine()(children)
  // Delimite os dois formatos depois de traduzir a frase inteira. Se a frase
  // mudar, o texto original continua intacto mesmo sem correspondência.
  const partes = formatos && /^(.+?)(images|imágenes|Bilder|immagini|изображения|תמונות|beelden|obrazy)(.+?)(narrated films|películas narradas|Filme mit Erzählstimme|films racontés|film narrati|фильмы с рассказчиком|סרטים עם קריינות|films met verteller|filmy z narracją)(\..+)$/u.exec(texto)
  if (!partes) return <>{texto}</>
  const [, inicio, imagens, meio, filmes, fim] = partes
  return <>{inicio}<a className="kn-context-link" href="/ai-image-generator">{imagens}</a>{meio}<a className="kn-context-link" href="/ai-short-film-generator">{filmes}</a>{fim}</>
}
