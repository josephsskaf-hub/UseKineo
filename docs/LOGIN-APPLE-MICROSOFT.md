# Ligar o login com Apple e Microsoft

Em 15/12/2026 a entrada anônima redirecionou ao Google e à Microsoft. A Apple retornou provedor desativado. A validação da sessão final continua pendente. A opção Apple depende da configuração pública do projeto lida por components/auth/useAppleLogin.ts. Sem resposta válida, fica oculta.

Endereço de retorno usado nos dois: `https://cqqukkvjjrguayiyjvhh.supabase.co/auth/v1/callback`

## Microsoft (grátis)
1. No [portal do Azure](https://portal.azure.com), abra **App registrations** e clique em **New registration**.
2. Nome: `Kineo`. Tipos de conta: **Accounts in any organizational directory and personal Microsoft accounts**.
3. Redirect URI: tipo **Web**, com o endereço de retorno acima. Registre.
4. Copie o **Application (client) ID**.
5. Em **Certificates & secrets**, crie um **New client secret** e copie o **Value** na hora.
6. No Supabase, em **Authentication > Sign In / Providers > Azure**: ative, cole o Client ID e o Secret. Em **Azure Tenant URL**, use `https://login.microsoftonline.com/common`. Salve.

## Apple (US$ 99 por ano)
1. Assine o [Apple Developer Program](https://developer.apple.com/programs/).
2. Em **Identifiers**, crie um **App ID** com **Sign in with Apple** ligado.
3. Crie um **Services ID**, ligue **Sign in with Apple**, informe o domínio `cqqukkvjjrguayiyjvhh.supabase.co` e o endereço de retorno acima.
4. Em **Keys**, crie uma chave com **Sign in with Apple** e baixe o arquivo `.p8` (só baixa uma vez).
5. No Supabase, em **Authentication > Sign In / Providers > Apple**, siga as instruções da tela com o Services ID, o Team ID, o Key ID e o `.p8`. A chave gerada vence em 6 meses e precisa ser renovada.
6. Para os nossos e-mails chegarem a quem esconde o e-mail da Apple, registre os domínios de envio em **Sign in with Apple for Email Communication**.

## Depois de ativar
A entrada verifica a configuração pública do Supabase e só mostra Apple se estiver ativa. Reabra a página, confira o provedor e teste o retorno ao editor com uma conta de teste autorizada. Verifique o endereço oculto, o cancelamento e a expiração do segredo. Não registre chaves, códigos ou tokens no repositório. Consulte [Apple](https://developer.apple.com/help/account/capabilities/configure-sign-in-with-apple-for-the-web/) e [Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-apple).
