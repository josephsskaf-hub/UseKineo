// As cartas de cada plano. A página de preços (components/pricing/PlanoEmCartas.tsx) e a caixa da troca de plano (components/pricing/TrocaDePlano2712.tsx) mostram as mesmas.
// Moram fora da página de preços para a caixa, que também abre no Studio, não levar a página inteira junto.
export const PASTA_DAS_CARTAS = '/home-zero/ideias/'
/** Trechos de 720 de largura ou mais, sem letra e sem marca. O plano de um filme tem uma carta só, que vira e mostra outro. */
export const CARTAS: Readonly<Record<'starter' | 'basic' | 'pro', { ritmo: number; filmes: readonly string[] }>> = {
  starter: { ritmo: 4800, filmes: ['leao', 'lumi', 'cavalo', 'observatorio'] },
  basic: { ritmo: 3000, filmes: ['raposinha', 'trem', 'manta', 'gigantes', 'carta', 'neve'] },
  pro: { ritmo: 2200, filmes: ['surfe', 'menina', 'farol', 'navio', 'vulcao', 'robo', 'deriva', 'aguia', 'clarao', 'antena', 'penhasco', 'mergulho'] },
}
