import { dataDoVideo } from '@/lib/seo/dataDoVideo3112'
import { BRAND_URL } from '@/lib/brandIdentity'

// Metadados da prévia pública, jamais do filme inteiro, de um pedido ou de um arquivo de cliente.
// ms = mvhd.duration * 1000 / mvhd.timescale do MP4 em public/ na base 44da6e581.
// uploadDate = dia em que esta versão da prévia entrou em public/ em origin/main (git log --first-parent, SHA junto ao arquivo).
// O Git não informa a hora do deploy nem quando o original foi produzido.
type Preview = { name: string; description: string; ms: number; uploadDate: string; poster?: string }
const scenes = '2026-12-23' // 3c0273c2a
const stories = '2026-12-23' // b13a6396c
const previews: Readonly<Record<string, Preview>> = {
  '/home-zero/baleia-d.mp4': {
    name: 'The whale', description: 'A whale rises beside a sailor who stopped believing.',
    ms: 4184, uploadDate: scenes,
  },
  '/home-zero/rancho-d.mp4': {
    name: 'The road to the ranch', description: 'After eleven years, a truck turns up her road.',
    ms: 5000, uploadDate: stories,
  },
  '/home-zero/raposinha-d.mp4': {
    name: 'Lumi & the Paper Bird', description: 'A little fox crosses the night sky on a paper bird.',
    ms: 4967, uploadDate: scenes,
  },
  '/home-zero/robo-d.mp4': {
    name: 'Otto & the Last Leaf', description: 'An old robot finds the last green leaf in the world.',
    ms: 4967, uploadDate: scenes,
  },
  '/home-zero/menina-d.mp4': {
    name: 'Tilly & the Giant', description: 'A girl with a lantern wakes the giant of the forest.',
    ms: 4967, uploadDate: scenes,
  },
  '/home-zero/capitao-d.mp4': {
    name: 'The Empty Ship', description: 'An old fisherman sees a light where no boat should be.',
    ms: 5000, uploadDate: stories,
  },
  '/previews/galeria/tico-originals.mp4': {
    name: 'Tico', description: 'Tico, a little snowman, tries to keep cool in the sun.',
    poster: '/home-zero/ideias/tico.webp', ms: 15019, uploadDate: '2026-12-16', // ec7990168
  },
  '/home-zero/estacao-d.mp4': {
    name: 'The midnight train', description: 'The midnight train stops for one passenger.',
    ms: 4484, uploadDate: '2026-12-23', // 67a03cc69
  },
  '/home-zero/ideias/leao.mp4': {
    name: 'The lion walks up', description: 'A lion walks out of the tall grass and stops one step away.',
    ms: 3500, uploadDate: '2026-12-23', // a43534b1f
  },
  '/previews/galeria/filme-mary-celeste.mp4': {
    name: 'The ghost ship Mary Celeste', description: 'A preview of the Kineo film about the mystery of the empty ship.',
    ms: 6500, uploadDate: '2026-11-10', // fd78b8c65
  },
  '/previews/studio-kling4-werewolf-kid.mp4': {
    name: 'The werewolf kid at the last door', description: 'A vertical film made with Kineo about a young werewolf at the last door.',
    ms: 15000, uploadDate: '2026-10-30', // d0a6fe4cb
  },
  '/previews/home-card-trailer-film.mp4': {
    name: 'Kineo film trailer', description: 'A selection of scenes from films made with Kineo.',
    ms: 13625, uploadDate: '2026-11-05', // 4e0d43c63
  },
}

export default function HouseVideoSchema({ src }: { src?: string }) {
  if (!src || !Object.prototype.hasOwnProperty.call(previews, src)) return null
  const { name, description, ms, uploadDate, poster } = previews[src]
  const thumbnail = poster ?? src.replace(/^\/previews\//, '/posters/').replace(/\.mp4$/, '.webp')
  const video = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name, description, uploadDate: dataDoVideo(uploadDate),
    contentUrl: BRAND_URL + src,
    thumbnailUrl: [BRAND_URL + thumbnail],
    duration: `PT${ms / 1000}S`,
    publisher: { '@id': BRAND_URL + '/#org' },
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(video).replace(/</g, '\\u003c') }} />
}
