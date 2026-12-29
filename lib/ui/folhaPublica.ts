// Next 14 serializa até a árvore de not-found em toda resposta. Só a URL viaja
// nessa árvore. A folha é estática e a versão muda junto com a montagem do site.
export function folhaPublica(nome: 'home' | 'entrada' | 'rodape') {
  return '/estilos/' + nome + '.css?v=' + (process.env.KINEO_MONTADA_EM_MS || 'dev')
}

export function responderCss(css: string) {
  return new Response(css, {
    headers: {
      'Content-Type': 'text/css; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, must-revalidate',
    },
  })
}
