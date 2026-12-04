Antes, o visitante de celular encontrava Pricing dentro do menu fechado e os planos começavam abaixo da primeira dobra.
Com a chave ligada, Pricing aparece no cabeçalho. No destino, Starter vem selecionado e cada botão Get abre a compra do respectivo plano.
Pricing ocupa o mesmo lugar que os outros destinos de navegação para manter a caixa de filme como ação principal da home.

## Percurso

**IMPLEMENTADO.** `CAMINHO_DA_COMPRA_0312` está em `off`. O tratamento admite visitantes de qualquer país na home, inclusive sem localização. O país é lido na chegada dos eventos ao servidor. A entrada direta em preços recomenda Creator. O acesso vindo de Pricing na home recomenda Starter. O período explícito da URL, as promoções e os retornos especiais conservam suas regras.

**IMPLEMENTADO.** Os cartões mostram a referência de tarifa do catálogo. A moeda e o total final aparecem na Stripe. O convite do primeiro filme mantém sua própria regra de elegibilidade e aparece depois dos planos no tratamento. A tela intermediária de confirmação usa o mesmo formulário nativo, com a marca e a referência do plano. O retorno sem pagamento conserva plano e período.

## Medição em sete dias

`home_plans_button_shown` exige pelo menos metade do link na tela e a aba visível. `home_plans_button_clicked` mede o clique. O servidor carimba o país conhecido. Em `checkout_started`, `taps_to_checkout` é o número de escolhas de plano na página mais o toque em Get, informado pelo navegador. `taps_to_checkout_origin=pricing` identifica o início, e `cancelled` a retomada. A contagem exclui a navegação na home, a confirmação intermediária e a interação dentro da Stripe. Ausência de observação mantém o campo ausente.

**EVIDÊNCIA DE PRODUÇÃO · 03/12.** A auditoria AX encontrou o primeiro botão de Starter a 1.306 px no celular e a 1.324 px no desktop, em visita do Brasil com navegador em inglês. Para a avaliação observacional, comparar intervalos de sete dias antes e depois da exposição pública por país, origem e dispositivo. Relatar visitas expostas, pessoas externas que abriram checkout e pessoas distintas com pagamento confirmado. A decisão de ligar a chave cabe à CEO.

Fonte: [auditoria AX](../../AUDITORIA-CAMINHO-DA-COMPRA-0312.md).

## Entre Get e a Stripe no celular

**TESTADO LOCALMENTE · 03/12.** No ensaio do Brasil em inglês, ao tocar em Get Starter o visitante viu o nome Starter, a referência padrão de **US$ 9 por mês** e o aviso de que a Stripe confirma a moeda e o total finais. O botão seguinte diz “Continue to Stripe”. Quando a confirmação intermediária é exigida, há esse toque adicional. A foto registra a referência mostrada nessa visita. A cotação final em reais e o pagamento dependem da Stripe. [Ver a tela a 390 px](./depois-confirmacao-390-claro.png).

## Revisão BB em 3 de dezembro

**TESTADO LOCALMENTE.** A revisão visual encontrou o mesmo HTML da main com a chave desligada. Os dois testes devolvidos pela CEO também verificavam o fonte: o corpo de `handleBuy` havia mudado e a asserção do convite procurava a condição anterior. O handler voltou a ser idêntico. O teste do convite verifica a posição esperada em cada modo e continua derrubando a retirada do convite. O ensaio adicional compara o HTML inteiro da página e o endereço produzido pelo clique com a base, inclusive ao passar Starter ou Creator por engano com a chave desligada.

**TESTADO LOCALMENTE.** Navegador Edge em inglês, visita brasileira e Stripe simuladas. A página e os estilos foram montados pelos blobs do produto. Na versão ligada o alvo Pricing da home mede 44 px a 390 e 48 px a 1920. A compra de Starter começa a 495 px e 505 px, respectivamente, nos dois temas. O botão manteve a posição na hidratação. A equipe e o período vêm antes dos valores. Os três botões compram em um toque e a lista detalhada abre por escolha. O consentimento foi respondido na bancada antes das fotos para mostrar os cartões.

**FATO CONFIRMADO.** `components/KineoBolt.tsx` implementa `KineoBrandIcon` com um glifo. O portão HTML usa o contorno vetorial oficial de `public/favicon.svg`. As quatro confirmações intermediárias estão em [390 claro](./depois-confirmacao-390-claro.png), [390 escuro](./depois-confirmacao-390-escuro.png), [1920 claro](./depois-confirmacao-1920-claro.png) e [1920 escuro](./depois-confirmacao-1920-escuro.png).
