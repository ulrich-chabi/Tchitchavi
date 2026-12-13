# Tchitchavi

Plateforme de démonstration de mangas, BD, comics et webtoons créés par des talents africains. Le projet suit le Workflow Digital et avance par tranches. Le premier parcours couvre l’accueil, la découverte, la fiche d’œuvre et un aperçu de lecture.

## État actuel

- Accueil responsive, filtres de recherche par texte, genre, format, langue, pays et tranche de prix, avec tri par prix.
- 25 œuvres et 12 créateurs inventés, marqués comme données de démonstration.
- Couvertures et pages d’aperçu composées de formes originales.
- Pages de fiche et de lecture; le backend Supabase configuré fournit les aperçus via des URL signées de courte durée.
- PWA installable et navigation SPA pour les hébergeurs statiques; le service worker ne cache que l’application statique, jamais les API ou pages d’œuvre.
- Inscription et connexion par courriel avec Supabase Auth; les profils lecteur sont créés à l’inscription par un déclencheur SQL. L’espace compte lit également les entrées de bibliothèque du lecteur connecté.
- Profil créateur public depuis la fiche d’œuvre et suivi par les lecteurs connectés; les œuvres associées sont listées depuis le catalogue.
- Espace créateur : création d’un profil, préparation d’un brouillon avec pages du premier chapitre, aperçu gratuit des trois premières pages et publication; les fichiers privés utilisent un chemin détenu par le créateur et des politiques Storage dédiées.
- Favoris accessibles aux lecteurs connectés sur les œuvres du catalogue Supabase.
- Commentaires modérés par statut sur les fiches connectées; les œuvres retirées du catalogue restent accessibles à leurs acheteurs confirmés.
- Schéma Supabase versionné avec RLS pour le catalogue et les principaux domaines lecteur/créateur; stockage des couvertures/avatars public et des pages privé.
- Le paiement, la bibliothèque interactive, les espaces créateur/admin, les fonctions IA et les documents de confiance détaillés restent à construire.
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
5. Déployer la fonction de lecture : **supabase functions deploy get-preview-pages**.
6. Dans les secrets de l’environnement Edge Functions, configurer **SUPABASE_SERVICE_ROLE_KEY**. Ne jamais mettre cette clé dans une variable VITE_, le dépôt ou le navigateur.
   Configurer aussi **PREVIEW_RPM_LIMIT=60** comme secret Edge Function, puis ajuster cette limite avant une mise en ligne.
7. Démarrer le front avec **npm run dev**.

Les buckets sont créés par la migration : **work-covers** et **avatars** sont publics; **work-pages** est privé. La fonction get-preview-pages vérifie le statut de l’œuvre, le chapitre, l’aperçu gratuit ou l’achat avant de fournir une URL signée valable 90 secondes. Aucune politique client n’accorde de lecture directe du bucket privé.

La fonction limite les demandes à **60 par minute et par compte ou adresse réseau** par défaut (valeur provisoire), et borne le corps reçu à 2 Ko et la réponse à 12 pages. Le compteur conserve une empreinte HMAC de l’identité, pas l’adresse réseau en clair. Pour changer la limite, régler le secret Edge Function **PREVIEW_RPM_LIMIT** (entier de 1 à 10000) avant déploiement.

Pour activer les comptes, régler dans Supabase Auth les URL de site et de redirection correspondant à l’hébergement, ainsi que la confirmation d’adresse selon la politique souhaitée. Le formulaire prend en charge l’inscription et la connexion par courriel; Google, récupération de mot de passe et espace bibliothèque ne sont pas encore intégrés.

## Charger et nettoyer les données fictives

1. Renseigner **.env.local** avec **VITE_SUPABASE_URL**, **SUPABASE_SERVICE_ROLE_KEY** et, si souhaité, **VITE_SUPABASE_PUBLISHABLE_KEY**.
2. Appliquer d’abord les migrations Supabase.
3. Charger les œuvres, chapitres et pages d’aperçu : **npm run seed**.
4. Supprimer uniquement les œuvres, créateurs et fichiers de démonstration balisés : **npm run seed:clean**.

Le script nécessite une clé serveur uniquement dans le processus local qui charge/nettoie les données. Il ne crée pas encore les trois comptes de test demandés dans le brief. Ne lancer seed:clean que sur le projet voulu.

## Déploiement statique

- Commande de build : **npm run build**
- Dossier à publier : **dist**
- Vercel : **vercel.json**
- Netlify : **netlify.toml** (ou **public/_redirects**)
- Cloudflare Pages : **public/_redirects**
- PWA : manifeste public et service worker natif dans public/; les lectures hors ligne chiffrées ne sont pas encore implémentées.
- Domaine personnalisé, HTTPS, URL de redirection Auth et réglage final de la région restent à configurer dans les consoles concernées.

## Paiements, IA et lancement réel

Le parcours paiement et son webhook ne sont pas encore implémentés. Le mode **PAYMENT_PROVIDER=simulated** est réservé à une prochaine tranche; ne configure pas de paiement réel avec ce prototype. Les services d’IA, comptes de démonstration, gestion complète des données fictives dans toutes les tables, politiques de remboursement, conditions d’utilisation, checklist préproduction et liste complète des travaux de lancement sont également à compléter.

Avant un lancement réel : suivre **AVANT_LANCEMENT.md** et **LANCEMENT_REEL.md**, sélectionner les pays d’ouverture, vérifier les fournisseurs disponibles dans chaque pays, valider le contrat créateur et les obligations fiscales, préciser les transferts de données et les durées de conservation, puis effectuer la recette sécurité, accessibilité, paiement test, sauvegarde/restauration et appareils.

