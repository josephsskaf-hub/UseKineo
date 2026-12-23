/** Os desenhos dos botões da Library: um traço só, na cor do texto. */
const DESENHOS = {
  baixar: 'M12 3v12m-5-5 5 5 5-5M4 20h16',
  partilhar: 'M12 15V3m-5 5 5-5 5 5M6 11H4v10h16V11h-2',
  busca: 'M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Zm5.5-2 5 5',
  fecha: 'm5 5 14 14M19 5 5 19',
  estrela: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z',
  mais: 'M5 12h.01M12 12h.01M19 12h.01',
  ordem: 'M7 4v16m-4-4 4 4 4-4M14 6h7M14 12h5M14 18h3',
} as const
export function Icone({ nome }: { nome: keyof typeof DESENHOS }) {
  return <svg className="la-icone" data-icone={nome} viewBox="0 0 24 24" aria-hidden="true"><path d={DESENHOS[nome]} /></svg>
}
export const Tocar = () => <svg className="la-tocar" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M3 1.4 14.5 8 3 14.6Z" /></svg>
