# Mémoire Vivante & Suivi du Projet — Afrocomics *(by Web Label)*

- **Dernière mise à jour :** 2026-12-17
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
  - **Couleurs conservées :** Dark Obsidian par défaut (`#090B10`) + Mode Clair Papier (`#F7F5EF`), accents Vermillon (`#FF5336` / `#D9381E`) & Or Solaire (`#F5B82E`).
  - **Typographie sobre d’origine restaurée (pré-refonte) :** `Georgia, 'Times New Roman', serif` (titres éditoriaux sérieux) + `system-ui, -apple-system, 'Segoe UI', sans-serif` (interface & marque) + `ui-monospace` (repères chiffrés) — abandon définitif des polices typées manga/anime (`Syne` / `Plus Jakarta Sans`).
- **Logo Afrocomics (`AC` Proposition 1 validée) :** Emblème SVG vectoriel sur mesure (`public/icon.svg`, `src/components/BrandLogo.tsx`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`) — double cadre carré (carré extérieur net + cadre intérieur Or Solaire à 4 coins rentrants) + monogramme diagonal **`A`** (blanc / obsidienne en mode clair) et **`C`** (vermillon).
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
- `[2026-12-17]` **Politique Qualité, Anti-Arnaque & Transparence IA (Web Label) :** chaque œuvre soumise est vérifiée par **Web Label** avant publication sur **Afrocomics** (qualité des planches, authenticité/anti-arnaque de l’offre, conformité de la déclaration **Création originale** vs **Assisté par IA**). Toute assistance IA non déclarée entraîne refus ou retrait.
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
  - [x] **Studio Créateur v2.6 (`Devenir créateur` · Maison des Créateurs Afrocomics) :**
    - Navigation renommée `Devenir créateur` + Hero éditorial prestige + 4 piliers créateurs.
    - **Studio multi-œuvres avec brouillons & sauvegarde automatique locale** (`afrocomics:n1:library:v2`, pré-rempli avec 1 brouillon d’exemple « Les Chroniques du Phare »).
    - **Onglet 1 `Fiche & Identité` :** aperçu carte catalogue en direct, vrai import de couverture image (`JPG/PNG/WebP`), déclaration transparente obligatoire `Création originale` vs `Assisté par IA (déclaré)`, publication dans le catalogue prototype / retour en brouillon (cycle de vie Wattpad) et rappel de la validation unique Web Label à la 1re publication.
    - **Onglet 2 `Chapitres & Planches` :** table des chapitres façon Wattpad/Webtoon (créer, réordonner `↑/↓`, publier ou garder un chapitre en brouillon privé, gratuit vs payant), zone glisser-déposer / import multi-images avec tri numérique automatique + détection PDF, réorganisation des planches `←/→`, **Aperçu Lecteur Continu `<dialog>`**, et **vrai export PDF téléchargeable** (`src/lib/studioPdf.ts`, PDF 1.4 pur sans dépendance).
    - **Onglet 3 `Atelier IA & PDF` :** aperçu interactif N1 complet (brief → choix direction visuelle → génération storyboard & planches → injection directe dans un chapitre brouillon avec bascule automatique sur `Assisté par IA (déclaré)` + export PDF), conçu pour brancher **Gemini API côté serveur (Edge Function Supabase) en N2** avec quotas & plafonds (P02/P10).
    - **Lecture réelle des chapitres publiés :** toute œuvre publiée depuis le Studio apparaît dans `/decouvrir` et ouvre ses propres chapitres & planches dans `WorkDetailPage` et `ReaderPage`.
  - [x] **Audit exhaustif multi-états `360 / 768 / 1440 px` + hygiène code & corrections (v2.5.1) :**
    - Ajout de la porte obligatoire **Responsive `360 px` multi-états (anti-rognage interne) & Audit Code/Coquilles** au Workflow Digital HBI (`AGENTS.md`, `GAB_06`, `90_RECETTE_SITE.md`, `RESSOURCES_PERSO.md`), validée `OK` par `valider.py --strict`.
    - **5 défauts réels détectés & corrigés :**
      1. `P0` Modale d’achat (`dialog.tc-dialog`) rognée à `360 px` → `overflow-x: hidden`, grille `minmax(0, 1fr)`, actions empilées verticalement sur mobile (`0` scrollbar horizontale, `allFit: true` Sombre + Clair).
      2. `P1` Badge `✓ Débloqué` rogné à droite de `SCIENCE-FICTION` sur cartes 2 colonnes `360 px` → `flex-wrap: wrap` propre (`topBadgesFit: true`).
      3. `P1` Champ tarif `/publier` bloqué sur `2.99` par `step="0.5"` → corrigé en `step="0.01"` (`inputMode="decimal"`).
      4. `P1` Bannière de confirmation `/publier` hors écran après soumission → déplacée près du bouton d’envoi + scroll fluide dans le viewport.
      5. `P2` 5e miniature Hero rognée au bord droit à `360 px` → grille 5 colonnes responsive `repeat(5, minmax(0, 1fr))` (`allThumbsInside360: true`).
    - Hygiène code : retrait du sélecteur mort `.header-lang-desktop`, commentaire obsolète `Syne` purgé, migration propre de la clé `localStorage` (`afrocomics:n1:library:v1` avec repli hérité), `minmax(0, 1fr)` défensif sur les grilles et nouveaux tests de non-régression dans `tests/project-invariants.test.mjs`.
- **Prochaine grande étape (priorité immédiate après validation de ce commit) :**
  - [ ] **Approfondissement solide de l’espace & parcours Créateurs** (vision resserrée créateurs : formation / accompagnement création y compris assistée par IA façon Chariow, soumission complète, profil créateur enrichi, tableau de bord / ressources créateurs en N1 avant branchement N2).
  - [ ] Passage en **N2** (connexion Supabase, Auth, stockage privé planches `work-pages`, file de revue manuelle Web Label avant publication, checkout Stripe / PayPal sandbox).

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
| 2026-12-17 | **Studio Créateur v2.6 (`Devenir créateur`)** : Maison des Créateurs, brouillons multi-œuvres auto-sauvegardés, chapitres brouillon/publié façon Wattpad/Webtoon, import réel d’images & détection PDF, aperçu lecteur continu, vrai export PDF client (`studioPdf.ts`), Atelier IA interactif N1 prêt pour Gemini API serveur en N2 | `build` 855 ms · `oxlint` 0/0 · `test` 11/11 · Audit multi-états `360/768/1440` Sombre & Clair **100 % PASS** (PDF 524 Ko + publication + lecteur vérifiés) | Retour propriétaire sur Vercel puis passage N2 (Supabase + Gemini Edge Function + 1re modération Web Label) |
