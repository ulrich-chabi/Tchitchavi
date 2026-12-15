# Tchitchavi

Plateforme de démonstration de mangas, BD, comics et webtoons créés par des talents africains. Le projet suit le Workflow Digital et avance par tranches. Le premier parcours couvre l’accueil, la découverte, la fiche d’œuvre et un aperçu de lecture.

## État actuel

- Accueil responsive, filtres de recherche par texte, genre, format, langue, pays et tranche de prix; tri par popularité (achats confirmés non fictifs), nouveautés et prix. Le classement ne révèle ni le nombre d’achats ni l’identité des lecteurs.
- URL directe `/decouvrir` pour le catalogue et écran 404 bilingue pour les adresses inconnues, avec recherche d’œuvre et retours vers le catalogue ou l’accueil.
- Chaque fiche d’œuvre a une URL partageable `/oeuvre/<titre>/<id>`; le titre fournit un repère lisible, l’identifiant stable garde le lien valable si le titre change, et les hébergeurs statiques renvoient les liens profonds vers l’application.
- 25 œuvres et 12 créateurs inventés, marqués comme données de démonstration.
- Couvertures et pages d’aperçu composées de formes originales.
- Pages de fiche et de lecture; le backend Supabase configuré fournit les aperçus via des URL signées de courte durée.
- PWA avec icônes PNG 192/512 pour les navigateurs Chromium, icône Apple 180 et icône SVG; le service worker met en cache le shell statique, jamais les API ou pages d’œuvre.
- Navigation clavier : lien d’évitement vers le contenu principal, focus visible sur les liens et commande de menu avec état ouvert/fermé annoncé; la langue du document suit le sélecteur FR/EN.
- Inscription et connexion par courriel avec Supabase Auth; les profils lecteur sont créés à l’inscription par un déclencheur SQL. La bibliothèque du lecteur affiche ses achats et sa progression; la lecture propose un défilement vertical ou page par page.
- Un chapitre déjà acheté peut être téléchargé pour lecture hors ligne. Les pages sont chiffrées avec AES-GCM dans IndexedDB; la clé non extractible est conservée dans le stockage local du compte, la progression hors ligne est reprise, et les téléchargements se lisent ou se suppriment depuis le compte. Le serveur exige un achat confirmé pour signer ces pages; les Pass et aperçus gratuits ne sont pas téléchargeables.
- Le lecteur permet d’agrandir le texte de l’interface de lecture; le choix est conservé dans le navigateur.
- Le mode sombre/clair est conservé sur l’appareil et appliqué aux contrôles natifs du navigateur.
- À la création d’une œuvre, le créateur peut choisir aucun effet, un fondu discret ou un glissement des planches. Le lecteur peut désactiver l’effet; les préférences système de mouvement réduit sont respectées.
- Le mode économie de données du lecteur charge une seule planche à la fois au lieu du défilement vertical et mémorise ce choix sur l’appareil.
- Profil créateur public depuis la fiche d’œuvre et suivi par les lecteurs connectés; les œuvres associées sont listées depuis le catalogue.
- Les profils créateurs publiés affichent leur biographie et leur pays issus de Supabase, sans exposer l’identifiant de compte.
- La page d’accueil met en avant jusqu’à six créateurs du catalogue; leurs profils publics ont une URL partageable `/?createur=<nom>` et proposent le suivi aux lecteurs connectés. Le bloc distingue explicitement les profils fictifs de démonstration.
- Les lecteurs qui suivent un créateur reçoivent une notification dans leur compte lors de la publication d’un nouveau chapitre; elle ouvre directement sa fiche de lecture.
- Espace créateur : création d’un profil, préparation et publication de plusieurs chapitres, choix d’un chapitre gratuit, aperçu gratuit des trois premières pages du premier chapitre et saisie de prix XOF/NGN/KES/EUR/USD par le créateur; aucune conversion n’est calculée automatiquement. Les fichiers privés utilisent un chemin détenu par le créateur et des politiques Storage dédiées.
- Ressources créateur : guide de préparation d’une publication, repères de tarification et modèle de contrat téléchargeable. Le modèle est un brouillon à adapter et faire valider localement avant tout usage commercial.
- Les créateurs peuvent sélectionner un PDF par chapitre; le navigateur le convertit en planches WebP avant l’envoi, et le moteur PDF est chargé uniquement à l’import. Limites actuelles : 50 Mo par PDF, 80 pages par chapitre, 15 Mo par page et 80 Mo au total. Aucun PDF source n’est transmis au stockage.
- Les créateurs peuvent proposer une œuvre publiée à la « Sélection Tchitchavi »; l’administration approuve ou refuse la demande avec un retour. Seules les œuvres validées alimentent cette section de l’accueil, et la mise en archive les en retire.
- Favoris accessibles aux lecteurs connectés sur les œuvres du catalogue Supabase.
- Étagères personnelles privées par défaut; le lecteur peut rendre une liste publique, copier son lien, la partager, puis la repasser en privé. La page publique ne révèle pas l’identité du propriétaire.
- Profil lecteur public facultatif avec identifiant choisi, nom affiché et courte présentation. Il ne montre que les étagères que la personne a elle-même partagées; courriel, favoris, achats et progression ne sont pas publiés.
- Parrainage par code : un nouveau lecteur associe un code avant son premier achat. Après le premier achat confirmé, le parrain et le lecteur reçoivent chacun un crédit fixe dans la devise de l’achat. Les montants XOF/NGN/KES/EUR/USD sont à 0 par défaut et réglables par l’admin; à 0, aucun crédit n’est accordé. Les crédits sont appliqués automatiquement aux achats simulés d’œuvres complètes dans la même devise; les achats de chapitres et packs ne consomment pas encore ces crédits.
- Commentaires modérés par statut sur les fiches connectées; les œuvres retirées du catalogue restent accessibles à leurs acheteurs confirmés.
- Notes et avis des lecteurs vérifiés après achat; les avis de démonstration ne sont pas affichés comme preuve sociale.
- Signalement d’une œuvre depuis sa fiche et file de modération admin pour archiver/réactiver une œuvre ou traiter/clore le dossier; politiques RLS requièrent le rôle admin côté base.
- Gestion admin des profils limitée aux rôles lecteur/créateur, avec motif obligatoire et journal d’audit. Les comptes admin ne peuvent être modifiés depuis cette interface; aucun courriel n’est exposé.
- Centre de confiance en français et anglais : conditions, remboursements, confidentialité, règles de contenu, droits d’auteur et repères créateurs. Chaque page porte un avis de brouillon et les points à valider; elles ne sont pas des conditions juridiques prêtes à publier.
- Assistance IA facultative derrière l’Edge Function : suggestions de lecture, aide à la description/mots-clés et brouillons de traduction FR/EN à corriger par le créateur. Sans clés IA, les exemples sont signalés et aucune traduction fictive n’est enregistrée.
- Schéma Supabase versionné avec RLS pour le catalogue et les principaux domaines lecteur/créateur; stockage des couvertures/avatars public et des pages privé.
- La migration 009 limite les modifications de contenu publié et impose à la base la présence de pages avant publication; un créateur peut préparer un nouveau chapitre brouillon pour une œuvre déjà publiée.
- Les achats sont simulés côté serveur quand ils sont explicitement activés; aucune transaction réelle n’est effectuée. La bibliothèque affiche les œuvres acquises.
- Les chapitres peuvent recevoir des prix par devise et être achetés séparément. Un droit d’achat de chapitre ne donne accès qu’à ses propres pages; l’achat de l’œuvre entière est refusé si un chapitre a déjà été acheté afin d’éviter une double facturation.
- Précommandes simulées sur brouillons payants : résumé et prix publics, contenu inaccessible avant publication, puis ajout automatique des réservations confirmées à la bibliothèque lors de la sortie. Aucun débit réel n’est effectué.
- Trois navigateurs maximum sont enregistrés pour les lectures payantes. Le lecteur peut révoquer une entrée depuis son compte. L’identifiant navigateur persistant peut être remplacé en effaçant les données locales; cette limite ne constitue pas une empreinte matérielle anti-fraude.
- Le profil créateur connecté propose un pourboire simulé en XOF, NGN, KES, EUR ou USD, avec minimum contrôlé côté serveur, refus de l’auto-soutien, commission et net ajouté au solde créateur en attente. Aucun débit réel n’est réalisé.
- Les créateurs peuvent publier un pack de deux à dix de leurs propres œuvres publiées, à un prix inférieur au total des prix dans la devise choisie. Un achat simulé ajoute chaque œuvre à la bibliothèque, crédite une seule fois le créateur, et refuse le pack si le lecteur possède déjà l’une des œuvres.
- L’espace créateur permet de préparer plusieurs chapitres; le tableau résume ventes et soldes, et trace les démarrages d’aperçu et achats quotidiens sur 30 jours. L’indicateur achats/aperçus est agrégé, sans identifiant de lecteur, et n’attribue pas un achat à une visite particulière. Le créateur peut demander un retrait sur son solde disponible et consulter son historique; l’administration valide d’abord les revenus en attente, approuve/refuse les demandes, et enregistre le versement manuel. Les minimums du prototype sont de 1 000 unités XOF/NGN/KES et 10 EUR/USD.
- L’administration peut ajuster les minimums par devise et la commission entre 0 et 100 %; chaque changement est journalisé. Les valeurs par défaut sont des paramètres de démonstration, pas des engagements commerciaux.
- Pass lecture simulé de 30 jours, sans renouvellement automatique; l’administration choisit les œuvres admissibles et règle un tarif distinct par devise. L’accès aux pages est revérifié côté Edge Function à chaque lecture; l’achat à vie reste indépendant. Le calcul d’une répartition de revenu Pass aux créateurs reste à construire; le prix Pass n’est pas un revenu créateur.
- Les fonctions IA du prototype sont présentes derrière une Edge Function; leur fournisseur, rétention, réglages de sécurité et résultats doivent être recettés. Le contenu du centre de confiance doit encore être validé et complété pour les pays retenus.
- Le choix FR/EN est mémorisé dans le navigateur. La découverte, les fiches, l’achat, l’authentification, les fonctions du lecteur, les signalements/avis, les formulaires créateur et les panneaux d’administration sont localisés, ainsi que les ressources, statistiques, retraits, packs, demandes éditoriales et outils IA du créateur. Les résumés narratifs des œuvres fictives restent dans leur langue d’origine lorsqu’ils sont en français.
- Les résultats observés et les scénarios qui restent à exécuter sont consignés dans **RECETTE_SITE.md**; l’état actuel ne constitue pas une autorisation de mise en production.

## Prérequis

- Node.js 22.18 ou plus récent, npm.
- Un projet Supabase pour connecter le backend. Le site fonctionne également sans projet configuré, en mode démo local.

## Démarrage local

1. Installer les dépendances : **npm install**
2. Lancer le site en mode local : **npm run dev**
3. Construire le site statique : **npm run build**
4. Exécuter les vérifications statiques des invariants : **npm test**
5. Servir le build localement : **npm run preview**

`npm test` utilise le module Node intégré et ne contacte aucun service. Il vérifie des invariants écrits dans les migrations et la configuration; il ne valide ni l’exécution SQL, ni les droits effectifs Supabase, ni les parcours navigateur.

**npm run edge:check** télécharge Deno via npx au premier lancement puis vérifie le typage et les imports des huit Edge Functions avant déploiement. Cela ne remplace pas leur recette sur une instance Supabase.

Sans variables Supabase, le site utilise le catalogue fictif local et son aperçu visuel de démonstration. L’authentification, la bibliothèque persistante, les achats et les fonctions créateur/admin ne sont alors pas disponibles. Pour les essayer, configurez Supabase et appliquez les migrations; les paiements restent simulés et requièrent `ALLOW_SIMULATED_PAYMENTS=true`. Avec Supabase configuré, les erreurs du backend restent visibles et ne basculent pas silencieusement vers les données de démonstration.

## Configurer Supabase

1. Créer un projet Supabase dans une région à choisir pour la zone de lancement; les juridictions précises restent à confirmer.
2. Copier l’URL du projet et la clé **publishable** dans **.env.local**, à partir de **.env.example**.
3. Installer la CLI Supabase selon la documentation officielle, puis lier le dépôt avec **supabase login** et **supabase link --project-ref <reference-du-projet>**.
4. Appliquer les migrations versionnées : **supabase db push**.
5. Déployer les fonctions : **supabase functions deploy get-preview-pages**, **supabase functions deploy create-checkout**, **supabase functions deploy payment-webhook**, **supabase functions deploy create-pass-subscription**, **supabase functions deploy create-preorder**, **supabase functions deploy create-chapter-checkout**, **supabase functions deploy create-bundle-checkout**, **supabase functions deploy create-tip** et **supabase functions deploy ai-assistant**. La fonction `create-checkout` prend en charge le mode `simulated` (avec crédit de parrainage) ainsi que les passerelles **FedaPay** (Bénin/UEMOA : MTN MoMo, Moov Money, Celtiis Cash, cartes) et **Wave Business** (XOF) ; `payment-webhook` vérifie les signatures cryptographiques (`X-FEDAPAY-SIGNATURE`, `Wave-Signature`, HMAC-SHA256) et garantit l’idempotence dans `private.payment_webhook_events`.
6. Dans les secrets de l’environnement Edge Functions, configurer **PAYMENT_PROVIDER** (`simulated` pour les tests sans débit, ou `fedapay` / `wave` en production avec **PUBLIC_SITE_URL**, **FEDAPAY_SECRET_KEY**, **FEDAPAY_WEBHOOK_SECRET**, **FEDAPAY_ENV=sandbox|live**, **WAVE_API_KEY**, **WAVE_WEBHOOK_SECRET**), **ALLOW_SIMULATED_PAYMENTS=true** (en démonstration uniquement), **PREVIEW_RPM_LIMIT=60** et **CORS_ALLOWED_ORIGINS** avec les origines HTTPS exactes du front, puis ajuster les limites. Les origines sont séparées par des virgules; sans réglage, seules `http://localhost:5173` et `http://127.0.0.1:5173` sont admises. Les fonctions refusent les origines absentes de la liste et ne renvoient pas `Access-Control-Allow-Origin: *`. Ce drapeau autorise aussi les activations de Pass simulées sans débit réel. Pour activer l’IA, ajouter **AI_API_KEY**, **AI_MODEL** et l’URL complète **AI_API_URL** (par défaut OpenAI Chat Completions) avec un fournisseur compatible. Le fournisseur reçoit seulement les textes ou métadonnées acceptés dans l’interface. Sans les deux premiers secrets, les descriptions et traductions sont des exemples clairement marqués; les suggestions utilisent le genre et le format. Supabase fournit la clé de service à l’environnement Edge; ne jamais la mettre dans une variable VITE_, le dépôt ou le navigateur.
7. Démarrer le front avec **npm run dev**.

Les buckets sont créés par la migration : **work-covers** et **avatars** sont publics; **work-pages** est privé. La fonction get-preview-pages vérifie le statut de l’œuvre, le chapitre, l’aperçu gratuit ou l’achat avant de fournir une URL signée valable 90 secondes. Aucune politique client n’accorde de lecture directe du bucket privé.

La migration `20261213002500_public_work_popularity.sql` ajoute un classement public des œuvres par achats confirmés, sans exposer le nombre d’achats ni les identités des lecteurs. Appliquer les migrations avant d’utiliser le tri « Populaires ».

Pour vérifier le typage des Edge Functions avant déploiement, exécuter `deno check` sur leurs huit fichiers `index.ts`; la commande Windows reproduisible est consignée dans **RECETTE_SITE.md**. Ce contrôle ne remplace pas la recette Supabase.

La fonction limite les demandes à **60 par minute et par compte ou adresse réseau** par défaut (valeur provisoire) et borne le corps reçu à 2 Ko. Les liens de lecture ordinaires expirent après 90 secondes; ceux destinés à préparer un téléchargement hors ligne expirent après 10 minutes. Le compteur conserve une empreinte HMAC de l’identité, pas l’adresse réseau en clair. Pour changer la limite, régler **PREVIEW_RPM_LIMIT** (entier de 1 à 10000) avant déploiement. Après un achat simulé, la fonction renvoie un indicateur d’accès et le lecteur affiche un filigrane avec l’ID de l’acheteur.

Pour activer les comptes, régler dans Supabase Auth les URL de site et de redirection correspondant à l’hébergement, ainsi que la confirmation d’adresse selon la politique souhaitée. Le formulaire prend en charge l’inscription, la connexion par courriel et la récupération de mot de passe. Google OAuth n’est pas configuré.

L’assistance créateur peut proposer une description et des mots-clés; les auteurs peuvent envoyer des lignes de bulles pour une traduction FR/EN, puis corriger, valider ou refuser le brouillon. Seule une traduction validée peut apparaître au lecteur. Avant l’envoi de notes ou de bulles au fournisseur configuré, l’interface demande un consentement. Les suggestions de lecture n’utilisent que les métadonnées publiques de l’œuvre sélectionnée et demandent aussi le consentement avant un appel IA. Les textes envoyés, le fournisseur et les transferts doivent être approuvés dans la politique de confidentialité avant toute ouverture publique.

## Charger et nettoyer les données fictives

1. Renseigner **.env.local** avec **VITE_SUPABASE_URL**, **SUPABASE_SERVICE_ROLE_KEY** et, si souhaité, **VITE_SUPABASE_PUBLISHABLE_KEY**.
2. Appliquer d’abord les migrations Supabase.
3. Choisir explicitement ce projet de démonstration en ajoutant **TCHITCHAVI_DEMO_MUTATIONS=approved** à `.env.local`, puis charger les œuvres, comptes, achats, genres et pages fictives : **npm run seed**.
4. Supprimer les enregistrements et fichiers fictifs du script ainsi que ses trois comptes temporaires : **npm run seed:clean**. Garder le même opt-in uniquement le temps de l’opération. Le nettoyage vérifie d’abord les références avant de toucher Storage; il s’arrête si une ligne non fictive dépend d’une œuvre ou d’un créateur de démo. Un compte temporaire qui contient encore des données utilisateur est conservé, et sa raison est affichée.

Le script nécessite une clé serveur uniquement dans le processus local qui charge/nettoie les données. Il crée **tchitchavi.demo.reader@example.com**, **tchitchavi.demo.creator@example.com** et **tchitchavi.demo.admin@example.com**, avec des mots de passe aléatoires imprimés une fois dans le terminal après le seed. Copier ces identifiants avant de fermer le terminal; un nouveau seed régénère les mots de passe. Le compte créateur reçoit le rôle, puis peut créer son profil public; l’admin de démonstration ne doit exister que sur un projet de test isolé. Les prix NGN/KES/EUR/USD sont des valeurs fictives indépendantes, pas des conversions ni des tarifs commerciaux.

## Déploiement statique

- Commande de build : **npm run build**
- Dossier à publier : **dist**
- Vercel : **vercel.json**
- Netlify : **netlify.toml** (ou **public/_redirects**)
- Cloudflare Pages : **public/_redirects**
- PWA : manifeste public et service worker natif dans public/. Les icônes raster couvrent l’installation Chromium et l’écran d’accueil iOS; le service worker ne met en cache que l’application statique, tandis que les chapitres hors ligne restent chiffrés dans IndexedDB.
- Référencement : titres, descriptions et cartes de partage FR/EN suivent les pages publiques, les espaces privés et les vues de lecture passent en `noindex`, et les URL canoniques sont activées avec `VITE_PUBLIC_SITE_URL`. Le build génère alors `sitemap.xml` pour l’accueil et la découverte et y ajoute sa référence dans `robots.txt`.
- Domaine personnalisé, HTTPS, URL de redirection Auth et réglage final de la région restent à configurer dans les consoles concernées.

## Paiements, IA et lancement réel

Le parcours d’achat simulé passe par une Edge Function; la base crée l’achat, la bibliothèque et le crédit créateur en attente dans une transaction, sans débit externe. Il est désactivé tant que **ALLOW_SIMULATED_PAYMENTS=true** n’a pas été posé explicitement dans les secrets Edge. Ce n’est pas un paiement réel et aucun fournisseur ou webhook marchand n’est encore intégré. Les retraits sont suivis en base et les paiements restent manuels hors plateforme; aucun transfert réel n’est déclenché. Les services d’IA, remboursements, validation juridique des pages de confiance et recette complète de lancement restent à compléter.

Les créateurs peuvent ouvrir une précommande sur un brouillon payant. La fiche publique montre le résumé et le prix, mais aucune page ni chapitre n’est rendu accessible avant publication. Avec le mode simulé activé, la précommande n’entraîne aucun débit; à la publication, l’œuvre entre dans la bibliothèque et le revenu de démonstration passe en attente. Les lecteurs voient l’état de leurs précommandes dans leur compte. Ne pas interpréter ces enregistrements ni ces soldes comme des paiements réels.

Un créateur peut aussi fixer des prix par chapitre et par devise. L’Edge Function d’achat vérifie le chapitre et enregistre un achat simulé; la lecture vérifie le droit pour le chapitre demandé, sans ouvrir les autres chapitres payants. Si un lecteur achète un chapitre, l’achat de l’œuvre entière est bloqué pour éviter de lui facturer deux fois le même contenu. Ces parcours exigent les migrations à jour et `ALLOW_SIMULATED_PAYMENTS=true`; aucun débit n’a lieu.

Un créateur peut également publier un pack composé de ses propres œuvres déjà publiées. La base vérifie l’appartenance des œuvres et exige un prix de pack inférieur à leur total dans la devise sélectionnée. L’achat simulé est confirmé par `create-bundle-checkout`, ajoute chaque œuvre à la bibliothèque et crédite le portefeuille du créateur une seule fois après commission. Pour éviter les doubles facturations, le pack est refusé si le lecteur possède déjà un de ses titres. Aucun débit réel n’a lieu.

Le lecteur peut télécharger les pages d’un chapitre acheté. L’Edge Function revérifie l’achat et l’appareil autorisé, puis délivre des URL temporaires uniquement pour préparer le téléchargement. Les fichiers sont chiffrés localement avec une clé AES-GCM non extractible enregistrée dans IndexedDB; un téléchargement interrompu peut être repris et sa progression est locale. La clé reste sur ce navigateur : effacer ses données rend les téléchargements illisibles, et le navigateur peut évincer le stockage. Le chiffrement au repos ne constitue pas une protection DRM contre l’inspection du navigateur pendant la lecture.

Avant un lancement réel : suivre **AVANT_LANCEMENT.md** et **LANCEMENT_REEL.md**, sélectionner les pays d’ouverture, vérifier les fournisseurs disponibles dans chaque pays, valider le contrat créateur et les obligations fiscales, préciser les transferts de données et les durées de conservation, puis effectuer la recette sécurité, accessibilité, paiement test, sauvegarde/restauration et appareils.

