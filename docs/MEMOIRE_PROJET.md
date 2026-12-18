# Mémoire Vivante & Suivi du Projet — Afrocomics *(by Web Label)*

- **Dernière mise à jour :** 2026-12-18
- **Architecture de marque (définitive) :**
  - **Entreprise mère :** **`WEB LABEL`** (logo ruban cyan → violet finalisé)
  - **Marque commerciale / Plateforme :** **`Afrocomics`** (*by Web Label*) — ancien nom de code dossier/dépôt : `Tchitchavi`
- **Type(s) Workflow Digital HBI :** `SITE` (`10_SITES_WEB/Tchitchavi/`)
- **Capacités actives :** `CAP-SEO` (en préparation N2/N3) · Backend/Auth/Paiements reportés en **N2**
- **Niveau actuel :** **`N1 — Prototype & Exploration (UI / UX / Direction Artistique)`**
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
- **Stack technique & hébergement :** React 19, TypeScript, Vite 8, Tailwind CSS v4 + Design System CSS dédié (`src/App.css`, `src/index.css`), déployé automatiquement sur **Vercel** via `github.com/ulrich-chabi/Tchitchavi.git` (`main`). Backend Supabase existant conservé dans `supabase/` pour activation en **N2**.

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
- `[2026-12-17]` **Full français sans sélecteur de langue (+ règle Workflow HBI) :** suppression du switch FR/EN (les navigateurs modernes traduisent nativement via `<html lang="fr">`) et ajout de cette règle permanente dans `00_SOCLE/PROPRIETAIRE/RESSOURCES_PERSO.md` et `10_SITES_WEB/00_GUIDE_SITE.md`.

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
- **Prochaine grande étape (après validation propriétaire sur Vercel) :**
  - [ ] Passage en **N2** (connexion Supabase, Auth, stockage privé planches `work-pages`, file de 1re validation Web Label, Stripe / PayPal sandbox + gestion des révisions tarifaires d’abonnements côté serveur).

---

## 4. État du Registre de Purge (`GAB_05`) & Licences (`P09`)
- **Éléments démo N1 actifs (à purger avant N3) :** 11 œuvres illustrées de démonstration (`is_demo: true`), état bibliothèque/déblocage local (`localStorage`), textes légaux brouillon.
- **Licences vérifiées (`Commercialisable` — P09) :** polices système natives (`Georgia`, `system-ui`, `ui-monospace` — zéro dépendance tierce), `lucide-react` (MIT/ISC), logo SVG `AC` Afrocomics maison, illustrations originales `public/artworks/`.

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
| 2026-12-18 | **Afrocomics v2.9** : retour contextuel vers la vraie page d’origine (`navHistory.ts` + restauration scroll), filtres/onglets conservés dans l’URL, `Chapitre suivant` direct dans le lecteur, suppression en 2 étapes dans le Studio, logo `AC` sans cadre extérieur (+ PNG `180/192/512`) | `build` 973 ms · `oxlint` 0/0 · `test` 11/11 · Audit `360/768/1440` Clair & Sombre **30/30 PASS** (parcours A→E vérifiés, 0 `<rect>` dans `BrandLogo`, 0 erreur console) | Validation propriétaire sur Vercel puis passage N2 |
