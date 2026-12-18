# Plan Produit Afrocomics *(by Web Label)* — Juste Milieu V1 vs Fonctionnalités Futures (V2 / V3)

Date : 2026-12-18 · Entreprise mère : **Web Label** · Plateforme : **Afrocomics** · Statut : **Commercialisable** · Phase actuelle : **N1 (UI / UX / DA)**

> **Principe directeur :** livrer une V1 sobre, internationale et irréprochable sur la boucle cœur (**Découvrir / Rechercher par genre → Lire en mode Défilement ou Page par page → Acheter par Carte bancaire / PayPal → Retrouver dans Ma Bibliothèque + Publier & former les créateurs**).

---

## 1. Périmètre V1 — L’Essentiel Lançable (Actif en N1, branché sur backend en N2)

| Module V1 | Rôle utilisateur | N1 (Prototype actuel) | N2 (Produit Test) |
|---|---|---|---|
| **Accueil (`/`)** | Vitrine globale avec Hero spotlight, accès direct par **Genre**, aperçus Tendances / Nouveautés / 3 Créateurs (`Voir tous les créateurs →`) et accès vers `Devenir créateur`. | 100 % illustré & interactif, mode clair par défaut, full français, polices sobres. | Données Supabase en temps réel. |
| **Rechercher (`/decouvrir`)** | Recherche instantanée + filtres **Genre** (puces directes), **Prix** (`Gratuit`, `Payant croissant/décroissant` avec tri alphabétique à prix égal) et **Tri** (`Populaires`, `Nouveautés`, `A–Z`). | 11 œuvres 100 % illustrées (gratuites + payantes + abonnements). | Requêtes indexées Supabase + pagination. |
| **Créateurs (`/createurs`)** | Annuaire dédié et scalable (10 → 1 000+ créateurs) : recherche, filtre par genre, tri, suivi direct, pagination `Afficher plus` et accès profil. | 100 % fonctionnel en local, fusionnant les créateurs publiés depuis le Studio. | Annuaire indexé Supabase + recherche plein texte. |
| **Fiche Œuvre (`/oeuvre/...`)** | Couverture, synopsis, créateur cliquable, badge `Vérifié par Web Label`, rythme d’abonnement éventuel, chapitres, favoris, bouton `Acheter` / `S’abonner` ouvrant la modale de paiement (Carte bancaire, PayPal, Apple Pay, Google Pay). | Modale `<dialog>` interactive N1 (aucun débit réel). | Stripe / PayPal sandbox + webhooks signés. |
| **Lecteur (`/lire/...`)** | Lecture 100 % pur-images en `Défilement` continu ou `Page par page`, barres fixes `top: 0` escamotables au clic, barre de progression fine. | Planches illustrées pures sans texte ajouté. | Bucket privé `work-pages` + URL signées courtes. |
| **Ma Bibliothèque (`/bibliotheque`)** | Lectures en cours (reprise exacte), titres débloqués, favoris et créateurs suivis. | Sauvegarde locale (`localStorage`). | Comptes Auth Supabase + synchro multi-appareils. |
| **Profil Créateur (`/?createur=...`)** | Présentation, localisation discrète (ville/pays), bouton Suivre, œuvres publiées et retour vers `/createurs`. | Interactif localement. | Profils créateurs & suivis sous RLS. |
| **Devenir créateur (`/devenir-createur/...`)** | 6 pages dédiées (« 1 page = 1 fonction ») : `Mes œuvres`, `Règles créateurs`, `Fiche`, `Chapitres`, `Éditeur de chapitre` (import images & extraction PDF réelle `pdfjs-dist`, découpe doubles pages, pages blanches, export PDF), et `Tarifs` (prix 100 % libre sans plafond, abonnements, révision après lancement inflation/promo + règle abonnés + historique). | 100 % interactif en local (`localStorage`), zéro IA, zéro entassement. | Stockage privé planches `work-pages`, plans d’abonnement & révisions tarifaires Stripe/PayPal (préavis 30 j / maintien ancien tarif), et validation unique Web Label à la 1re mise en ligne d’une œuvre. |
| **Pages Infos (`/conditions`, `/guide-createurs`…)** | Cadre légal transparent et règles de contrôle qualité Web Label (brouillon jusqu’en N3). | 7 routes navigables. | Validation juridique avant N3. |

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
