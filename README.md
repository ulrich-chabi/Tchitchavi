# Tchitchavi

Plateforme de démonstration de mangas, BD, comics et webtoons créés par des talents africains. Le projet suit le Workflow Digital et avance par tranches. Le premier parcours couvre l’accueil, la découverte, la fiche d’œuvre et un aperçu de lecture.

## État actuel

- Accueil responsive, filtres de recherche par texte, genre, format, langue, pays et tranche de prix, avec tri par prix.
- 25 œuvres et 12 créateurs inventés, marqués comme données de démonstration.
- Couvertures et pages d’aperçu composées de formes originales.
- Pages de fiche et de lecture; le backend Supabase configuré fournit les aperçus via des URL signées de courte durée.
- PWA installable et navigation SPA pour les hébergeurs statiques; le service worker ne cache que l’application statique, jamais les API ou pages d’œuvre.
- Inscription et connexion par courriel avec Supabase Auth; les profils lecteur sont créés à l’inscription par un déclencheur SQL. La bibliothèque du lecteur affiche ses achats et sa progression; la lecture propose un défilement vertical ou page par page.
- Profil créateur public depuis la fiche d’œuvre et suivi par les lecteurs connectés; les œuvres associées sont listées depuis le catalogue.
- Espace créateur : création d’un profil, préparation et publication de plusieurs chapitres, choix d’un chapitre gratuit, aperçu gratuit des trois premières pages du premier chapitre et saisie de prix XOF/NGN/KES/EUR/USD par le créateur; aucune conversion n’est calculée automatiquement. Les fichiers privés utilisent un chemin détenu par le créateur et des politiques Storage dédiées.
- Favoris accessibles aux lecteurs connectés sur les œuvres du catalogue Supabase.
- Commentaires modérés par statut sur les fiches connectées; les œuvres retirées du catalogue restent accessibles à leurs acheteurs confirmés.
- Notes et avis des lecteurs vérifiés après achat; les avis de démonstration ne sont pas affichés comme preuve sociale.
- Signalement d’une œuvre depuis sa fiche et file de modération admin pour archiver/réactiver une œuvre ou traiter/clore le dossier; politiques RLS requièrent le rôle admin côté base.
- Centre de confiance en français et anglais : conditions, remboursements, confidentialité, règles de contenu, droits d’auteur et repères créateurs. Chaque page porte un avis de brouillon et les points à valider; elles ne sont pas des conditions juridiques prêtes à publier.
- Assistance IA facultative derrière l’Edge Function : suggestions de lecture, aide à la description/mots-clés et brouillons de traduction FR/EN à corriger par le créateur. Sans clés IA, les exemples sont signalés et aucune traduction fictive n’est enregistrée.
- Schéma Supabase versionné avec RLS pour le catalogue et les principaux domaines lecteur/créateur; stockage des couvertures/avatars public et des pages privé.
- La migration 009 limite les modifications de contenu publié et impose à la base la présence de pages avant publication; un créateur peut préparer un nouveau chapitre brouillon pour une œuvre déjà publiée.
- Les achats sont simulés côté serveur quand ils sont explicitement activés; aucune transaction réelle n’est effectuée. La bibliothèque affiche les œuvres acquises.
- L’espace créateur permet de préparer plusieurs chapitres; le tableau résume les ventes et soldes. Le créateur peut demander un retrait sur son solde disponible et consulter son historique; l’administration valide d’abord les revenus en attente, approuve/refuse les demandes, et enregistre le versement manuel. Les minimums du prototype sont de 1 000 unités XOF/NGN/KES et 10 EUR/USD.
- L’administration peut ajuster les minimums par devise et la commission entre 0 et 100 %; chaque changement est journalisé. Les valeurs par défaut sont des paramètres de démonstration, pas des engagements commerciaux.
- Pass lecture simulé de 30 jours, sans renouvellement automatique; l’administration choisit les œuvres admissibles et règle un tarif distinct par devise. L’accès aux pages est revérifié côté Edge Function à chaque lecture; l’achat à vie reste indépendant. Le calcul d’une répartition de revenu Pass aux créateurs reste à construire; le prix Pass n’est pas un revenu créateur.
- Les services d’IA restent à construire; le contenu du centre de confiance doit encore être validé et complété pour les pays retenus.
- Le sélecteur français/anglais existe, mais certaines légendes et informations du catalogue restent en français.

## Prérequis

- Node.js 22.18 ou plus récent, npm.
- Un projet Supabase pour connecter le backend. Le site fonctionne également sans projet configuré, en mode démo local.

## Démarrage local

1. Installer les dépendances : **npm install**
2. Lancer le site en mode local : **npm run dev**
3. Construire le site statique : **npm run build**
4. Servir le build localement : **npm run preview**

Sans variables Supabase, le site utilise le catalogue local de démonstration. Avec une URL et une clé Supabase configurées, le catalogue vient de la base; les erreurs du backend restent visibles et ne basculent pas silencieusement vers les données de démonstration.

## Configurer Supabase

1. Créer un projet Supabase dans une région à choisir pour la zone de lancement; les juridictions précises restent à confirmer.
2. Copier l’URL du projet et la clé **publishable** dans **.env.local**, à partir de **.env.example**.
3. Installer la CLI Supabase selon la documentation officielle, puis lier le dépôt avec **supabase login** et **supabase link --project-ref <reference-du-projet>**.
4. Appliquer les migrations versionnées : **supabase db push**.
5. Déployer les fonctions : **supabase functions deploy get-preview-pages**, **supabase functions deploy create-checkout**, **supabase functions deploy create-pass-subscription** et **supabase functions deploy ai-assistant**.
6. Dans les secrets de l’environnement Edge Functions, configurer **PAYMENT_PROVIDER=simulated**, **ALLOW_SIMULATED_PAYMENTS=true** et **PREVIEW_RPM_LIMIT=60**, puis ajuster les limites. Ce drapeau autorise aussi les activations de Pass simulées sans débit réel. Pour activer l’IA, ajouter **AI_API_KEY**, **AI_MODEL** et l’URL complète **AI_API_URL** (par défaut OpenAI Chat Completions) avec un fournisseur compatible, par exemple via **supabase secrets set AI_API_KEY=… AI_MODEL=… AI_API_URL=…**. Le fournisseur reçoit seulement les textes ou métadonnées acceptés dans l’interface. Sans les deux premiers secrets, les descriptions et traductions sont des exemples clairement marqués; les suggestions utilisent le genre et le format. Supabase fournit la clé de service à l’environnement Edge; ne jamais la mettre dans une variable VITE_, le dépôt ou le navigateur.
7. Démarrer le front avec **npm run dev**.

Les buckets sont créés par la migration : **work-covers** et **avatars** sont publics; **work-pages** est privé. La fonction get-preview-pages vérifie le statut de l’œuvre, le chapitre, l’aperçu gratuit ou l’achat avant de fournir une URL signée valable 90 secondes. Aucune politique client n’accorde de lecture directe du bucket privé.

La fonction limite les demandes à **60 par minute et par compte ou adresse réseau** par défaut (valeur provisoire), et borne le corps reçu à 2 Ko et la réponse à 12 pages. Le compteur conserve une empreinte HMAC de l’identité, pas l’adresse réseau en clair. Pour changer la limite, régler le secret Edge Function **PREVIEW_RPM_LIMIT** (entier de 1 à 10000) avant déploiement. Après un achat simulé, la fonction renvoie un indicateur d’accès et le lecteur affiche un filigrane avec l’ID de l’acheteur.

Pour activer les comptes, régler dans Supabase Auth les URL de site et de redirection correspondant à l’hébergement, ainsi que la confirmation d’adresse selon la politique souhaitée. Le formulaire prend en charge l’inscription, la connexion par courriel et la récupération de mot de passe. Google OAuth n’est pas configuré.

L’assistance créateur peut proposer une description et des mots-clés; les auteurs peuvent envoyer des lignes de bulles pour une traduction FR/EN, puis corriger, valider ou refuser le brouillon. Seule une traduction validée peut apparaître au lecteur. Avant l’envoi de notes ou de bulles au fournisseur configuré, l’interface demande un consentement. Les suggestions de lecture n’utilisent que les métadonnées publiques de l’œuvre sélectionnée et demandent aussi le consentement avant un appel IA. Les textes envoyés, le fournisseur et les transferts doivent être approuvés dans la politique de confidentialité avant toute ouverture publique.

## Charger et nettoyer les données fictives

1. Renseigner **.env.local** avec **VITE_SUPABASE_URL**, **SUPABASE_SERVICE_ROLE_KEY** et, si souhaité, **VITE_SUPABASE_PUBLISHABLE_KEY**.
2. Appliquer d’abord les migrations Supabase.
3. Choisir explicitement ce projet de démonstration en ajoutant **TCHITCHAVI_DEMO_MUTATIONS=approved** à `.env.local`, puis charger les œuvres, comptes, achats, genres et pages fictives : **npm run seed**.
4. Supprimer les enregistrements et fichiers fictifs du script ainsi que ses trois comptes temporaires : **npm run seed:clean**. Garder le même opt-in uniquement le temps de l’opération.

Le script nécessite une clé serveur uniquement dans le processus local qui charge/nettoie les données. Il crée **tchitchavi.demo.reader@example.com**, **tchitchavi.demo.creator@example.com** et **tchitchavi.demo.admin@example.com**, avec des mots de passe aléatoires imprimés une fois dans le terminal après le seed. Copier ces identifiants avant de fermer le terminal; un nouveau seed régénère les mots de passe. Le compte créateur reçoit le rôle, puis peut créer son profil public; l’admin de démonstration ne doit exister que sur un projet de test isolé. Les prix NGN/KES/EUR/USD sont des valeurs fictives indépendantes, pas des conversions ni des tarifs commerciaux.

## Déploiement statique

- Commande de build : **npm run build**
- Dossier à publier : **dist**
- Vercel : **vercel.json**
- Netlify : **netlify.toml** (ou **public/_redirects**)
- Cloudflare Pages : **public/_redirects**
- PWA : manifeste public et service worker natif dans public/; les lectures hors ligne chiffrées ne sont pas encore implémentées.
- Domaine personnalisé, HTTPS, URL de redirection Auth et réglage final de la région restent à configurer dans les consoles concernées.

## Paiements, IA et lancement réel

Le parcours d’achat simulé passe par une Edge Function; la base crée l’achat, la bibliothèque et le crédit créateur en attente dans une transaction, sans débit externe. Il est désactivé tant que **ALLOW_SIMULATED_PAYMENTS=true** n’a pas été posé explicitement dans les secrets Edge. Ce n’est pas un paiement réel et aucun fournisseur ou webhook marchand n’est encore intégré. Les retraits sont suivis en base et les paiements restent manuels hors plateforme; aucun transfert réel n’est déclenché. Les services d’IA, remboursements, validation juridique des pages de confiance et recette complète de lancement restent à compléter.

Avant un lancement réel : suivre **AVANT_LANCEMENT.md** et **LANCEMENT_REEL.md**, sélectionner les pays d’ouverture, vérifier les fournisseurs disponibles dans chaque pays, valider le contrat créateur et les obligations fiscales, préciser les transferts de données et les durées de conservation, puis effectuer la recette sécurité, accessibilité, paiement test, sauvegarde/restauration et appareils.

