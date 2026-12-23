// KINEO-LOGIN-QUADRO-0411 [fundador 04/11: "eu quero que o meu login volte a ser assim"; "um vídeo e três fotos"; "o motor embaixo e a barra de tempo em cima"] — guardião.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
let falhas = 0
const checa = (n, c) => { console.log((c ? '  ok  ' : '  FALHA ') + n); if (!c) falhas++ }
const V = createOfflineLoader()('lib/authVitrine.ts')
// Desde 23/12 a vitrine são as cenas da home; a ordem por origem é provada em scripts/test-login-cenas-2312.mjs.
const Z = createOfflineLoader()('lib/home/homeZeroCenas.ts')
const S = V.cenasDaEntrada(null)
checa('oito cenas, com pelo menos 3 s cada', S.length === 8 && V.TEMPO_DA_CENA >= 3000)
checa('todo arquivo existe em public/, no computador e no celular', S.every((x) => [false, true].every((c) => fs.existsSync('public' + Z.capaZero(x.nome, c)) && fs.existsSync('public' + Z.videoZero(x.nome, c)))))
const vitrineTela = fs.readFileSync('components/auth/AuthVitrine.tsx', 'utf8')
const semMotor = (dados, tela) => !/Seedance|Veo|Kling/i.test(dados) && !/s\.motor|slide\.titulo|engines/i.test(tela)
const dadosVitrine = S.map((x) => x.nome + x.frase + Z.videoZero(x.nome)).join()
checa('sem nome de motor na vitrine', semMotor(dadosVitrine, vitrineTela))
checa('mutante com motor de volta fica vermelho', !semMotor(dadosVitrine + 'Kling 3', vitrineTela))
checa('sem clipe de fogo nem a foto do vulcão', !/vulcao|volcano|6b9b363c/.test(dadosVitrine))
checa('o carrossel volta ao primeiro', V.proximoSlide(3, 4) === 0 && V.proximoSlide(0, 4) === 1)
checa('barra: cheia antes, enchendo no atual, vazia depois', V.estadoDaBarra(0, 1) === 'cheia' && V.estadoDaBarra(1, 1) === 'enchendo' && V.estadoDaBarra(2, 1) === 'vazia')
const P = createOfflineLoader()('lib/authProviders.ts')
checa('Apple escondido enquanto o Supabase recusa o provedor; Microsoft ligado em 04/11', P.APPLE_LOGIN_LIVE === false && P.MICROSOFT_LOGIN_LIVE === true)
const ganchoApple = fs.readFileSync('components/auth/useAppleLogin.ts', 'utf8')
checa('Apple ligada no site desde 23/12, e a chave ainda esconde o botão', P.APPLE_LOGIN_WEB_LIVE === true && ganchoApple.includes('if (!APPLE_LOGIN_WEB_LIVE) return') && ganchoApple.includes('return APPLE_LOGIN_WEB_LIVE && available'))
for (const arq of ['app/(auth)/login/page.tsx', 'app/(auth)/signup/page.tsx']) {
  const t = fs.readFileSync(arq, 'utf8')
  checa(arq + ': quadro, Google, Apple e Microsoft', t.includes('<AuthQuadro inModal={inModal}>') && t.includes('<GoogleSignInButton') && t.includes('APPLE_LOGIN_LIVE && (') && t.includes('MICROSOFT_LOGIN_LIVE && (') && !t.includes('NEXT_PUBLIC_ENABLE_APPLE'))
}
const ms = fs.readFileSync('components/MicrosoftSignInButton.tsx', 'utf8')
checa('Microsoft usa o provedor azure com escopo de e-mail', ms.includes("provider: 'azure'") && ms.includes("scopes: 'email'"))
// KINEO-LOGIN-X-0411 — fundador 04/11: sair do login sem a seta do navegador.
const temX = (t) => t.includes('{!inModal && (') && t.includes('style={ESTILO_X}') && t.includes('href={back?.href ?? "/"}') && t.includes('data-auth-fechar="true"')
const fonteQuadro = fs.readFileSync('components/auth/AuthQuadro.tsx', 'utf8')
checa('a página tem um X que volta ao site', temX(fonteQuadro))
checa('mutante sem o X fica vermelho', !temX(fonteQuadro.replace('data-auth-fechar="true"', '')))
// KINEO-LOGIN-FUNDO-0411 — fundador 04/11: "ela loga nessa tela em branco, tem que ter os nossos vídeos por trás".
const quadroSrc = fs.readFileSync('components/auth/AuthQuadro.tsx', 'utf8')
const cssEntrada = fs.readFileSync('components/auth/entry.css', 'utf8')
const filmeNaTela = (t) => t.includes('<AuthVitrine ') && /\.ap-palco\{position:absolute;inset:0/.test(cssEntrada)
checa('o filme ocupa a tela inteira, na página e na janela', filmeNaTela(quadroSrc))
checa('mutante sem o filme fica vermelho', !filmeNaTela(quadroSrc.replace('<AuthVitrine ', '')))
// Leve: a capa vem antes, só o vídeo da vez (e o seguinte, perto da troca) carrega, e movimento reduzido ou aba escondida para tudo.
const leve = (t) => t.includes('const anda = movimento && !paused && !escondida') && t.includes('toca={anda && pagina}')
  && t.includes("cena.pronto && (prepara || (toca && papel === 'atual'))") && t.includes('{arquivo && <video') && t.includes('document.hidden') && !t.includes('autoPlay')
checa('só o vídeo da vez carrega; reduzir movimento e aba escondida param', leve(vitrineTela))
checa('mutante que ignora reduzir movimento fica vermelho', !leve(vitrineTela.replace('movimento && !paused', '!paused')))
checa('o vídeo escolhe o arquivo do celular', vitrineTela.includes('videoZero(cena.nome, celular())') && vitrineTela.includes('capaZero(cena.nome, true)'))
// KINEO-HOME-SEM-PROMO-0411 — fundador 04/11: sem aviso de venda na primeira impressão de quem não está logado.
const home = fs.readFileSync('app/KineoLanding.tsx', 'utf8')
const faixa = fs.readFileSync('components/home/EngineNewsBar.tsx', 'utf8')
const semPromo = (h, x) => h.includes('{isSignedIn && <WelcomeOfferModal surface="home" />}') && !h.includes('<ExitIntentOffer') && x.includes('WELCOME20_SITE_OFFER_LIVE && signedIn ?')
checa('home sem aviso de oferta para quem não está logado; faixa sem desconto', semPromo(home, faixa))
checa('mutante com o aviso de volta fica vermelho', !semPromo(home.replace('{isSignedIn && <WelcomeOfferModal surface="home" />}', '<WelcomeOfferModal surface="home" />'), faixa))
const mutante = createOfflineLoader({ source: (rel, t) => (rel === 'lib/authVitrine.ts' ? t.replace("indice < atual ? 'cheia'", "indice < atual ? 'vazia'") : t) })('lib/authVitrine.ts')
checa('mutante da barra fica vermelho', mutante.estadoDaBarra(0, 1) !== 'cheia')
{ const cad = fs.readFileSync('app/(auth)/signup/page.tsx', 'utf8'); checa('cadastro sem a frase de créditos, países e marca d\'água', !cad.includes('OFFER.copy.headline)}') && cad.includes('KINEO-CADASTRO-SEM-LETRA-0411')) }
console.log(falhas ? falhas + ' falha(s)' : 'tudo verde')
process.exit(falhas ? 1 : 0)
