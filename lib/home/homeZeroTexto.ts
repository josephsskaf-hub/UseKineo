import { useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'

// Só o texto novo desta home. O que o site já traduz continua saindo do dicionário de sempre.
export const TEXTO_ZERO: Readonly<Record<string, readonly [pt: string, es: string, de: string, fr: string, it: string]>> = {
  'A whale rises beside a sailor who stopped believing.': ['Uma baleia surge ao lado de um marinheiro que já não acreditava.', 'Una ballena emerge junto a un marinero que había dejado de creer.', 'Ein Wal taucht neben einem Seemann auf, der nicht mehr glaubte.', 'Une baleine surgit près d’un marin qui n’y croyait plus.', 'Una balena emerge accanto a un marinaio che non credeva più.'],
  'A tiger runs out of the winter forest, straight at you.': ['Um tigre sai correndo da floresta de inverno, direto para você.', 'Un tigre sale corriendo del bosque invernal, directo hacia ti.', 'Ein Tiger stürmt aus dem Winterwald, direkt auf dich zu.', 'Un tigre jaillit de la forêt d’hiver, droit sur vous.', 'Una tigre esce di corsa dal bosco d’inverno, dritta verso di te.'],
  'The last astronaut walks toward a planet that should not be there.': ['O último astronauta caminha até um planeta que não devia estar ali.', 'El último astronauta camina hacia un planeta que no debería estar ahí.', 'Der letzte Astronaut geht auf einen Planeten zu, der nicht da sein dürfte.', 'Le dernier astronaute marche vers une planète qui ne devrait pas être là.', 'L’ultimo astronauta cammina verso un pianeta che non dovrebbe esserci.'],
  'A little fox crosses the night sky on a paper bird.': ['Uma raposinha cruza o céu da noite num pássaro de papel.', 'Una zorrita cruza el cielo nocturno en un pájaro de papel.', 'Ein kleiner Fuchs fliegt auf einem Papiervogel durch die Nacht.', 'Un petit renard traverse la nuit sur un oiseau de papier.', 'Una piccola volpe attraversa la notte su un uccello di carta.'],
  'An old robot finds the last green leaf in the world.': ['Um velho robô encontra a última folha verde do mundo.', 'Un viejo robot encuentra la última hoja verde del mundo.', 'Ein alter Roboter findet das letzte grüne Blatt der Welt.', 'Un vieux robot trouve la dernière feuille verte du monde.', 'Un vecchio robot trova l’ultima foglia verde del mondo.'],
  'A girl with a lantern wakes the giant of the forest.': ['Uma menina com uma lanterna acorda o gigante da floresta.', 'Una niña con un farol despierta al gigante del bosque.', 'Ein Mädchen mit Laterne weckt den Riesen des Waldes.', 'Une fillette à la lanterne réveille le géant de la forêt.', 'Una bambina con la lanterna sveglia il gigante del bosco.'],
  'Inside a ship as big as a city.': ['Dentro de um navio do tamanho de uma cidade.', 'Dentro de un barco tan grande como una ciudad.', 'Im Inneren eines Schiffs, groß wie eine Stadt.', 'À l’intérieur d’un navire grand comme une ville.', 'Dentro una nave grande come una città.'],
  'Kineo AI Video Generator: turn an idea or script into a narrated AI film': ['Kineo, gerador de vídeo com IA: transforme uma ideia ou roteiro em um filme narrado', 'Kineo, generador de video con IA: convierte una idea o un guion en una película narrada', 'Kineo KI-Videogenerator: aus einer Idee oder einem Skript wird ein erzählter Film', 'Kineo, générateur de vidéo IA : transformez une idée ou un script en film narré', 'Kineo, generatore di video IA: trasforma un’idea o un testo in un film narrato'],
  'Generate video': ['Gerar vídeo', 'Generar video', 'Video erstellen', 'Générer la vidéo', 'Genera video'],
  'Type your idea': ['Escreva sua ideia', 'Escribe tu idea', 'Schreib deine Idee', 'Écrivez votre idée', 'Scrivi la tua idea'],
  'Your film idea or script': ['Sua ideia de filme ou roteiro', 'Tu idea de película o guion', 'Deine Filmidee oder dein Skript', 'Votre idée de film ou votre script', 'La tua idea di film o il testo'],
  'Your cartoon idea': ['Sua ideia de desenho', 'Tu idea de dibujo animado', 'Deine Cartoon-Idee', 'Votre idée de dessin animé', 'La tua idea di cartone'],
  'Your idea': ['Sua ideia', 'Tu idea', 'Deine Idee', 'Votre idée', 'La tua idea'],
  Realistic: ['Realista', 'Realista', 'Realistisch', 'Réaliste', 'Realistico'],
  Cartoon: ['Desenho', 'Dibujo', 'Cartoon', 'Dessin animé', 'Cartone'],
  Create: ['Criar', 'Crear', 'Erstellen', 'Créer', 'Crea'],
  Watch: ['Assistir', 'Ver', 'Ansehen', 'Regarder', 'Guarda'],
  'Pause the films': ['Pausar os filmes', 'Pausar las películas', 'Filme anhalten', 'Mettre les films en pause', 'Metti in pausa i film'],
  'Play the films': ['Tocar os filmes', 'Reproducir las películas', 'Filme abspielen', 'Lire les films', 'Riproduci i film'],
  Close: ['Fechar', 'Cerrar', 'Schließen', 'Fermer', 'Chiudi'],
  'Choose a scene': ['Escolha uma cena', 'Elige una escena', 'Szene wählen', 'Choisir une scène', 'Scegli una scena'],
  'From idea to posted Short in 3 steps.': ['Da ideia ao Short publicado em 3 passos.', 'De la idea al Short publicado en 3 pasos.', 'Von der Idee zum fertigen Short in 3 Schritten.', 'De l’idée au Short publié en 3 étapes.', 'Dall’idea allo Short pubblicato in 3 passi.'],
  'Type a topic': ['Escreva um tema', 'Escribe un tema', 'Thema eingeben', 'Écrivez un sujet', 'Scrivi un tema'],
  'One line, or paste your own script.': ['Uma linha, ou cole o seu roteiro.', 'Una línea, o pega tu propio guion.', 'Eine Zeile, oder füge dein Skript ein.', 'Une ligne, ou collez votre script.', 'Una riga, oppure incolla il tuo testo.'],
  'Kineo builds it': ['A Kineo monta', 'Kineo lo crea', 'Kineo baut es', 'Kineo le crée', 'Kineo lo crea'],
  'Script, voiceover, footage and captions.': ['Roteiro, narração, cenas e legendas.', 'Guion, narración, escenas y subtítulos.', 'Skript, Stimme, Szenen und Untertitel.', 'Script, voix, images et sous-titres.', 'Testo, voce, scene e sottotitoli.'],
  'Download & post': ['Baixe e publique', 'Descarga y publica', 'Laden und posten', 'Téléchargez et publiez', 'Scarica e pubblica'],
  'Ready for YouTube, TikTok and Reels.': ['Pronto para YouTube, TikTok e Reels.', 'Listo para YouTube, TikTok y Reels.', 'Bereit für YouTube, TikTok und Reels.', 'Prêt pour YouTube, TikTok et Reels.', 'Pronto per YouTube, TikTok e Reels.'],
  'Made with Kineo': ['Feito com a Kineo', 'Hecho con Kineo', 'Mit Kineo gemacht', 'Fait avec Kineo', 'Fatto con Kineo'],
  'Create with Kineo': ['Crie com a Kineo', 'Crea con Kineo', 'Mit Kineo erstellen', 'Créer avec Kineo', 'Crea con Kineo'],
  Films: ['Filmes', 'Películas', 'Filme', 'Films', 'Film'],
  Cartoons: ['Desenhos', 'Dibujos', 'Cartoons', 'Dessins animés', 'Cartoni'],
  'Install Kineo': ['Instalar Kineo', 'Instalar Kineo', 'Kineo installieren', 'Installer Kineo', 'Installa Kineo'],
  'Use this idea': ['Usar esta ideia', 'Usar esta idea', 'Idee verwenden', 'Utiliser cette idée', 'Usa questa idea'],
  'Make a cartoon': ['Fazer um desenho', 'Crear un dibujo', 'Cartoon erstellen', 'Créer un dessin animé', 'Crea un cartone'],
  'A narrated film from one idea or script': ['Um filme narrado a partir de uma ideia ou roteiro', 'Una película narrada a partir de una idea o un guion', 'Ein erzählter Film aus einer Idee oder einem Skript', 'Un film narré à partir d’une idée ou d’un script', 'Un film narrato da un’idea o un testo'],
  'Turn one character into a series': ['Transforme um personagem em uma série', 'Convierte un personaje en una serie', 'Mach aus einer Figur eine Serie', 'Faites d’un personnage une série', 'Trasforma un personaggio in una serie'],
  'Make films from the chat': ['Faça filmes direto da conversa', 'Crea películas desde el chat', 'Filme direkt aus dem Chat', 'Créez des films depuis le chat', 'Crea film dalla chat'],
  'How many films a month?': ['Quantos filmes por mês?', '¿Cuántas películas al mes?', 'Wie viele Filme im Monat?', 'Combien de films par mois ?', 'Quanti film al mese?'],
  Monthly: ['Mensal', 'Mensual', 'Monatlich', 'Mensuel', 'Mensile'],
  Annual: ['Anual', 'Anual', 'Jährlich', 'Annuel', 'Annuale'],
  Billing: ['Cobrança', 'Facturación', 'Abrechnung', 'Facturation', 'Fatturazione'],
  'film a month': ['filme por mês', 'película al mes', 'Film im Monat', 'film par mois', 'film al mese'],
  'films a month': ['filmes por mês', 'películas al mes', 'Filme im Monat', 'films par mois', 'film al mese'],
  'or {n} Shorts of {s} s': ['ou {n} Shorts de {s} s', 'o {n} Shorts de {s} s', 'oder {n} Shorts mit {s} s', 'ou {n} Shorts de {s} s', 'o {n} Short da {s} s'],
  '/year': ['/ano', '/año', '/Jahr', '/an', '/anno'],
  'For your first AI videos.': ['Para os seus primeiros vídeos com IA.', 'Para tus primeros videos con IA.', 'Für deine ersten KI-Videos.', 'Pour vos premières vidéos IA.', 'Per i tuoi primi video IA.'],
  'For creators who post every week.': ['Para quem publica toda semana.', 'Para quienes publican cada semana.', 'Für alle, die jede Woche posten.', 'Pour ceux qui publient chaque semaine.', 'Per chi pubblica ogni settimana.'],
  'For brands, agencies and daily posting.': ['Para marcas, agências e posts diários.', 'Para marcas, agencias y publicación diaria.', 'Für Marken, Agenturen und tägliche Posts.', 'Pour les marques, les agences et un rythme quotidien.', 'Per brand, agenzie e post quotidiani.'],
  '{n} credits every month.': ['{n} créditos todo mês.', '{n} créditos cada mes.', '{n} Credits jeden Monat.', '{n} crédits chaque mois.', '{n} crediti ogni mese.'],
  'Select Starter': ['Escolher Starter', 'Elegir Starter', 'Starter wählen', 'Choisir Starter', 'Scegli Starter'],
  'Get Creator': ['Assinar Creator', 'Elegir Creator', 'Creator holen', 'Prendre Creator', 'Prendi Creator'],
  'Select Studio': ['Escolher Studio', 'Elegir Studio', 'Studio wählen', 'Choisir Studio', 'Scegli Studio'],
  'Standard 60 s films, using the credits of each month. Cancel anytime.': ['Filmes padrão de 60 s, com os créditos de cada mês. Cancele quando quiser.', 'Películas estándar de 60 s, con los créditos de cada mes. Cancela cuando quieras.', 'Standardfilme mit 60 s, mit den Credits des Monats. Jederzeit kündbar.', 'Films standard de 60 s, avec les crédits du mois. Annulez à tout moment.', 'Film standard da 60 s, con i crediti di ogni mese. Annulla quando vuoi.'],
}
const COLUNA: Readonly<Record<string, number>> = { pt: 0, es: 1, de: 2, fr: 3, it: 4 }

export function useTextoZero() {
  const idioma = useInterfaceLanguage()
  const copia = useUiCopy()
  return (en: string) => {
    const coluna = COLUNA[idioma]
    return (coluna === undefined ? undefined : TEXTO_ZERO[en]?.[coluna]) ?? copia(en)
  }
}
