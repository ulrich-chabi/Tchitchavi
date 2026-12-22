# Mémoire Vivante & Suivi du Projet — Afrocomics *(by Web Label)*

- **Dernière mise à jour :** 2026-12-18
- **Architecture de marque (définitive) :**
  - **Entreprise mère :** **`WEB LABEL`** (logo ruban cyan → violet finalisé)
  - **Marque commerciale / Plateforme :** **`Afrocomics`** (*by Web Label*) — ancien nom de code dossier/dépôt : `Tchitchavi`
- **Type(s) Workflow Digital HBI :** `SITE` (`10_SITES_WEB/Tchitchavi/`)
- **Capacités actives :** `CAP-AUTH`, `CAP-DATA` (Supabase Postgres + RLS), `CAP-STORAGE` (bucket privé `work-pages` + URL signées 90 s), `CAP-PAYMENTS-SANDBOX` (`checkout-sandbox` serveur), `CAP-MODERATION` (file 1re validation Web Label `/admin`) · `CAP-SEO` (prêt N3)
- **Niveau actuel :** **`N2 — Produit Test (Backend Supabase temps réel + Données synthétiques isolées)`**
- **Sauvegarde jalon N1 sur Google Drive :** tag Git **`v2.9-n1-final`** (`4ae9709`) · archive **`Afrocomics_N1_v2.9_4ae9709.zip`** (`2,57 Mo`, sans `node_modules` ni `.env*`) stockée dans `Workflow Digital HBI — Réserve Cloud / 07_ARCHIVES_ET_BACKUPS_PROJETS / Afrocomics` (dossier `1Zaq5SiBdMBAlyk1BDFmDWPY-OBNSdD9D`, fichier `1SR2op2mYf-hq1sj3Io25k70Y13jTRusI`).
- **Backend Supabase N2 actif :** projet `afrocomics-n2` (`hghyxwtknvvmvlnittwk`), région **Paris (`eu-west-3`)**, URL `https://hghyxwtknvvmvlnittwk.supabase.co`
- **Statut d’usage & Licences (P09) :** **`Commercialisable`** (100 % licences commerciales vérifiées : polices système natives `Georgia` & `system-ui`, `lucide-react` MIT, illustrations originales générées sur mesure, SVG `AC` maison)

---

## 1. Identité, Stack & Direction Artistique Active
- **Promesse produit (1 phrase) :** Plateforme de lecture numérique et de publication **Afrocomics** (éditée par **Web Label**), dédiée aux récits illustrés et créations vérifiées, classés simplement par genre — sobre, internationale, orientée créateurs et expérience de lecture.
- **Archétype(s) & Style retenus ([`GAB_02_DIRECTION_ARTISTIQUE.md`](GAB_02_DIRECTION_ARTISTIQUE.md)) :**
  - **Couleurs & thème par défaut :** **Mode Clair Papier par défaut (`#F7F5EF`)** + bascule vers **Dark Obsidian (`#090B10`)** disponible à tout moment ; accents Vermillon (`#D9381E` / `#FF5336`) & Or Solaire (`#F5B82E`).
  - **Typographie sobre d’origine restaurée (pré-refonte) :** `Georgia, 'Times New Roman', serif` (titres éditoriaux sérieux) + `system-ui, -apple-system, 'Segoe UI', sans-serif` (interface & marque) + `ui-monospace` (repères chiffrés) — abandon définitif des polices typées manga/anime (`Syne` / `Plus Jakarta Sans`).
- **Logo Afrocomics (`AC` affiné sans cadre extérieur) :** Emblème SVG vectoriel sur mesure (`public/icon.svg`, `src/components/BrandLogo.tsx`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`) — uniquement le **cadre jaune/Or Solaire à 4 coins rentrants** + monogramme diagonal **`A`** (obsidienne en mode clair / blanc cassé en mode sombre) et **`C`** (vermillon), sans aucun cadre extérieur.
  - **En-tête (`SiteHeader`) :** `Afrocomics.` seul, zéro sous-titre.
  - **Pied de page (`SiteFooter`) & Centre de confiance :** `Afrocomics.` + signature `BY WEB LABEL`.
- **Langue :** **100 % français** avec `<html lang="fr">` et HTML sémantique propre (zéro sélecteur manuel FR/EN — les navigateurs modernes traduisent nativement).
- **Stack technique & hébergement :** React 19, TypeScript, Vite 8, Tailwind CSS v4 + Design System CSS dédié (`src/App.css`, `src/index.css`), déployé automatiquement sur **Vercel** via `github.com/ulrich-chabi/Tchitchavi.git` (`main`). Backend **Supabase N2** en temps réel (`afrocomics-n2`, Paris `eu-west-3`) : Auth, Postgres + RLS strict + triggers serveur, Storage privé `work-pages`, et 3 Edge Functions (`get-chapter-pages`, `checkout-sandbox`, `admin-review-work`).

---

## 2. Décisions déjà tranchées (ne pas remettre en question sans raison)
- `[2026-12-16]` **Niveau & rythme :** rester en **N1** tant que l’UI/UX n’est pas 100 % validée ; backend reporté en **N2**.
- `[2026-12-16]` **Sobriété géographique :** pas de filtre par pays ni de tags pays collés aux œuvres ou en gros sur les cartes créateurs ; la ville/origine d’un auteur vit sobrement dans sa bio / page profil créateur.
- `[2026-12-16]` **Paiements universels uniquement au moment d’acheter :** aucune liste de moyens de paiement affichée avant le clic sur `Acheter` ; dans la modale d’achat, uniquement des moyens universels internationaux (**Carte bancaire Visa/Mastercard**, **PayPal**, **Apple Pay**, **Google Pay**).
- `[2026-12-16]` **Navigation & Recherche :** menu principal `Accueil`, `Rechercher`, `Créateurs`, `Bibliothèque`, `Publier` — aucune barre de recherche séparée dans l’en-tête.
- `[2026-12-16]` **Lecteur 100 % pur-images :** modes `Défilement` et `Page par page`, barres fixes affleurantes `top: 0` (zéro espace au scroll), clic sur planche pour masquer/afficher les barres, **aucun texte ajouté sous les planches**, zéro `Éco data`, zéro taille de texte, zéro bouton `Plein cadre`.
- `[2026-12-16]` **Catalogue N1 100 % illustré :** 11 œuvres avec vraies couvertures illustrées (dont 2 gratuites et 9 payantes).
- `[2026-12-16]` **Workflow Digital HBI :** ajout de la règle de **finition méticuleuse & souci du détail**.
- `[2026-12-17]` **Architecture de marque définitive :** **Web Label** = entreprise mère (logo finalisé) ; **Afrocomics** = plateforme commerciale (`AC` Proposition 1 validée).
- `[2026-12-17]` **Zéro IA sur le site :** aucune génération d’images IA ni mention IA sur Afrocomics ; le Studio Créateur se concentre sur l’import propre d’images (`JPG/PNG/WebP`) et de fichiers **PDF** convertis page par page (`pdfjs-dist`, découpe auto des doubles pages paysage, détection pages blanches, limites 30 Mo / 40 pages).
- `[2026-12-17]` **Mode clair par défaut :** le site s’ouvre désormais en mode clair (`#F7F5EF`), avec bascule vers le mode sombre (`#090B10`) à la demande du lecteur.
- `[2026-12-17]` **Menu mobile tiroir droite → gauche :** sur mobile/tablette (`<= 960 px`), le menu s’ouvre horizontalement depuis le bord droit avec voile d’arrière-plan.
- `[2026-12-18]` **Logo Afrocomics sans cadre extérieur :** retrait du carré extérieur (ne reste que le cadre jaune/Or Solaire à coins rentrants + `AC`), décliné dans `BrandLogo.tsx`, `public/icon.svg` et les 3 icônes PNG (`180 / 192 / 512 px`).
- `[2026-12-18]` **Navigation Retour contextuelle vers la vraie page d’origine :** aucun bouton `Retour` ne renvoie vers une route figée si l’utilisateur vient d’une autre page (`navHistory.ts` synchronisé avec `window.history` + restauration de la position de défilement + conservation des filtres/onglets dans l’URL sur `/decouvrir`, `/createurs` et `/bibliotheque`).
- `[2026-12-18]` **Architecture « 1 page = 1 fonction » (+ règle permanente Workflow HBI `d81731b`) :** seule la page d’accueil (`/`) agrège des aperçus courts menant aux vraies pages ; `Créateurs` possède désormais sa page dédiée `/createurs` (recherche, filtres, tri, pagination prête pour 1 000+ créateurs) ; `Devenir créateur` (`/devenir-createur`) est découpé en **6 vraies pages dédiées** (`Mes œuvres`, `Règles créateurs`, `Fiche`, `Chapitres`, `Éditeur de chapitre`, `Tarifs`) — zéro entassement sur un même écran.
- `[2026-12-18]` **Tarification 100 % libre (sans plafond) & révisions après lancement :** suppression totale des limites de prix (les créateurs fixent librement tout montant > 0 € en achat définitif ou abonnement mensuel). Les tarifs restent modifiables même après publication (hausse inflation, baisse promo, changement de modèle) sans nouvelle modération Web Label, avec choix explicite pour les abonnés actuels (`Préavis 30 jours` ou `Ancien tarif maintenu`) et **Historique des révisions tarifaires**.
- `[2026-12-17]` **Validation unique Web Label à la 1re mise en ligne :** chaque nouvelle œuvre est contrôlée une première fois par Web Label avant diffusion (qualité, anti-arnaque) ; les chapitres suivants et révisions tarifaires sont publiés directement.
- `[2026-12-17]` **Suppression totale des formats :** plus de distinction `Scans / Manhua / Comics / One-Shot` ; le classement par **Genre** (`Action`, `Fantasy`, `Science-fiction`, `Aventure`, `Humour`, `Romance`) suffit amplement.
- `[2026-12-17]` **Polices sobres d’origine :** retour aux polices sérieuses pré-refonte (`Georgia` + `system-ui, 'Segoe UI', sans-serif`) tout en conservant le design visuel et les couleurs actuelles.
- `[2026-12-18]` **Validation N1 & Passage en N2 (choix propriétaires confirmés) :**
  1. Projet Supabase dédié **`afrocomics-n2`** (`hghyxwtknvvmvlnittwk`, Paris `eu-west-3`) créé dans l’organisation `ulrich-chabi's Org`.
  2. **Table rase propre du backend (v3.0 N2)** : remplacement des 26 anciennes migrations pré-refonte et 9 fonctions obsolètes (Webtoon/IA/MoMo) par un schéma Afrocomics N2 durci (RLS 100 %, helpers `private.*`, garde-fou serveur 1re validation Web Label, révisions tarifaires post-lancement + propagation préavis 30 j / baisse immédiate sur `subscriptions`, stockage privé `work-pages` + URL signées 90 s).
  3. **Paiements & abonnements Sandbox serveur (`checkout-sandbox`)** : écriture réelle en base (`purchases` & `subscriptions`, `is_demo = true`) sans secret externe en N2, prêt pour bascule Stripe / PayPal en N3.
  4. **Nouvelles pages dédiées (règle « 1 page = 1 fonction »)** : `/compte` (`AccountPage.tsx` — connexion, inscription, profil, gestion/résiliation abonnements) et `/admin` (`AdminModerationPage.tsx` — file de 1re validation Web Label réservée aux `role = 'admin'`).

---

## 3. Avancement réel (Vérifié vs En cours)
- **Fait et vérifié (avec preuve) :**
  - [x] Règle mono-langue ajoutée au Workflow Digital HBI (`b9659e7`) et validée par `python 99_MAINTENANCE/valider.py --strict` (`OK`, 0 erreur, 2 829 mots).
  - [x] Refonte **v2.5 — Afrocomics *(by Web Label)*** :
    - Logo vectoriel **`AC` Proposition 1** (`public/icon.svg`, `BrandLogo.tsx`, icônes PNG `180 / 192 / 512 px`), `Afrocomics.` sobre dans l’en-tête et `Afrocomics. · BY WEB LABEL` en pied de page.
    - Restauration des polices sobres pré-refonte (`Georgia` + `system-ui, 'Segoe UI', sans-serif`), retrait des polices externes Google Fonts.
    - Suppression intégrale des formats (`Scans / Manhua / Comics / One-Shot`) partout sur le site → exploration et filtrage direct par **Genre** + **Prix** + **Tri**.
    - Passage en **100 % français** (suppression du bouton de changement de langue desktop & mobile).
  - [x] **Studio Créateur v2.7 (Zéro IA · PDF réel `pdfjs-dist` · Mode clair par défaut · Tiroir droite→gauche · Abonnements & modération prix Web Label) :**
    - Suppression totale de toute mention et outil IA du site.
    - **Moteur d’import PDF réel (`src/lib/studioPdfImport.ts` via `pdfjs-dist`) :** extraction page par page en planches uniformes `720 px`, découpe automatique des doubles pages paysage pour mobile, détection des pages quasi blanches, progression en direct et garde-fous taille/pages/PDF protégé ou corrompu + export PDF conservé (`studioPdf.ts`).
    - **Mode clair (`#F7F5EF`) par défaut** (`index.html`, `src/index.css`, `App.tsx`, `manifest.webmanifest`) avec bascule instantanée vers le mode sombre.
    - **Menu mobile tiroir glissant droite → gauche** (`translateX(100%) → 0`, voile d’arrière-plan, fermeture clic extérieur / `Escape`).
    - **Tarification 3 modes & Abonnements lecteurs + Garde-fou standards de prix Web Label :** `Gratuit`, `Achat définitif` (max `9,99 €`), `Abonnement lecteur` (`Illimité`, `1 ch./jour`, `3 ch./semaine`, `1 ch./semaine` avec plafonds automatiques bloquant tout tarif abusif dès le Studio) — répercuté dans `WorkCard`, `WorkDetailPage`, `CheckoutModal` et `ReaderPage`.
  - [x] **Audit exhaustif multi-états `360 / 768 / 1440 px` + hygiène code & corrections (v2.5.1) :**
    - Ajout de la porte obligatoire **Responsive `360 px` multi-états (anti-rognage interne) & Audit Code/Coquilles** au Workflow Digital HBI (`AGENTS.md`, `GAB_06`, `90_RECETTE_SITE.md`, `RESSOURCES_PERSO.md`), validée `OK` par `valider.py --strict`.
    - **5 défauts réels détectés & corrigés :**
      1. `P0` Modale d’achat (`dialog.tc-dialog`) rognée à `360 px` → `overflow-x: hidden`, grille `minmax(0, 1fr)`, actions empilées verticalement sur mobile (`0` scrollbar horizontale, `allFit: true` Sombre + Clair).
      2. `P1` Badge `✓ Débloqué` rogné à droite de `SCIENCE-FICTION` sur cartes 2 colonnes `360 px` → `flex-wrap: wrap` propre (`topBadgesFit: true`).
      3. `P1` Champ tarif `/publier` bloqué sur `2.99` par `step="0.5"` → corrigé en `step="0.01"` (`inputMode="decimal"`).
      4. `P1` Bannière de confirmation `/publier` hors écran après soumission → déplacée près du bouton d’envoi + scroll fluide dans le viewport.
      5. `P2` 5e miniature Hero rognée au bord droit à `360 px` → grille 5 colonnes responsive `repeat(5, minmax(0, 1fr))` (`allThumbsInside360: true`).
    - Hygiène code : retrait du sélecteur mort `.header-lang-desktop`, commentaire obsolète `Syne` purgé, migration propre de la clé `localStorage` (`afrocomics:n1:library:v1` avec repli hérité), `minmax(0, 1fr)` défensif sur les grilles et nouveaux tests de non-régression dans `tests/project-invariants.test.mjs`.
  - [x] **Refonte Architecture v2.8 — « 1 page = 1 fonction », `/createurs` dédié & Tarification libre post-lancement :**
    - Règle permanente **« 1 page = 1 fonction » (anti-entassement UI)** inscrite au Workflow Digital HBI (`d81731b`, `valider.py --strict` **OK** — 2 919 mots < 3 000).
    - **Page dédiée `/createurs` (`CreatorsPage.tsx`)** prête à passer à l’échelle (1 000+ créateurs : recherche, filtre genre, tri, suivi direct, pagination `Afficher plus`) ; l’accueil (`/`) ne montre plus qu’un aperçu sobre de 3 créateurs + bouton `Voir tous les créateurs →` ; retour depuis profil créateur vers `/createurs`.
    - **Espace Créateur éclaté en 6 vraies pages dédiées** (suppression des anciens écrans fourre-tout `PublishPage.tsx` et `CreatorStudio.tsx`) : `/devenir-createur` (`Mes œuvres`), `/devenir-createur/regles` (`Règles créateurs`), `/devenir-createur/oeuvre/:id` (`Fiche`), `/devenir-createur/oeuvre/:id/chapitres` (`Chapitres`), `/devenir-createur/oeuvre/:id/chapitres/:chId` (`Éditeur plein écran Images & PDF`), `/devenir-createur/oeuvre/:id/tarifs` (`Tarifs & révisions`).
    - **Prix 100 % libre sans plafond + révision après lancement** (hausse inflation / baisse promo avec delta en direct, règle abonnés existants `Préavis 30 jours` ou `Maintien ancien tarif`, et **Historique des révisions tarifaires**).
  - [x] **Afrocomics v2.9 — Retour contextuel intelligent, filtres persistants & logo `AC` sans cadre extérieur :**
    - Moteur d’historique `src/lib/navHistory.ts` (`useSyncExternalStore` synchronisé avec `window.history`) : chaque bouton Retour affiche et ramène vers le vrai point d’origine (`Retour · Les Jardins de Niani`, `Retour · Rechercher`, `Retour · Ma Bibliothèque`, `Retour · Accueil`, `Retour · Créateurs`, etc.) avec restauration exacte du scroll et repli propre en cas d’accès direct.
    - Persistance URL (`replaceCurrentQuery`) des recherches/filtres sur `/decouvrir` (`?q=&genre=&prix=&tri=`), `/createurs` (`?q=&genre=&tri=`) et de l’onglet actif sur `/bibliotheque` (`?onglet=`).
    - Fin de chapitre dans le lecteur : bouton direct **`Chapitre suivant →`** sans empiler d’entrées parasites dans le Retour + sauvegarde exacte du numéro de chapitre repris depuis la fiche et Ma Bibliothèque.
    - Sécurisation en 2 temps (confirmation inline) avant suppression d’une œuvre ou d’un chapitre dans l’Espace Créateur.
    - Logo `AC` sans cadre extérieur (`BrandLogo.tsx`, `public/icon.svg`, `icon-512.png`, `icon-192.png`, `apple-touch-icon.png`).
  - [x] **Afrocomics v3.0 — Passage en N2 (Backend Supabase temps réel complet & durci) :**
    - Projet Supabase `afrocomics-n2` (`hghyxwtknvvmvlnittwk`, Paris `eu-west-3`) provisionné, migrations propres appliquées, seed synthétique `is_demo = true` chargé (`9` créateurs, `11` œuvres, `29` chapitres, `87` planches).
    - **Sécurité vérifiée (Security & Performance Advisors Supabase : `0` erreur, `0` avertissement) :** RLS 100 % activé avec politiques `TO anon` séparées de `TO authenticated`, `GRANT UPDATE (display_name, preferred_currency)` empêchant l’auto-élévation de rôle, trigger serveur `enforce_work_moderation_guard()` bloquant le contournement de la 1re validation Web Label, trigger `propagate_subscription_price_revision()` propageant préavis 30 j / baisse immédiate sur abonnés actifs, bucket `work-pages` privé (lecture anonyme refusée).
    - **3 Edge Functions déployées (`ACTIVE`) :** `get-chapter-pages` (vérification d’accès serveur + rate limit + URL signées 90 s), `checkout-sandbox` (prix serveur autoritaire + achat/abonnement/résiliation `is_demo = true`), `admin-review-work` (contrôle `role = 'admin'` + 1re approbation `first_approved_at` ou rejet motivé).
    - **Frontend connecté & purgé :** 32 fichiers legacy pré-refonte supprimés, `AccountPage` (`/compte`) et `AdminModerationPage` (`/admin`) créés, `Studio`, `ReaderPage`, `CheckoutModal`, `LibraryPage`, `HomePage`, `CreatorsPage` branchés en temps réel sur Supabase.
    - **Audit E2E temps réel & porte responsive `360 / 768 / 1440 px` (Clair + Sombre) :** 100 % PASS (`0` erreur console, `0` erreur HTTP >= 400, `0` débordement/rognage y compris tiroir mobile et `CheckoutModal` à `360 px`) — tous les flux validés en live : catalogue UUID anonyme, preview Ch. 1 vs paywall Ch. 2, auth réelle, blocage `/admin` pour non-admin, checkout sandbox + déblocage Ch. 2 + persistance favoris/abonnements, upload Studio vers `work-pages` privé + soumission `pending_review`, approbation `/admin` + parution live dans `/decouvrir`, révision tarifaire post-lancement sans re-modération, résiliation abonnement.
- **Prochaine étape (tests propriétaire en N2 → préparation N3) :**
  - [ ] Ajouter les 2 variables publiques `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` dans Vercel + redéployer.
  - [ ] Créer le compte propriétaire sur `/compte` puis le promouvoir `role = 'admin'` pour tester la modération Web Label.
  - [ ] Avant passage commercial **N3** : exécuter la purge complète [`docs/GAB_05_REGISTRE_FAKE_ET_PURGE.md`](GAB_05_REGISTRE_FAKE_ET_PURGE.md), brancher Stripe / PayPal live (webhooks signés), et finaliser les mentions légales Web Label.

---

## 4. État du Registre de Purge (`GAB_05`) & Licences (`P09`)
- **Registre complet :** [`docs/GAB_05_REGISTRE_FAKE_ET_PURGE.md`](GAB_05_REGISTRE_FAKE_ET_PURGE.md) (100 % des éléments N2 synthétiques/sandbox isolés par `is_demo = true` et `provider = 'sandbox'`, `scan_antifake.py` : `P0 (Secrets) = 0`, `P2 (TODO/Debug) = 0`).
- **Licences vérifiées (`Commercialisable` — P09) :** polices système natives (`Georgia`, `system-ui`, `ui-monospace`), `lucide-react` (ISC), `pdfjs-dist` (Apache-2.0), `@supabase/supabase-js` (MIT), logo SVG `AC` Afrocomics maison, illustrations originales `public/artworks/`.

---

## 5. Journal chronologique des sessions
| Date | Ce qui a été fait | Commit / Preuve | Prochaine action exacte |
|---|---|---|---|
| 2026-12-16 | Refonte N1 v2.2 (DA, 12 illustrations, découpage pages) | `ffec244` poussé sur `main` | Retours propriétaire |
| 2026-12-16 | Règle « Travail méticuleux » ajoutée au Workflow HBI (`08db6d9`) + refonte v2.3 (lecteur pur-images, filtres Prix/Tri, sobriété pays, paiements universels, responsive 375/768/1440) | `c8f50dc` poussé sur `main` (`build` 818 ms · `oxlint` 0/0 · `test` 11/11) | Alignement marque & direction |
| 2026-12-17 | Règle mono-langue ajoutée au Workflow HBI (`b9659e7`) + **Afrocomics *(by Web Label)* v2.5** : logo vectoriel `AC` Proposition 1, polices sobres pré-refonte (`Georgia` + `system-ui`), suppression des formats (Genre uniquement), 100 % français, base contrôle qualité Web Label & transparence IA | `f3f7d7e` poussé sur `main` | Audit complet multi-états `360 px` |
| 2026-12-17 | Porte **Responsive `360 px` multi-états & Audit Code/Coquilles** ajoutée au Workflow HBI (`8d062a9`) + audit exhaustif & correction des 5 défauts (`d4b9193`) | `build` 873 ms · `oxlint` 0/0 · `test` 11/11 · Contre-audit `360/768/1440` PASS | Chantier approfondi Créateurs |
| 2026-12-17 | **Studio Créateur v2.6 (`Devenir créateur`)** : Maison des Créateurs, brouillons multi-œuvres, chapitres, export PDF réel | `28ba700` poussé sur `main` | Ajustements produit |
| 2026-12-17 | **Afrocomics v2.7** : suppression totale IA, extraction PDF réelle `pdfjs-dist` (doubles pages & pages blanches), mode clair par défaut (`afrocomics:theme:v2`), menu tiroir droite→gauche, tarification Abonnements + modération automatique des prix Web Label | `f27939e` poussé sur `main` (`build` · `oxlint` 0/0 · `test` 11/11) | Retours architecture & tarifs |
| 2026-12-18 | **Règle Workflow HBI `1 page = 1 fonction` (`d81731b`) + Afrocomics v2.8** : suppression plafond prix, révision de tarifs après lancement (inflation/promo + politique abonnés + historique), page dédiée `/createurs` scalable, découpage de `Devenir créateur` en 6 pages dédiées | `2077ed1` poussé sur `main` (`build` 1,30 s · `oxlint` 0/0 · `test` 11/11) | Retours UX & logo |
| 2026-12-18 | **Afrocomics v2.9** : retour contextuel vers la vraie page d’origine (`navHistory.ts` + restauration scroll), filtres/onglets conservés dans l’URL, `Chapitre suivant` direct dans le lecteur, suppression en 2 étapes dans le Studio, logo `AC` sans cadre extérieur (+ PNG `180/192/512`) | `4ae9709` poussé sur `main` (`build` 973 ms · `oxlint` 0/0 · `test` 11/11 · Audit `360/768/1440` **30/30 PASS**) | Passage en N2 |
| 2026-12-18 | **Afrocomics v3.0 — Passage en N2 (Supabase temps réel)** : projet `afrocomics-n2` (`eu-west-3`), schéma propre RLS + triggers serveur + bucket privé `work-pages`, 3 Edge Functions (`get-chapter-pages`, `checkout-sandbox`, `admin-review-work`), pages `/compte` & `/admin`, purge 32 fichiers legacy, registre `GAB_05` | `ef41ead` poussé sur `main` (`build` 1,08 s · `oxlint` 0/0 · `test` 8/8 · Advisors `0/0` · `scan_antifake` `P0=0` · Audit E2E live + `360/768/1440` Clair/Sombre **100 % PASS**) | Configurer 2 vars env Vercel, tester `/compte` + `/admin`, puis sauvegarder N2 sur Drive avant N3 |
| 2026-12-22 | **Sauvegarde jalon N1 validée + règle Workflow HBI** : tag Git `v2.9-n1-final` (`4ae9709`) poussé sur GitHub + upload `Afrocomics_N1_v2.9_4ae9709.zip` dans Drive `07_ARCHIVES_ET_BACKUPS_PROJETS/Afrocomics/` (`1SR2op2mYf-hq1sj3Io25k70Y13jTRusI`) + règle de sauvegarde automatique aux transitions d’étapes (`N1→N2`, `N2→N3`) ajoutée au Workflow HBI | Tag `v2.9-n1-final` · Drive `1SR2op2mYf-hq1sj3Io25k70Y13jTRusI` · `valider.py --strict` **OK** (`2 965` mots) | Tests propriétaire sur Vercel N2 |
| 2026-12-22 | **Audit intégral N2 & correctif v3.0.1 (14 bugs corrigés)** : immunité `onAuthStateChange` au retour du sélecteur de fichiers Android (`visibilitychange`), 2 boutons mobiles dédiés (`Ajouter des images` + `Importer un PDF`) avec `.visually-hidden` et repli extensions, plafond 40 planches sur doubles pages PDF, fond blanc PNG→JPEG, debounce `PATCH` Studio (450 ms) & progression (800 ms), renumérotation contiguë à la suppression, export PDF sans erreur CORS sur URL signées, séparation erreur réseau / paywall dans `ReaderPage`, garde suppression œuvres achetées (`FK 23503`), masquage créateurs `0` œuvre publiée + `admin-review-work` v2 | `build` 983 ms · `oxlint` 0/0 · `test` 8/8 · Audit E2E live (image JPG + PDF 2 pages/double-page → 4 planches, reload direct, export PDF 227 Ko, focus/tab-switch, `360×800` Clair/Sombre) **100 % PASS** | Nouveaux tests propriétaire sur mobile & PC |
