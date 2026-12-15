import { accountLocale, authLanguages } from './accountWords'

// The order matches authLanguages. Only reviewed copy is interpolated into HTML.
const messages = {
  subject: ["Welcome to Kineo","Boas-vindas à Kineo","Te damos la bienvenida a Kineo","Willkommen bei Kineo","Bienvenue sur Kineo","Benvenuto su Kineo"],
  hi: ["Hi,","Olá,","Hola,","Hallo,","Bonjour,","Ciao,"],
  intro: ["Your account is ready. Start with an idea or a script.","Sua conta está pronta. Comece com uma ideia ou um roteiro.","Tu cuenta está lista. Empieza con una idea o un guion.","Dein Konto ist bereit. Starte mit einer Idee oder einem Skript.","Votre compte est prêt. Commencez par une idée ou un scénario.","Il tuo account è pronto. Parti da un’idea o da un copione."],
  trial: ["Your free start","Seu primeiro teste","Tu prueba gratuita","Dein kostenloser Einstieg","Votre essai gratuit","La tua prova gratuita"],
  title: ["See your idea become a film","Transforme sua ideia em filme","Convierte tu idea en una película","Mach aus deiner Idee einen Film","Transformez votre idée en film","Trasforma la tua idea in un film"],
  credits: ["free credits","créditos grátis","créditos gratis","kostenlose Credits","crédits gratuits","crediti gratuiti"],
  country: ["in supported countries","nos países elegíveis","en los países admitidos","in unterstützten Ländern","dans les pays éligibles","nei paesi idonei"],
  enough: ["enough for your first {s}-second AI film","suficientes para o primeiro filme de {s} s com IA","suficientes para tu primera película de {s} s con IA","genug für deinen ersten KI-Film mit {s} Sekunden","assez pour un premier film IA de {s} s","sufficienti per il primo film con IA di {s} s"],
  start: ["towards your first AI film","para começar seu primeiro filme com IA","para empezar tu primera película con IA","für den Start deines ersten KI-Films","pour commencer votre premier film IA","per iniziare il tuo primo film con IA"],
  script: ["AI writes the script and the narration","A IA cria o roteiro e a narração","La IA prepara el guion y la narración","KI erstellt Skript und Erzähltext","L’IA prépare le scénario et la narration","L’IA crea il copione e la narrazione"],
  captions: ["Captions and music included","Legendas e música incluídas","Subtítulos y música incluidos","Untertitel und Musik inklusive","Sous-titres et musique inclus","Sottotitoli e musica inclusi"],
  camera: ["No camera or editing needed","Dispensa câmera e edição","Sin cámara ni edición","Keine Kamera oder Bearbeitung nötig","Sans caméra ni montage","Senza videocamera né montaggio"],
  watch: ["Watch your trial film before choosing a plan","Assista ao filme de teste antes de escolher um plano","Mira tu película de prueba antes de elegir un plan","Sieh dir deinen Testfilm vor der Tarifwahl an","Regardez le film d’essai avant de choisir une offre","Guarda il film di prova prima di scegliere un piano"],
  open: ["Open Kineo","Abrir a Kineo","Abrir Kineo","Kineo öffnen","Ouvrir Kineo","Apri Kineo"],
  mark: ["Trial films have a Kineo watermark. Paid plans remove it.","Filmes de teste têm a marca d’água da Kineo. Nos planos pagos ela é removida.","Los vídeos de prueba llevan la marca de agua de Kineo. Los planes de pago la eliminan.","Testfilme haben ein Kineo-Wasserzeichen. Im kostenpflichtigen Tarif entfällt es.","Les films d’essai portent un filigrane Kineo. Les offres payantes le retirent.","I film di prova hanno la filigrana Kineo. I piani a pagamento la rimuovono."],
  ask: ["Questions? Reply to this email.","Alguma dúvida? Responda a este e-mail.","¿Alguna duda? Responde a este correo.","Fragen? Antworte auf diese E-Mail.","Une question ? Répondez à cet e-mail.","Domande? Rispondi a questa email."],
  team: ["The Kineo Team","Equipe Kineo","Equipo de Kineo","Das Kineo-Team","L’équipe Kineo","Il team Kineo"],
} as const

export function welcomeCopy(value: unknown) {
  const locale = accountLocale(value)
  const index = authLanguages.indexOf(locale)
  return { locale, say: (key: keyof typeof messages) => messages[key][index] }
}

// Welcome mail may be opened on another device. Never include the script,
// guest draft reference, purchase URL, private token or user-supplied markup.
export function welcomePath(value: unknown) {
  if (typeof value === 'string') {
    const path = value.split(/[?#]/, 1)[0]
    if (/^\/create\/(?:film|cartoon|image|ads|clip)$/.test(path)) return path
  }
  return undefined
}
