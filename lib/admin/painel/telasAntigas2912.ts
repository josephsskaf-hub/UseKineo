import type { TelaAntiga } from '../../telasAntigas2912'

// Não medido: avaliar (film-feedback) e publicar (video/publish) são páginas sem script.
export const detalhesDasTelas = {
  erro: ['Erro de análise ou tamanho', 'Alta', 1], completar: ['Conclusão do roteiro', 'Alta', 1],
  sessao: ['Nova tentativa de roteiro', 'Média', 2], troca: ['Troca de motor', 'Alta', 1],
  insistir: ['Tentativa sem saldo', 'Média', 1], proximo: ['Próxima ação', 'Média', 1],
  link: ['Link recusado', 'Média', 1],
  opcoes: ['Revisão de cenas', 'Média', 2], nota: ['Configuração e nota viral', 'Média', 2],
  trava: ['Descarte de renderização', 'Média', 2], reserva: ['Créditos reservados', 'Alta', 1],
  falha: ['Falha de qualidade', 'Média', 1], acoes: ['Ações após o filme', 'Média', 2],
  sugestoes: ['Sugestões de vídeos', 'Média', 1], lembrete: ['Acompanhamento de postagem', 'Baixa', 1],
  demora: ['Demora no pagamento', 'Média', 1], renovar: ['Renovação recusada', 'Alta', 1],
  starter: ['Recuperação da renovação', 'Alta', 1], cancelar: ['Cancelamento da assinatura', 'Média', 1],
  conta: ['Acesso grátis na conta', 'Alta', 2], acervo: ['Biblioteca de reserva', 'Alta', 1],
  hist: ['Ferramentas do histórico', 'Alta', 1],
  primeiro: ['Oferta no histórico', 'Média', 1], videos: ['Meus vídeos', 'Média', 3],
  carregar: ['Carregamento dos vídeos', 'Baixa', 2], aviso: ['Aviso flutuante de filme', 'Média', 2],
  baixar: ['Ajuda para baixar', 'Média', 1], abrir: ['Entrada por link', 'Alta', 1],
  expirou: ['Link indisponível', 'Média', 1], studio: ['Estúdio avançado', 'Média', 1],
  menu: ['Navegação do painel', 'Média', 2], beta: ['Protótipo de criação', 'Alta', 1],
  pagina: ['Falha de página', 'Média', 1], geral: ['Falha geral', 'Alta', 1],
} as const satisfies Record<TelaAntiga, readonly [nome: string, gravidade: 'Alta' | 'Média' | 'Baixa', marcas: number]>
