// SO-A-FOTO-QUE-VAI-2712 — quem faz e quem confere a foto pedida na hora em que o Gemini recusou (soAFotoQueVai2712.ts). O mesmo gerador e o mesmo conferente das fotos com a folha, uma tentativa só: quem espera já espera um filme atrasado.
import { chamarCritico } from '@/lib/cinematic/criticoStill'
import { generoPeloNome } from '@/lib/cinematic/fichaSemContradicao2412'
import { quemNaFoto2612 } from '@/lib/cinematic/figurasDaFoto2612'
import { comOlho2712 } from '@/lib/cinematic/olhoDoConferente2712'
import { gerarStillComFolha } from '@/lib/cinematic/personagemAjusteServer'
import type { FotoNaQueda2712 } from '@/lib/cinematic/soAFotoQueVai2712'

export const fotosNaQuedaDeVerdade2712 = (a: { userId: string; /** a conta da casa: a chave dos leitores novos vale */ casa?: boolean }, atrasadas: string[] = [], conta?: Parameters<typeof gerarStillComFolha>[0]['conta']) => ({
  /** os pedidos aceitos que passaram do prazo */
  atrasadas, conta,
  fazer: async (p: FotoNaQueda2712): Promise<string | null> => { const r = await gerarStillComFolha({ prompt: p.prompt, imageUrls: p.folhas, aspect: '9:16', userId: a.userId, engine: 'personagem:queda', pollWindowMs: 36_000, fichas: p.pessoas, conta }); if (r.motivo === 'provider_timeout' && r.requestId) atrasadas.push(r.requestId); return r.url },
  // só a aprovada entra: sem resposta do conferente, a cena vai pelo texto, como sempre foi
  conferir: async (p: FotoNaQueda2712, url: string): Promise<boolean> => (await chamarCritico({ indice: p.cena - 1, url, mostra: p.mostra, fala: p.fala, prompt: p.prompt, seed: 0, referencia: { url: p.folhas[0], descricao: p.pessoas.map((x) => x.canonica).join('; ') },
    ...(p.quem ? quemNaFoto2612(p.pessoas, p, new Map(p.pessoas.map((x) => [x.nome, x.visto])), generoPeloNome) : {}), ...comOlho2712(a.casa === true, { folhas: p.pessoas.map((x) => ({ nome: x.nome, url: x.url, descricao: x.canonica })) }) }, url, { timeoutMs: 6_000, restanteMs: 12_000 })).veredito === 'PASS',
})
