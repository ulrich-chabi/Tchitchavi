# Mémoire Vivante du Projet — Tchitchavi

- **Dernière mise à jour :** 2026-12-16
- **Type(s) Workflow Digital HBI :** `SITE` (`10_SITES_WEB/Tchitchavi/`)
- **Capacités actives :** `CAP-SEO` (en préparation N2/N3) · Backend/Auth/Paiements reportés en **N2**
- **Niveau actuel :** **`N1 — Prototype & Exploration (UI / UX / Direction Artistique)`**
- **Statut d’usage & Licences (P09) :** **`Commercialisable`** (100 % licences commerciales vérifiées : Google Fonts OFL, Lucide MIT, illustrations originales générées sur mesure, SVG maison)

---

## 1. Identité, Stack & Direction Artistique Active
- **Promesse produit (1 phrase) :** Plateforme de lecture numérique dédiée aux **Scans**, **Manhuas**, **Comics** et **One-Shots** originaux — sobre, internationale, centrée sur l’immersion de lecture.
- **Archétype(s) & Style retenus ([`GAB_02_DIRECTION_ARTISTIQUE.md`](GAB_02_DIRECTION_ARTISTIQUE.md)) :** Dark Obsidian par défaut (`#090B10`) + Mode Clair Papier (`#F7F5EF`), accents Vermillon (`#FF5336` / `#E03C20`) & Or Solaire (`#F5B82E`), typo `Syne` + `Plus Jakarta Sans` + `JetBrains Mono`, animations maîtrisées.
- **Logo :** Emblème SVG minimaliste Tchitchavi (`public/icon.svg` + `BrandLogo.tsx`) — **uniquement un « T » net et affûté** dans son cadre sombre biseauté (zéro foudre, zéro sous-titre superflu).
- **Stack technique & hébergement :** React 19, TypeScript, Vite 8, Tailwind CSS v4 + Design System CSS dédié (`src/App.css`, `src/index.css`), déployé automatiquement sur **Vercel** via `github.com/ulrich-chabi/Tchitchavi.git` (`main`). Backend Supabase existant conservé dans `supabase/` pour activation en **N2**.

---

## 2. Décisions déjà tranchées (ne pas remettre en question sans raison)
- `[2026-12-16]` **Niveau & rythme :** rester en **N1** tant que l’UI/UX n’est pas 100 % validée ; backend reporté en **N2**.
- `[2026-12-16]` **Catégories officielles :** **`Scans`**, **`Manhua`**, **`Comics`**, **`One-Shot`** (jamais `Webtoon` ni `BD`).
- `[2026-12-16]` **Sobriété géographique :** pas de filtre par pays ni de tags pays collés aux œuvres ou en gros sur les cartes créateurs ; la ville/origine d’un auteur vit sobrement dans sa bio / page profil créateur.
- `[2026-12-16]` **Paiements universels uniquement au moment d’acheter :** aucune liste de moyens de paiement affichée avant le clic sur `Acheter` ; dans la modale d’achat, uniquement des moyens universels internationaux (**Carte bancaire Visa/Mastercard**, **PayPal**, **Apple Pay**, **Google Pay** — aucun moyen restrictif local).
- `[2026-12-16]` **Navigation & Recherche :** menu principal `Accueil`, `Rechercher` (mène au catalogue), `Créateurs`, `Bibliothèque`, `Publier` — aucune barre de recherche séparée dans l’en-tête.
- `[2026-12-16]` **Filtres Rechercher :** Format (`Scans`, `Manhua`, `Comics`, `One-Shot`), Genre, Prix (`Tous les prix`, `Gratuit`, `Payant · Prix croissant`, `Payant · Prix décroissant` avec tri alphabétique à prix égal) et Tri (`Populaires`, `Nouveautés`, `Alphabétique A–Z`).
- `[2026-12-16]` **Lecteur 100 % pur-images :** modes `Défilement` et `Page par page`, barres fixes affleurantes `top: 0` (zéro espace au scroll), clic sur planche pour masquer/afficher les barres, **aucun texte ajouté sous les planches**, zéro `Éco data`, zéro taille de texte, zéro bouton `Plein cadre`.
- `[2026-12-16]` **Catalogue N1 100 % illustré :** uniquement des titres dotés de vraies couvertures illustrées (11 œuvres dont 2 gratuites et 9 payantes).
- `[2026-12-16]` **Workflow Digital HBI :** ajout de la règle de **finition méticuleuse & souci du détail** dans `00_SOCLE/01_NOYAU_ET_PLANCHER.md`, `00_SOCLE/03_MOTEUR_DIRECTION_ARTISTIQUE.md`, `00_SOCLE/PROPRIETAIRE/RESSOURCES_PERSO.md` et `90_PLAYBOOKS_ET_GABARITS/GABARITS/GAB_06_CRITIQUE_VISUELLE_ET_UX.md`.

---

## 3. Avancement réel (Vérifié vs En cours)
- **Fait et vérifié (avec preuve) :**
  - [x] Évolution du Workflow Digital HBI validée par `python 99_MAINTENANCE/valider.py --strict` (`OK`, 0 erreur).
  - [x] Refonte complète v2.3 selon tous les retours du propriétaire : logo T pur, en-tête `Accueil` + `Rechercher`, catégories `Scans / Manhua / Comics / One-Shot`, sobriété géographique, paiements universels Carte/PayPal uniquement dans la modale d’achat, catalogue 100 % illustré avec filtres Prix/Tri intelligents, lecteur pur-images sans espace au scroll, page `Publier` Bento sans simulateur gadget, `Ma Bibliothèque` sans doublon de titre.
  - [x] Contrôles techniques : `npm run build` (`818 ms`, 98,5 Ko gzip), `npm run lint` (`0` erreur, `0` avertissement), `npm test` (`11/11` invariants PASS).
  - [x] Audit visuel & responsive complet sur **375×812 (téléphone)**, **768×1024 (tablette)** et **1440×900 (PC)** en modes Sombre & Clair sur les 7 routes : **0 débordement horizontal, 0 erreur réseau**, et 4 micro-détails supplémentaires (barre lecteur 375 px, onglets Bibliothèque en 2×2 mobile, Bento 2×2 tablette, header opaque) corrigés et contre-vérifiés `PASS`.
- **En cours / À faire ensuite :**
  - [ ] Validation finale de l’interface N1 sur Vercel par le propriétaire.
  - [ ] Passage en **N2** (connexion Supabase, Auth, stockage privé planches, checkout Stripe / PayPal sandbox).

---

## 4. État du Registre de Purge (`GAB_05`) & Licences (`P09`)
- **Éléments démo N1 actifs (à purger avant N3) :** 11 séries illustrées de démonstration (`is_demo: true`), état bibliothèque/déblocage local (`localStorage`), textes légaux brouillon.
- **Licences vérifiées (`Commercialisable` — P09) :** `Syne`, `Plus Jakarta Sans`, `JetBrains Mono` (OFL 1.1), `lucide-react` (MIT/ISC), logo SVG maison, illustrations originales `public/artworks/`.

---

## 5. Journal court des sessions
| Date | Ce qui a été fait | Commit / Preuve | Prochaine action exacte |
|---|---|---|---|
| 2026-12-16 | Refonte N1 v2.2 (DA, 12 illustrations, découpage pages) | `ffec244` poussé sur `main` | Retours propriétaire |
| 2026-12-16 | Règle « Travail méticuleux » ajoutée au Workflow HBI + refonte v2.3 (logo T pur, catégories Scans/Manhua/Comics/One-Shot, lecteur pur-images, filtres Prix/Tri, sobriété pays, paiements universels Carte/PayPal, responsive 375/768/1440 vérifié) | `build` 818 ms · `oxlint` 0/0 · `test` 11/11 · Audit 375/768/1440 PASS | Retour propriétaire sur Vercel puis passage N2 |
