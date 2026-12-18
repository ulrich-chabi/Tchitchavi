# Plan Produit Afrocomics *(by Web Label)* — Juste Milieu V1 vs Fonctionnalités Futures (V2 / V3)

Date : 2026-12-18 · Entreprise mère : **Web Label** · Plateforme : **Afrocomics** · Statut : **Commercialisable** · Phase actuelle : **N2 — Produit Test (Supabase temps réel)**

> **Principe directeur :** livrer une V1 sobre, internationale et irréprochable sur la boucle cœur (**Découvrir / Rechercher par genre → Lire en mode Défilement ou Page par page → Acheter par Carte bancaire / PayPal → Retrouver dans Ma Bibliothèque + Publier & former les créateurs**).

---

## 1. Périmètre V1 — L’Essentiel Lançable (Actif en N1, branché sur backend en N2)

| Module V1 | Rôle utilisateur | N1 (Validé ✅) | N2 (Actif temps réel ✅) |
|---|---|---|---|
| **Accueil (`/`)** | Vitrine globale avec Hero spotlight, accès direct par **Genre**, aperçus Tendances / Nouveautés / 3 Créateurs (`Voir tous les créateurs →`) et accès vers `Devenir créateur`. | 100 % illustré & interactif, mode clair par défaut, full français, polices sobres. | Données Supabase en temps réel (`afrocomics-n2`, Paris `eu-west-3`). |
| **Rechercher (`/decouvrir`)** | Recherche instantanée + filtres **Genre**, **Prix** (`Gratuit`, `Payant croissant/décroissant`) et **Tri** (`Populaires`, `Nouveautés`, `A–Z`). | 11 œuvres 100 % illustrées (gratuites + payantes + abonnements). | Catalogue live Supabase + œuvres approuvées Web Label. |
| **Créateurs (`/createurs`)** | Annuaire dédié et scalable (10 → 1 000+ créateurs) : recherche, filtre par genre, tri, suivi direct, pagination `Afficher plus`. | Fonctionnel en local. | Annuaire live `public.creators` + suivis synchronisés `creator_follows`. |
| **Fiche Œuvre (`/oeuvre/...`)** | Couverture, synopsis, créateur cliquable, badge `Vérifié par Web Label`, chapitres, favoris, bouton `Acheter` / `S’abonner` ouvrant la modale de paiement universel. | Modale `<dialog>` locale N1. | Edge Function `checkout-sandbox` (prix serveur autoritaire, `purchases` & `subscriptions` `is_demo = true`). |
| **Lecteur (`/lire/...`)** | Lecture 100 % pur-images en `Défilement` ou `Page par page`, barres escamotables, bouton `Chapitre suivant`. | Planches locales. | Bucket privé `work-pages` + Edge Function `get-chapter-pages` (URL signées 90 s après contrôle d’accès). |
| **Ma Bibliothèque (`/bibliotheque`)** | Lectures en cours, titres débloqués, favoris et créateurs suivis. | `localStorage`. | Synchronisé en temps réel sur Supabase (`favorites`, `creator_follows`, `reading_progress`, `purchases`, `subscriptions`). |
| **Compte (`/compte`)** | Connexion, inscription, paramètres du profil et gestion/résiliation des abonnements lecteurs. | — | Auth Supabase réelle + profil RLS (`display_name`, `preferred_currency`) + résiliation sandbox. |
| **Devenir créateur (`/devenir-createur/...`)** | 6 pages dédiées (« 1 page = 1 fonction ») : `Mes œuvres`, `Règles`, `Fiche`, `Chapitres`, `Éditeur Images/PDF`, `Tarifs & révisions`. | Local (`localStorage`). | CRUD Supabase, upload couvertures (`work-covers`) et planches privées (`work-pages`), garde-fou serveur 1re validation Web Label, révisions tarifaires post-lancement + propagation préavis 30 j / baisse immédiate. |
| **Validation Web Label (`/admin`)** | File de 1re validation unique des nouvelles œuvres avant diffusion publique. | — | Accès serveur `role = 'admin'` + Edge Function `admin-review-work` (approbation / rejet motivé). |
| **Pages Infos (`/conditions`, `/guide-createurs`…)** | Cadre légal transparent et règles de contrôle qualité Web Label (brouillon jusqu’en N3). | 7 routes navigables. | 7 routes à jour N2 (validation juridique avant N3). |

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
