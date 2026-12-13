# Tchitchavi

Plateforme de démonstration de mangas, BD, comics et webtoons créés par des talents africains. Le projet suit le Workflow Digital et avance par tranches. Le premier parcours couvre l’accueil, la découverte, la fiche d’œuvre et un aperçu de lecture.

## État actuel

- Accueil responsive, filtres de recherche par texte, genre et format.
- 25 œuvres et 12 créateurs inventés, marqués comme données de démonstration.
- Couvertures et pages d’aperçu composées de formes originales.
- Pages de fiche et de lecture; le backend Supabase configuré fournit les aperçus via des URL signées de courte durée.
- PWA installable et navigation SPA pour les hébergeurs statiques; le service worker ne cache que l’application statique, jamais les API ou pages d’œuvre.
- Schéma initial du profil et du catalogue avec RLS; stockage des couvertures/avatars public et des pages privé.
- Le paiement, les comptes, la bibliothèque, les espaces créateur/admin, les fonctions IA et les documents de lancement restent à construire.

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
7. Démarrer le front avec **npm run dev**.

Les buckets sont créés par la migration : **work-covers** et **avatars** sont publics; **work-pages** est privé. La fonction get-preview-pages vérifie le statut de l’œuvre, le chapitre, l’aperçu gratuit ou l’achat avant de fournir une URL signée valable 90 secondes. Aucune politique client n’accorde de lecture directe du bucket privé.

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
- Netlify et Cloudflare Pages : **public/_redirects**
- PWA : manifeste public et service worker natif dans public/; les lectures hors ligne chiffrées ne sont pas encore implémentées.
- Domaine personnalisé, HTTPS, URL de redirection Auth et réglage final de la région restent à configurer dans les consoles concernées.

## Paiements, IA et lancement réel

Le parcours paiement et son webhook ne sont pas encore implémentés. Le mode **PAYMENT_PROVIDER=simulated** est réservé à une prochaine tranche; ne configure pas de paiement réel avec ce prototype. Les services d’IA, comptes de démonstration, gestion complète des données fictives dans toutes les tables, politiques de remboursement, conditions d’utilisation, checklist préproduction et liste complète des travaux de lancement sont également à compléter.

Avant un lancement réel : sélectionner les pays d’ouverture, vérifier les fournisseurs disponibles dans chaque pays, valider le contrat créateur et les obligations fiscales, préciser les transferts de données et les durées de conservation, puis effectuer une recette sécurité, accessibilité, paiement test, sauvegarde/restauration et appareils.

