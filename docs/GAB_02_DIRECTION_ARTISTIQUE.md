# Fiche Direction Artistique — Tchitchavi (v2)

- **Date :** 2026-12-16
- **Type de produit & Niveau :** `SITE` (Plateforme Mangas, BD, Comics & Webtoons africains) · **`N1 — Prototype`** · **Statut : Commercialisable**
- **Ambiance en 3 mots :** **Électrique · Narratif · Cinématographique**
- **Idée directrice (1 phrase) :** Un cinéma d’encre et de couleur où chaque couverture manga, BD ou webtoon africain explose hors du cadre et donne envie de lire en un clic.

---

## 1. Archétype(s) & Différenciation
- **Archétype socle (65 %) :** **Tech / Dark / Cinéma-Média** — fonds Obsidienne (`#090B10`) et surfaces stratifiées qui laissent 100 % de l’espace chromatique aux couvertures illustrées (comme les meilleures plateformes d’animation/manga, complétées par un vrai mode clair **Papier Mangaka `#F7F5EF`**).
- **Archétype d’accent (35 %) :** **Culture Pop / Manga Editorial** — trame halftone discrète, filets d’encre nets, badges formats colorés (`MANGA`, `WEBTOON`, `BD`, `COMICS`), typographie display à fort caractère, numérotation éditoriale monospace.
- **Gestes signatures mémorables :**
  1. **Hero Cinéma-Spotlight Interactif** : scène plein cadre dont l’atmosphère lumineuse s’adapte à l’œuvre sélectionnée, avec sélecteur rapide de 4 couvertures illustrées à droite et accès instantané à l’aperçu gratuit.
  2. **Lecteur Immersif BD / Manga / Webtoon** : bascule instantanée scroll vertical Webtoon ↔ mode page Manga (clavier `←`/`→`, contrôles escamotables, barre de progression fine en haut, vraies planches illustrées + dialogues bilingues FR/EN).
- **Ce qu’on s’interdit explicitement :**
  - Le rendu « maquette CSS abstraite » (couvertures toutes identiques en rayures/cercles CSS).
  - Les polices système banales (`Georgia` / `system-ui`) ou les textes minuscules `8–10px` illisibles.
  - Les gradients bleu-violet SaaS génériques et les promesses creuses (« Révolutionnez… », faux compteurs d’abonnés).

---

## 2. Calibration des 8 Curseurs Stylistiques

| # | Curseur | Choix précis pour Tchitchavi |
|---|---|---|
| 1 | **Densité d’information** | Équilibrée & visuelle : priorité aux couvertures grand format, métadonnées courtes en pills lisibles, zéro surcharge d’outils secondaires |
| 2 | **Température & Palette** | Dark-first profond (`#090B10`) + Vermillon Mangaka (`#FF4D2E` / `#E03E22`) + Or Solaire (`#F5B82E`) + mode clair Papier Mangaka (`#F7F5EF`) |
| 3 | **Typographie & Échelle** | `Syne` (Display 700–800) + `Plus Jakarta Sans` (Corps/UI 400–700, ≥ 15–16 px) + `JetBrains Mono` (Chapitres, prix FCFA, tags) |
| 4 | **Géométrie & Rayons** | Angles précis et dynamiques (`6–12px` cartes/boutons, couvertures `8px` bordées d’un filet fin `1px`, pills `999px` pour les filtres) |
| 5 | **Matière & Profondeur** | Encre profonde, verre fumé léger sur la barre de navigation sticky, trame manga halftone ultra-subtile, halos ambiants dérivés des couvertures |
| 6 | **Motion & Rythme** | Nerveux et fluide (`160–280ms`, `cubic-bezier(0.22, 1, 0.36, 1)`), élévation tactile des couvertures au survol, progression de lecture au scroll (`animation-timeline: scroll()`), `prefers-reduced-motion` strict |
| 7 | **Imagerie, Icônes & Logo** | Nouveau logo SVG Tchitchavi (case manga + éclair/page en « T ») + 12 couvertures illustrées originales manga/BD/webtoon + 4 planches séquentielles illustrées + icônes `lucide-react` |
| 8 | **Voix & Ton éditorial** | Direct, passionné, culturel et chaleureux (vouvoiement naturel et accessible en FR, ton fluide en EN, zéro jargon technique) |

---

## 3. Système Visuel Concret (Source des Tokens)
- **Modes pris en charge :** Sombre (défaut immersif) + Clair (« Papier Mangaka »), synchronisés avec `<meta name="color-scheme">` et `localStorage`.
- **Couleurs (contraste vérifié ≥ 4,5:1 texte / ≥ 3:1 UI) :**
  - Canvas (`--bg-canvas`) : Dark `#090B10` / Light `#F7F5EF`
  - Surface élevée (`--bg-surface`) : Dark `#12151F` / Light `#FFFFFF`
  - Surface carte (`--bg-card`) : Dark `#181C28` / Light `#EFECE3`
  - Texte principal (`--ink-primary`) : Dark `#F7F6F2` / Light `#111319`
  - Texte secondaire (`--ink-secondary`) : Dark `#A8B0C0` / Light `#4D5465`
  - Accent principal (`--accent`) : `#FF5336` (lisible sur sombre) · Bouton plein (`--accent-solid`) `#D9381E` avec texte `#FFFFFF` (contraste ≥ 5,0:1)
  - Accent secondaire (`--gold`) : `#F5B82E` avec texte `#090B10` dessus (contraste > 11:1)
  - Couleurs formats : Manga `#FF5336` · Webtoon `#1ED2A0` · BD `#F5B82E` · Comics `#9280FF`
- **Typographie (100 % OFL — Commercial OK) :**
  - Display : `Syne` (700, 800)
  - Corps & UI : `Plus Jakarta Sans` (400, 500, 600, 700)
  - Technique / Prix : `JetBrains Mono` (500, 700)

---

## 4. Garde-Fous Accessibilité & Fluidité
- Contraste texte sur images/couvertures toujours protégé par un dégradé sombre opaque (`rgba(9, 11, 16, 0.92)` en bas de carte / bannière).
- `prefers-reduced-motion: reduce` neutralise animations et transitions.
- LCP optimisé (`fetchpriority="high"` sur la couverture héroïque active, `loading="lazy"` sur les cartes hors écran, `aspect-ratio` explicite anti-CLS).
- Modales natives `<dialog>` (`showModal()`, `Esc`, light-dismiss, `overscroll-behavior: contain`).
- Cibles tactiles ≥ 44 px et police mobile ≥ 16 px sur les corps de texte et champs.
