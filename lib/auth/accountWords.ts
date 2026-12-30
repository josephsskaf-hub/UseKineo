// Reviewed interface copy. Positions follow the menu locales below. No user text is translated.
const words = {
  lastUsed: ['Last used','Último usado','Último usado','Zuletzt genutzt','Dernier accès','Ultimo usato'],
  lastBrowser: ['Last sign-in method on this browser','Último método de acesso neste navegador','Último método de acceso en este navegador','Zuletzt verwendete Anmeldemethode in diesem Browser','Dernière méthode de connexion sur ce navigateur','Ultimo metodo di accesso in questo browser'],
  play: ['Play','Reproduzir','Reproducir','Abspielen','Lire','Riproduci'],
  pause: ['Pause','Pausar','Pausar','Pause','Pause','Pausa'],
  oauth: ['Sign-in was interrupted. Try again or use email.','Entrada interrompida. Tente de novo ou use seu e-mail.','Se interrumpió el acceso. Inténtalo de nuevo o usa tu correo.','Anmeldung unterbrochen. Versuche es erneut oder per E-Mail.','Connexion interrompue. Réessayez ou utilisez votre e-mail.','Accesso interrotto. Riprova o usa l’email.'],
  existingAccount: ['An account with this email already exists. Sign in to continue.', 'Já existe uma conta com este e-mail. Entre para continuar.', 'Ya existe una cuenta con este correo. Inicia sesión para continuar.', 'Für diese E-Mail-Adresse gibt es bereits ein Konto. Melde dich an, um fortzufahren.', 'Un compte existe déjà avec cette adresse. Connectez-vous pour continuer.', 'Esiste già un account con questa email. Accedi per continuare.'],
  registered: ['You can also sign in.','Você também pode entrar.','También puedes iniciar sesión.','Du kannst dich auch anmelden.','Vous pouvez aussi vous connecter.','Puoi anche accedere.'],
  idea: ['Your idea','Sua ideia','Tu idea','Deine Idee','Votre idée','La tua idea'],
  script: ['Your script','Seu roteiro','Tu guion','Dein Drehbuch','Votre scénario','Il tuo copione'],
  back: ["Back to editor","Voltar ao editor","Volver al editor","Zurück zum Editor","Retour à l’éditeur","Torna all’editor"],
  browse: ["Explore stories","Explorar histórias","Explorar historias","Geschichten entdecken","Explorer les histoires","Esplora le storie"],
  close: ["Close","Fechar","Cerrar","Schließen","Fermer","Chiudi"],
  signin: ["Sign in","Entrar","Iniciar sesión","Anmelden","Se connecter","Accedi"],
  signup: ["Create account","Criar conta","Crear cuenta","Konto erstellen","Créer un compte","Crea account"],
  title: ["Welcome back.","Que bom te ver de volta","Te damos la bienvenida.","Willkommen zurück.","Heureux de vous revoir.","Bentornato."],
  create: ["Create your account.","Crie sua conta","Crea tu cuenta.","Erstelle dein Konto.","Créez votre compte.","Crea il tuo account."],
  continue: ["Continue your story","Continue sua história","Continúa tu historia","Erzähle weiter","Poursuivez votre histoire","Continua la tua storia"],
  draft: ["Your draft is in this tab. You can still edit it.","Seu rascunho está nesta aba. Você ainda pode editar.","Tu borrador está en esta pestaña. Puedes seguir editándolo.","Dein Entwurf ist in diesem Tab. Du kannst ihn weiter bearbeiten.","Votre brouillon est dans cet onglet. Vous pouvez encore le modifier.","La bozza è in questa scheda. Puoi ancora modificarla."],
  loginHint: ["Your films are right where you left them.","Entre para abrir seus projetos.","Tus películas siguen donde las dejaste.","Deine Filme sind da, wo du sie gelassen hast.","Vos films sont là où vous les avez laissés.","I tuoi film sono dove li hai lasciati."],
  // Portuguese left the menu, so new copy keeps English in that position.
  withEmail: ["Use email","Use email","Usar correo","E-Mail verwenden","Utiliser un e-mail","Usa l’email"],
  enter: ["Log in or sign up.","Log in or sign up.","Entra o crea tu cuenta.","Anmelden oder registrieren.","Connexion ou inscription.","Accedi o registrati."],
  enterHint: ["The same button opens or creates your account.","The same button opens or creates your account.","El mismo botón abre o crea tu cuenta.","Derselbe Button öffnet oder erstellt dein Konto.","Le même bouton ouvre ou crée votre compte.","Lo stesso pulsante apre o crea il tuo account."],
  firstEmail: ["First time with email?","First time with email?","¿Primera vez con correo?","Zum ersten Mal mit E-Mail?","Première fois par e-mail ?","Prima volta con l’email?"],
  with: ["Continue with","Continuar com","Continuar con","Weiter mit","Continuer avec","Continua con"],
  connecting: ["Connecting…","Conectando…","Conectando…","Verbinden…","Connexion…","Connessione…"],
  or: ["or use email","ou use seu e-mail","o usa tu correo","oder per E-Mail","ou par e-mail","oppure usa l’email"],
  email: ["Email","E-mail","Correo electrónico","E-Mail","E-mail","Email"],
  password: ["Password","Senha","Contraseña","Passwort","Mot de passe","Password"],
  forgot: ["Forgot password?","Esqueceu a senha?","¿Olvidaste tu contraseña?","Passwort vergessen?","Mot de passe oublié ?","Password dimenticata?"],
  show: ["Show password","Mostrar senha","Mostrar contraseña","Passwort anzeigen","Afficher le mot de passe","Mostra password"],
  hide: ["Hide password","Ocultar senha","Ocultar contraseña","Passwort ausblenden","Masquer le mot de passe","Nascondi password"],
  minimum: ["At least 6 characters","Pelo menos 6 caracteres","Mínimo 6 caracteres","Mindestens 6 Zeichen","6 caractères minimum","Almeno 6 caratteri"],
  already: ["Already have an account?","Já tem uma conta?","¿Ya tienes cuenta?","Schon ein Konto?","Déjà un compte ?","Hai già un account?"],
  logging: ["Signing in…","Entrando…","Iniciando sesión…","Anmeldung…","Connexion…","Accesso…"],
  creating: ["Creating account…","Criando conta…","Creando cuenta…","Konto wird erstellt…","Création du compte…","Creazione account…"],
  typo: ["Did you mean {domain}?","Você quis dizer {domain}?","¿Quisiste decir {domain}?","Meintest du {domain}?","Vouliez-vous dire {domain} ?","Intendevi {domain}?"],
  short: ["Too short","Muito curta","Muy corta","Zu kurz","Trop court","Troppo corta"],
  weak: ["Weak","Fraca","Débil","Schwach","Faible","Debole"],
  good: ["Good","Boa","Buena","Gut","Bon","Buona"],
  strong: ["Strong","Forte","Segura","Stark","Fort","Forte"],
  invalid: ["Check your email and password.","Confira o e-mail e a senha.","Comprueba tu correo y contraseña.","Prüfe E-Mail und Passwort.","Vérifiez votre e-mail et votre mot de passe.","Controlla email e password."],
  connection: ["Check your connection and try again.","Confira a conexão e tente de novo.","Comprueba tu conexión e inténtalo de nuevo.","Prüfe die Verbindung und versuche es erneut.","Vérifiez votre connexion et réessayez.","Controlla la connessione e riprova."],
  problem: ["Couldn’t continue. Try again or use another method.","Não foi possível continuar. Tente de novo ou use outro método.","No se pudo continuar. Inténtalo de nuevo o usa otro método.","Das hat nicht geklappt. Versuche es erneut oder wähle eine andere Methode.","Impossible de continuer. Réessayez ou changez de méthode.","Impossibile continuare. Riprova o scegli un altro metodo."],
  embedded: ["Prefer Google? Open this page in your phone’s browser: use the ••• menu at the top, or type usekineo.com. Google does not sign in from inside another app.","Prefer Google? Open this page in your phone’s browser: use the ••• menu at the top, or type usekineo.com. Google does not sign in from inside another app.","¿Prefieres Google? Abre esta página en el navegador del teléfono: usa el menú ••• de arriba o escribe usekineo.com. Google no permite entrar desde dentro de otra app.","Lieber Google? Öffne diese Seite im Browser deines Handys: über das Menü ••• oben oder gib usekineo.com ein. Google erlaubt keine Anmeldung in einer anderen App.","Vous préférez Google ? Ouvrez cette page dans le navigateur du téléphone : menu ••• en haut, ou saisissez usekineo.com. Google refuse la connexion depuis une autre application.","Preferisci Google? Apri questa pagina nel browser del telefono: usa il menu ••• in alto o digita usekineo.com. Google non consente l’accesso da un’altra app."],
  permanent: ["Use a permanent email address.","Use um e-mail permanente.","Usa un correo permanente.","Nutze eine dauerhafte E-Mail-Adresse.","Utilisez une adresse e-mail permanente.","Usa un indirizzo email permanente."],
  wait: ["Too many attempts. Please try again later.","Muitas tentativas. Tente novamente mais tarde.","Demasiados intentos. Vuelve a intentarlo más tarde.","Zu viele Versuche. Versuche es später erneut.","Trop de tentatives. Réessayez plus tard.","Troppi tentativi. Riprova più tardi."],
  check: ["Check your inbox","Confira seu e-mail","Revisa tu correo","Prüfe dein Postfach","Consultez vos e-mails","Controlla la posta"],
  confirm: ["If confirmation is required, use the link sent to","Se precisar confirmar a conta, use o link enviado para","Si necesitas confirmar tu cuenta, usa el enlace enviado a","Falls eine Bestätigung nötig ist, nutze den Link an","Si une confirmation est requise, utilisez le lien envoyé à","Se serve una conferma, usa il link inviato a"],
  tab: ["Then return to this tab to continue.","Depois, volte a esta aba para continuar.","Después, vuelve a esta pestaña para continuar.","Kehre anschließend zu diesem Tab zurück.","Revenez ensuite dans cet onglet pour continuer.","Poi torna a questa scheda per continuare."],
  sent: ["If an account exists, a reset link will go to","Se houver uma conta, o link para trocar a senha será enviado para","Si existe una cuenta, enviaremos el enlace a","Falls ein Konto existiert, geht der Link an","Si un compte existe, le lien sera envoyé à","Se esiste un account, il link verrà inviato a"],
  resetHint: ["Enter your email to request a reset link.","Digite seu e-mail para receber o link de recuperação.","Introduce tu correo para solicitar el enlace.","Gib deine E-Mail-Adresse ein, um einen Link anzufordern.","Saisissez votre e-mail pour recevoir le lien.","Inserisci la tua email per ricevere il link."],
  send: ["Send reset link","Enviar link de recuperação","Enviar enlace","Link anfordern","Envoyer le lien","Invia link"],
  sending: ["Sending…","Enviando…","Enviando…","Wird gesendet…","Envoi…","Invio…"],
  remember: ["Remember your password?","Lembrou a senha?","¿Recuerdas tu contraseña?","Passwort wieder eingefallen?","Mot de passe retrouvé ?","Ricordi la password?"],
  newPassword: ["New password","Nova senha","Nueva contraseña","Neues Passwort","Nouveau mot de passe","Nuova password"],
  confirmPassword: ["Confirm password","Confirme a senha","Confirma la contraseña","Passwort bestätigen","Confirmez le mot de passe","Conferma password"],
  repeat: ["Repeat your password","Repita a senha","Repite tu contraseña","Passwort wiederholen","Répétez le mot de passe","Ripeti la password"],
  save: ["Update password","Atualizar senha","Actualizar contraseña","Passwort ändern","Modifier le mot de passe","Aggiorna password"],
  saving: ["Saving…","Salvando…","Guardando…","Wird gespeichert…","Enregistrement…","Salvataggio…"],
  saved: ["Password updated","Senha atualizada","Contraseña actualizada","Passwort geändert","Mot de passe modifié","Password aggiornata"],
  redirect: ["Opening your studio…","Abrindo seu estúdio…","Abriendo tu estudio…","Studio wird geöffnet…","Ouverture du studio…","Apertura dello studio…"],
  choose: ["Choose a strong password for your account.","Escolha uma senha forte para sua conta.","Elige una contraseña segura.","Wähle ein sicheres Passwort.","Choisissez un mot de passe sûr.","Scegli una password sicura."],
  mismatch: ["Passwords do not match.","As senhas não coincidem.","Las contraseñas no coinciden.","Die Passwörter stimmen nicht überein.","Les mots de passe ne correspondent pas.","Le password non coincidono."],
  expired: ["This link has expired or was already used.","Esse link expirou ou já foi usado.","Este enlace caducó o ya se usó.","Der Link ist abgelaufen oder wurde bereits verwendet.","Ce lien a expiré ou a déjà été utilisé.","Il link è scaduto o è già stato usato."],
  request: ["Request a new link","Pedir novo link","Pedir otro enlace","Neuen Link anfordern","Demander un nouveau lien","Richiedi un altro link"],
  verifying: ["Checking your reset link…","Verificando seu link…","Comprobando tu enlace…","Link wird geprüft…","Vérification du lien…","Verifica del link…"],
  made: ["Made in Kineo","Feito na Kineo","Hecho en Kineo","Mit Kineo erstellt","Créé avec Kineo","Creato con Kineo"],
  checkout: ["Continue to secure checkout","Ir para o pagamento seguro","Ir al pago seguro","Weiter zur sicheren Zahlung","Continuer vers le paiement sécurisé","Vai al pagamento sicuro"],
  purchase: ["Your plan is saved. Sign in to continue to checkout.","Seu plano está salvo. Entre para continuar o pagamento.","Tu plan está guardado. Entra para seguir con el pago.","Dein Tarif ist gespeichert. Melde dich an, um zu bezahlen.","Votre offre est enregistrée. Connectez-vous pour régler.","Il tuo piano è salvato. Accedi per continuare il pagamento."],
  finish: ["Continue your purchase","Continue sua compra","Continúa tu compra","Kauf fortsetzen","Poursuivez votre achat","Continua l’acquisto"],
  resetCheckout: ["After resetting your password, return to checkout.","Depois de trocar a senha, volte ao pagamento.","Después de cambiar la contraseña, vuelve al pago.","Nach dem Zurücksetzen geht es zur Kasse.","Après la réinitialisation, revenez au paiement.","Dopo il cambio password, torna al pagamento."],
  open: ["Open the editor","Abrir o editor","Abrir el editor","Editor öffnen","Ouvrir l’éditeur","Apri l’editor"],
  ready: ["Your draft is ready","Seu rascunho está pronto","Tu borrador está listo","Dein Entwurf ist bereit","Votre brouillon est prêt","La tua bozza è pronta"],
  again: ["Use the same browser to continue your draft.","Use o mesmo navegador para retomar o rascunho.","Usa el mismo navegador para retomar tu borrador.","Öffne den Entwurf im selben Browser.","Reprenez votre brouillon dans le même navigateur.","Usa lo stesso browser per riprendere la bozza."],
} as const

export const authLanguages = ['en', 'pt', 'es', 'de', 'fr', 'it'] as const
export function accountLocale(code: unknown) {
  return authLanguages.find(lang => lang === code) ?? 'en'
}
export function accountWords(code: unknown) {
  const index = authLanguages.indexOf(accountLocale(code))
  return (key: keyof typeof words): string => words[key][index]
}
export function accountError(error: string, copy: ReturnType<typeof accountWords>) {
  if (/invalid login|invalid email or password|credentials/i.test(error)) return copy('invalid')
  if (/disposable|permanent email/i.test(error)) return copy('permanent')
  if (/match/i.test(error)) return copy('mismatch')
  if (/rate limit|too many|after .*seconds/i.test(error)) return copy('wait')
  if (/at least 6/i.test(error)) return copy('minimum')
  if (/expired|already used/i.test(error)) return copy('expired')
  if (/confirmed|confirm.*email/i.test(error)) return copy('check')
  if (/webview|in-app browser|inside app browser|TikTok/i.test(error)) return copy('embedded')
  if (/network|connection|fetch|timeout/i.test(error)) return copy('connection')
  return copy('problem')
}
