'use client'

// KINEO-HOME-SEM-PAINEL-2512 — o Next guarda UMA lista de arquivos por peça de navegador, a da última tela que a usou. O provedor do visual é usado pela
// home e pelo painel logado, então a home baixava o painel inteiro (124 KB comprimidos, 412 KB abertos) para montar uma peça de 30 linhas. Esta fachada é
// só da home: a lista dela tem só os arquivos da home. O contexto é o mesmo objeto. Não use em outra tela: a lista voltaria a misturar as duas.
// KINEO-CREDITO-POR-SEGUNDO-2612 — a regra do crédito nos planos da home, pelo mesmo motivo.
export { RegrasDoCredito } from '@/lib/credits/regraNaTela2701'
export { SiteNovoProvider as CascaDaHome } from '@/lib/siteNovoContext'
