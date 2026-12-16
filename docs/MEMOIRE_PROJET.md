# Mémoire Vivante du Projet — Tchitchavi

- **Dernière mise à jour :** 2026-12-16
- **Type(s) Workflow Digital HBI :** `SITE` (`10_SITES_WEB/Tchitchavi/`)
- **Capacités actives :** `CAP-SEO` (en préparation N2/N3) · Backend/Auth/Paiements reportés en **N2**
- **Niveau actuel :** **`N1 — Prototype & Exploration (UI / UX / Direction Artistique)`**
- **Statut d’usage & Licences (P09) :** **`Commercialisable`** (100 % licences commerciales vérifiées : Google Fonts OFL, Lucide MIT, illustrations originales générées sur mesure, SVG maison)

---

## 1. Identité, Stack & Direction Artistique Active
- **Promesse produit (1 phrase) :** La plateforme de mangas, BD, comics et webtoons africains : lire un aperçu gratuit en un clic, débloquer ses histoires favorites (FCFA / Mobile Money) et les retrouver dans sa bibliothèque.
- **Archétype(s) & Style retenus ([`GAB_02_DIRECTION_ARTISTIQUE.md`](GAB_02_DIRECTION_ARTISTIQUE.md)) :** 65 % **Cinéma-Média Dark** (surfaces encre obsidienne `#090B10` qui font jaillir les illustrations, + mode clair **Papier Mangaka `#F7F5EF`**) + 35 % **Culture Pop / Manga Editorial** (trames halftone subtiles, cadres nets façon planches, accents Vermillon Mangaka `#FF5336` / `#E03C20` & Or Solaire `#F5B82E`, typo `Syne` + `Plus Jakarta Sans` + `JetBrains Mono`).
- **Logo :** Nouvel emblème SVG original Tchitchavi (`public/icon.svg` + `src/components/BrandLogo.tsx` — case manga biseautée vermillon traversée d’une page/éclair doré formant le « T »).
- **Stack technique & hébergement :** React 19, TypeScript, Vite 8, Tailwind CSS v4 + Design System CSS dédié (`src/App.css`, `src/index.css`), architecture modulaire par pages (`src/pages/*`, `src/components/*`, `src/state/useLibraryState.ts`), hébergement statique prévu Vercel / Netlify / Cloudflare Pages ; backend Supabase existant conservé intact dans `supabase/` pour activation en **N2**.
- **Comptes / Services branchés :** Aucun en N1 (état local `localStorage` clairement étiqueté `Prototype N1` ; Supabase & passerelles FedaPay / Wave Business reportés en N2).

---

## 2. Décisions déjà tranchées (ne pas remettre en question sans raison)
- `[2026-12-15]` **Ancrage géographique :** République du Bénin (immatriculation cible), ouverture Afrique de l’Ouest / zone FCFA (UEMOA) + marchés voisins & diaspora.
- `[2026-12-15]` **Paiements cibles :** MTN Mobile Money (MoMo), Moov Money (Flooz), Celtiis Cash, Wave, Orange Money, Visa/Mastercard via FedaPay / Wave Business / KKiaPay / CinetPay.
- `[2026-12-16]` **Niveau & rythme :** rester en **N1** tant que l’UI/UX et l’effet « waouh » anime/manga/BD ne sont pas validés par le propriétaire ; backend reporté en **N2**.
- `[2026-12-16]` **Recentrage V1 :** concentrer l’interface sur la boucle cœur (Accueil vitrine, Découvrir, Fiche œuvre, Lecteur immersif, Profil créateur, Ma Bibliothèque N1, Publier / Devenir créateur, Confiance) et reporter les fonctionnalités secondaires en V2/V3 ([`ROADMAP_V1_V2_V3.md`](ROADMAP_V1_V2_V3.md)).
- `[2026-12-16]` **Refonte visuelle & logo :** nouveau logo SVG Tchitchavi, 11 couvertures illustrées originales manga/BD/webtoon + 1 planche séquentielle 3 cases (`public/artworks/*.jpg`, optimisées 720px ~130–225 Ko), lecteur immersif plein cadre, modale native `<dialog>`.

---

## 3. Avancement réel (Vérifié vs En cours)
- **Fait et vérifié (avec preuve) :**
  - [x] Migration vers le suivi Workflow Digital HBI v2.2 (`docs/MEMOIRE_PROJET.md`, `docs/GAB_02_DIRECTION_ARTISTIQUE.md`, `docs/ROADMAP_V1_V2_V3.md`).
  - [x] Création du nouveau logo SVG original (`public/icon.svg`, `BrandLogo.tsx`) et génération + optimisation de 12 illustrations manga/BD/webtoon originales (`public/artworks/`).
  - [x] Refonte complète du Design System CSS (`src/App.css`, `src/index.css`) et découpage du monolithe `App.tsx` (1 610 lignes → 320 lignes + 7 pages dédiées dans `src/pages/`).
  - [x] Contrôles techniques passés : `npm run build` (`1,02 s`), `npm run lint` (`0 erreur, 0 avertissement` sur 68 fichiers), `npm test` (`11/11 invariants PASS`), `scan_antifake.py` (`0` alerte P0 secret).
  - [x] Recette navigateur multi-passes réelle (`1440×900`, `768×900`, `390×844`, Dark Obsidian + Light Papier Mangaka, FR + EN, 0 erreur réseau/console) : 14 micro-défauts détectés puis tous corrigés et contre-vérifiés `PASS` (header 768px & 390px, chapitres mobile, contraste mode clair, badge « Débloqué », logo footer, `<select>` flèche unique, synopses & formulaires EN, 6 couvertures « Dernières sorties »).
- **En cours / À faire ensuite (priorisé) :**
  - [ ] Recueillir le retour visuel du propriétaire sur la nouvelle interface N1 (ajustements éventuels).
  - [ ] Une fois l’UI N1 validée : passer en **N2** (connexion projet Supabase staging, application des migrations V1, Auth, upload créateur privé, URL signées `get-preview-pages`, FedaPay/Wave sandbox).
- **Bloquants ou questions en attente :**
  - Validation esthétique et parcours N1 par le propriétaire avant passage en N2.

---

## 4. État du Registre de Purge (`GAB_05`) & Licences (`P09`)
- **Éléments fake/test encore actifs (N1 Prototype — à purger avant N3) :**
  - Catalogue de démonstration (25 œuvres fictives / 12 créateurs fictifs, `is_demo: true`, marqués `DÉMO` dans l’UI).
  - État bibliothèque/favoris/achats simulés stockés localement (`localStorage`, clairement étiquetés `Mode Prototype N1 — aucun débit réel`).
  - Couvertures & planches d’illustration de démonstration dans `public/artworks/` (œuvres originales générées pour le prototype, à remplacer par les vraies œuvres des créateurs inscrits en N3).
  - Pages légales du Centre de Confiance en statut brouillon (Loi n° 2017-20 Bénin / APDP, RCCM/IFU à compléter avant N3).
- **Licences vérifiées (`Commercialisable` — P09) :**
  - Polices : `Syne`, `Plus Jakarta Sans`, `JetBrains Mono` (Google Fonts — SIL OFL 1.1, usage commercial OK).
  - Icônes : `lucide-react` (ISC / MIT, usage commercial OK).
  - Visuels : SVG logo maison + illustrations originales générées sur mesure pour Tchitchavi.

---

## 5. Journal court des sessions
| Date | Ce qui a été fait | Commit / Preuve | Prochaine action exacte |
|---|---|---|---|
| 2026-12-16 | Recentrage V1 vs V2/V3, passage Workflow HBI v2.2, nouveau logo SVG, 12 illustrations manga/BD/webtoon, refonte complète UI/UX + lecteur immersif + 3 passes d’audit navigateur | `npm run build` OK · `oxlint` 0/0 · `npm test` 11/11 · Audit navigateur 1440/768/390 Dark+Light FR+EN PASS | Attendre validation du propriétaire sur l’UI N1 (ou ajustements), puis lancer le passage en N2 |
