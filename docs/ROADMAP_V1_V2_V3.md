# Plan Produit Afrocomics *(by Web Label)* — Juste Milieu V1 vs Fonctionnalités Futures (V2 / V3)

Date : 2026-12-17 · Entreprise mère : **Web Label** · Plateforme : **Afrocomics** · Statut : **Commercialisable** · Phase actuelle : **N1 (UI / UX / DA)**

> **Principe directeur :** livrer une V1 sobre, internationale et irréprochable sur la boucle cœur (**Découvrir / Rechercher par genre → Lire en mode Défilement ou Page par page → Acheter par Carte bancaire / PayPal → Retrouver dans Ma Bibliothèque + Publier & former les créateurs**).

---

## 1. Périmètre V1 — L’Essentiel Lançable (Actif en N1, branché sur backend en N2)

| Module V1 | Rôle utilisateur | N1 (Prototype actuel) | N2 (Produit Test) |
|---|---|---|---|
| **Accueil (`/`)** | Hero spotlight interactif, exploration directe par **Genre**, tendances, nouveautés, créateurs, appel créateurs. | 100 % illustré & interactif, full français, polices sobres. | Données Supabase en temps réel. |
| **Rechercher (`/decouvrir`)** | Recherche instantanée + filtres **Genre** (puces directes), **Prix** (`Gratuit`, `Payant croissant/décroissant` avec tri alphabétique à prix égal) et **Tri** (`Populaires`, `Nouveautés`, `A–Z`). | 11 œuvres 100 % illustrées (gratuites + payantes). | Requêtes indexées Supabase + pagination. |
| **Fiche Œuvre (`/oeuvre/...`)** | Couverture, synopsis, créateur cliquable, badges `Vérifié par Web Label` / `Assisté par IA (déclaré)`, chapitres, favoris, bouton `Acheter` ouvrant la modale de paiement (Carte bancaire, PayPal, Apple Pay, Google Pay). | Modale `<dialog>` interactive N1 (aucun débit réel). | Stripe / PayPal sandbox + webhooks signés. |
| **Lecteur (`/lire/...`)** | Lecture 100 % pur-images en `Défilement` continu ou `Page par page`, barres fixes `top: 0` escamotables au clic, barre de progression fine. | Planches illustrées pures sans texte ajouté. | Bucket privé `work-pages` + URL signées courtes. |
| **Ma Bibliothèque (`/bibliotheque`)** | Lectures en cours (reprise exacte), titres débloqués, favoris et créateurs suivis. | Sauvegarde locale (`localStorage`). | Comptes Auth Supabase + synchro multi-appareils. |
| **Profil Créateur (`/?createur=...`)** | Présentation, localisation discrète (ville/pays), bouton Suivre et œuvres publiées. | Interactif localement. | Profils créateurs & suivis sous RLS. |
| **Devenir créateur & Studio (`/publier`)** | Maison des Créateurs + Studio complet (zéro IA) : brouillons multi-œuvres, chapitres privés/publiés, import réel d’images & conversion PDF (`pdfjs-dist`, doubles pages + pages blanches), export PDF, et tarification 3 modes (`Gratuit`, `Achat définitif`, `Abonnement lecteur` avec garde-fou prix Web Label). | 100 % interactif en local (`localStorage`), conversion PDF réelle et export PDF réel. | Stockage privé planches `work-pages`, enforcement serveur des bornes tarifaires & abonnements (Stripe/PayPal), et validation unique Web Label à la 1re mise en ligne d’une œuvre (chapitres suivants publiés directement). |
| **Pages Infos (`/conditions`, `/confidentialite`…)** | Cadre légal transparent et règles de contrôle qualité / transparence IA (brouillon jusqu’en N3). | 7 routes navigables. | Validation juridique avant N3. |

---

## 2. Fonctionnalités Futures — V2 (Croissance & Fidélisation)
1. **Achat au chapitre séparé** (micro-paiements à l’épisode).
2. **Avis & commentaires vérifiés** (réservés aux lecteurs ayant lu/acheté l’œuvre).
3. **Notifications de sortie** quand un créateur suivi publie un nouveau chapitre.
4. **Lecture hors-ligne chiffrée PWA** (téléchargement de chapitres achetés sur mobile).
5. **Packs créateurs, précommandes & soutien direct (pourboires)**.
6. **Import PDF / découpage automatique de planches** dans le studio créateur.

---

## 3. Fonctionnalités Futures — V3 (Échelle & Écosystème)
1. **Abonnement / Pass Lecture mensuel** (après validation d’un modèle juste de partage de revenus créateurs).
2. **Parrainage & crédits** multi-devises.
3. **Listes de lecture partagées & profils lecteurs opt-in**.
4. **Back-office multi-admin avancé** (file de contrôle qualité & IA Web Label, curation éditoriale, modération graduée, analytique créateur).
