// KINEO-LIBRARY-MOLDURA-NOVA-1211 [fundador 12/11: "a Library está voltando no fluxo antigo"] — quais telas de app/(dashboard) abrem na
// moldura da tela nova (cabeçalho da CreateShell, sem a lateral antiga). Library e Conta usam o cabeçalho de Film;
// as outras seguem na casca de sempre até a decisão do dono sobre a C. Módulo puro (sem import).

// KINEO-STUDIO-NOVO-3011 [dono 30/11: "teria que ser uma sequência da primeira tela... a partir do momento que tiver nas telas novas, a gente já
// tira essas telas antigas"] — o /studio inteiro (o fluxo do filme depois do Generate em /studio/create, o Studio avançado e a prévia) entra
// na moldura do /create/film: sem a lateral antiga, com a aba Film marcada.
export const MOLDURA_TOPO_ROTAS: readonly string[] = ['/library', '/account', '/studio']

/** Qual aba da barra de cima fica marcada na moldura (null = nenhuma, como na Library e na Conta). */
export function abaDaMoldura(pathname: string): 'film' | null {
  return pathname === '/studio' || pathname.startsWith('/studio/') ? 'film' : null
}

/** A superfície de medição do cabeçalho (compra de créditos) em cada rota da moldura. */
export function superficieDaMoldura(pathname: string): string {
  return abaDaMoldura(pathname) === 'film' ? 'studio_top' : pathname === '/account' ? 'account_top' : 'library_top'
}

/** A rota mora na moldura nova (sem a lateral antiga)? */
export function usaMolduraNova(pathname: string): boolean {
  return MOLDURA_TOPO_ROTAS.some((r) => pathname === r || pathname.startsWith(r + '/'))
}
