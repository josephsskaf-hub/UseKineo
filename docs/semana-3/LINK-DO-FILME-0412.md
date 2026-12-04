# Um link depois do download · 04/12

Antes, a pessoa recebia o MP4 e via a oferta de plano. As opções de compartilhar ficavam mais abaixo na tela.
Na proposta, metade dos autores com filme já público vê “Copy public film link” após receber o arquivo. A oferta conserva a posição.
O convite fica junto da entrega porque o autor pode mandar o mesmo filme para alguém assistir no navegador.

## Medição de sete dias

**IMPLEMENTADO.** A chave `LINK_DO_FILME_0412` nasce desligada. A decisão permanece a mesma entre filmes e aparelhos do autor. O GET existente de privacidade usa a sessão e confere a titularidade, o estado completo e a publicação explícita do filme. O clique relê a publicação antes de copiar. O experimento não chama rotas de publicação.

**SUGESTÃO.** No momento da ativação, registrar a hora e o SHA. Formar dois grupos de autores externos pelo primeiro `post_download_link_eligible` depois da ativação. Deduplicar pelo ID da conta autenticada. Incluir todos os autores elegíveis, inclusive quem não clicou. Não identificar pessoas por IP.

| Etapa | Unidade e vínculo |
|---|---|
| Cópia confirmada | Autores distintos com `post_download_link_copied` no grupo convite, após a inscrição e para o filme inscrito. Clipboard rejeitada não conta. |
| Chegada ao filme | Sessões externas humanas distintas com `landing_session_started` em `/v/<id>`, a partir da inscrição daquele filme. Conferir `share_page_viewed.source_video_id`. Incluir URLs naturais em ambos os grupos. `utm_medium=post_download_link` isola o botão novo. |
| Conta nova | `remix_signup` do servidor com `source_video_id` inscrito e conta criada depois da inscrição. Deduplicar pelo primeiro vínculo por espectador. Caminhos de cadastro sem vínculo ficam desconhecidos. |
| Primeiro filme em 72 h | Primeira entrega concluída dessa conta após o cadastro e dentro de 72 horas, pelo recibo de entrega. Separar contas que ainda não tiveram as 72 h completas. |
| Assinatura | Primeira assinatura com pagamento confirmado da conta espectadora pelo webhook Stripe. Excluir checkout aberto, compra avulsa, faturamento de teste, crédito concedido e o próprio autor. |

**SUGESTÃO.** Comparar sessões externas por autor e contas espectadoras por autor, guardar numeradores e denominadores de cada grupo. Observar abertura e compra de plano do próprio autor como contrapeso. Apresentar assinatura até a mesma data de corte, com o tempo de observação. Marcar como desconhecida a identidade de visitante anônimo não vinculável e distinguir a ausência de consentimento analítico de zero espectadores. A chave desligada interrompe novas entradas. A mensuração comercial exige exposição real.
