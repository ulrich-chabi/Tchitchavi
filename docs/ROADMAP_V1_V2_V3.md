# Plan Produit Afrocomics *(by Web Label)* — Juste Milieu V1 vs Fonctionnalités Futures (V2 / V3)

Date : 2026-12-26 · Entreprise mère : **Web Label** · Plateforme : **Afrocomics** · Statut : **Commercialisable** · Phase actuelle : **N2 v3.1 — Modèle « Chariow Chapitre par Chapitre » (Supabase temps réel)**

> **Principe directeur :** livrer une plateforme créateurs sobre et performante centrée sur la boucle **Publier chapitre par chapitre avec prix libre (`F CFA`, `€`, `$`) → Partager le lien de vente dédié en pub (Meta/TikTok/WhatsApp) → Aperçu gratuit optionnel (2 planches) → Acheter ce chapitre → Poursuivre la série en continuité (Ch. 1 → Ch. 2 → Ch. 3…)**.

---

## 1. Périmètre V1 — L’Essentiel Lançable (Actif en N1, branché sur backend en N2)

| Module V1 | Rôle utilisateur | N1 (Validé ✅) | N2 (Actif temps réel ✅) |
|---|---|---|---|
| **Accueil (`/`)** | Vitrine globale avec Hero spotlight, accès direct par **Genre**, aperçus Tendances / Nouveautés / 3 Créateurs (`Voir tous les créateurs →`) et accès vers `Devenir créateur`. | 100 % illustré & interactif, mode clair par défaut, full français, polices sobres. | Données Supabase en temps réel (`afrocomics-n2`, Paris `eu-west-3`). |
| **Rechercher (`/decouvrir`)** | Recherche instantanée + filtres **Genre**, **Prix** (`Gratuit`, `Payant croissant/décroissant`) et **Tri** (`Populaires`, `Nouveautés`, `A–Z`). | 11 œuvres 100 % illustrées (gratuites + payantes + abonnements). | Catalogue live Supabase + œuvres approuvées Web Label. |
| **Créateurs (`/createurs`)** | Annuaire dédié et scalable (10 → 1 000+ créateurs) : recherche, filtre par genre, tri, suivi direct, pagination `Afficher plus`. | Fonctionnel en local. | Annuaire live `public.creators` + suivis synchronisés `creator_follows`. |
| **Fiche Série & Page de Vente Chapitre (`/oeuvre/...` et `/oeuvre/.../chapitre/:n`)** | Fiche série avec liste des chapitres + page de vente dédiée par chapitre prête pour les pubs Ads : couverture, pitch, prix (`XOF`/`EUR`/`USD`), bouton `Acheter ce chapitre`, aperçu gratuit optionnel (`2 planches`), bouton `Partager` et continuité des autres chapitres. | Modale `<dialog>` locale N1. | Edge Function `checkout-sandbox` v2 (prix serveur autoritaire par chapitre, `purchases.chapter_id` `is_demo = true`). |
| **Lecteur (`/lire/...`)** | Lecture 100 % pur-images en `Défilement` ou `Page par page`, mode aperçu limité (`2 planches`) avec carte d’achat en fin d’aperçu, puis continuité directe vers le chapitre suivant. | Planches locales. | Bucket privé `work-pages` + Edge Function `get-chapter-pages` v2 (URL signées 90 s, gestion `preview_only` + déblocage par `chapter_id`). |
| **Ma Bibliothèque (`/bibliotheque`)** | Lectures en cours, séries débloquées, favoris et créateurs suivis. | `localStorage`. | Synchronisé en temps réel sur Supabase (`favorites`, `creator_follows`, `reading_progress`, `purchases`). |
| **Compte (`/compte`)** | Connexion, inscription, devise d’affichage (`F CFA`, `€`, `$`) et historique **`Mes chapitres achetés`**. | — | Auth Supabase réelle + profil RLS (`display_name`, `preferred_currency` défaut `XOF`). |
| **Devenir créateur (`/devenir-createur/...`)** | Parcours **Chariow chapitre par chapitre** (« 1 page = 1 fonction ») : `Mes séries`, `Règles`, `Fiche série`, `Chapitres & Ventes`, `Éditeur de chapitre` (Images/PDF + prix libre + aperçu 2 planches + lien de vente partageable + révisions post-lancement). | Local (`localStorage`). | CRUD Supabase, upload couvertures (`work-covers`) et planches privées (`work-pages`), garde-fou serveur 1re validation Web Label, révisions tarifaires par chapitre sans re-modération. |
| **Validation Web Label (`/admin`)** | File de 1re validation unique des nouvelles œuvres avant diffusion publique. | — | Accès serveur `role = 'admin'` + Edge Function `admin-review-work` (approbation / rejet motivé). |
| **Pages Infos (`/conditions`, `/guide-createurs`…)** | Cadre légal transparent et règles de contrôle qualité Web Label (brouillon jusqu’en N3). | 7 routes navigables. | 7 routes à jour N2 (validation juridique avant N3). |

---

## 2. Fonctionnalités Futures — V2 (Croissance & Fidélisation)
1. **Avis & commentaires vérifiés** (réservés aux lecteurs ayant acheté le chapitre).
2. **Notifications de sortie** quand un créateur suivi publie la suite (Chapitre 2, 3…).
3. **Lecture hors-ligne chiffrée PWA** (téléchargement de chapitres achetés sur mobile).
4. **Packs saison / bundles de chapitres, codes promo créateurs & soutien direct (pourboires)**.
5. **Tableau de bord analytique créateur** (clics par lien de vente Ads, taux de conversion aperçu → achat, revenus par chapitre).

---

## 3. Fonctionnalités Futures — V3 (Échelle & Écosystème)
1. **Abonnement / Pass Lecture mensuel** (après validation d’un modèle juste de partage de revenus créateurs).
2. **Parrainage & crédits** multi-devises.
3. **Listes de lecture partagées & profils lecteurs opt-in**.
4. **Back-office multi-admin avancé** (file de contrôle qualité & IA Web Label, curation éditoriale, modération graduée, analytique créateur).
