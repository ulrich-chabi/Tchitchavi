# Rapport de Livraison N3 — Afrocomics *(by Web Label)*

- **Date :** 2027-01-02
- **Version / Tag jalon N2 préalable :** `v4.1-n2-final` (`5474385`) · Archive Drive `Afrocomics_N2_v4.1_final_5474385.zip` (`1DGtJEq92PLaESbWvo8ujnSR0zPXzmkQ9`)
- **Version N3 initiale :** `v5.0-n3-launch` (`5c70f3c`) · **Rebuild HBI v2.5 :** `v5.1-n3-v25` (`8ae3338`)
- **Environnement :** Production N3 (`afrocomics-n2` / `hghyxwtknvvmvlnittwk` Paris `eu-west-3` + déploiement Vercel `main`)
- **Niveau atteint :** **`N3 — Produit Final Commercialisable (v5.2 — Conversion Ads & Inter Sans-Serif)`**

---

## 1. Ce qui a été livré (Fait)
- **Purge totale N2 → N3 (`0 %` démo / `0 %` prototype / `0 %` sandbox) :**
  - Base Supabase purgée (`0` série démo, `0` créateur démo, `0` achat sandbox, compte test `audit.v31@afrocomics.app` supprimé ; compte admin propriétaire `hbi.sukuna@gmail.com` et son brouillon privé intégralement préservés).
  - Suppression définitive de `demoWorks.ts`, `n2Api.ts`, `checkout-sandbox` (remplacé en prod par HTTP `410 Gone`), bandeau test haut, `Catalogue démo`, presets d’essai, et badge redondant *« Vérifié par Web Label »*.
  - États vides éditoriaux neutres et commerciaux sur `/`, `/decouvrir` et `/createurs` prêts à accueillir les premières vraies séries créateurs.
- **Architecture Paiement Live sans simulation :**
  - Déploiement de `create-chapter-checkout` (`v1`, rate-limitée `20 req/min`, vérification serveur prix/planches/anti-auto-achat + vérification accord renonciation rétractation numérique `waive_withdrawal`, bloque tout paiement fictif en HTTP `503` tant que `PAYMENT_PROVIDER` et `PAYMENT_MERCHANT_SECRET_KEY` ne sont pas configurés).
  - Déploiement de `payment-webhook` (`v1`, vérification signature cryptographique HMAC-SHA256 en temps constant + protection anti-rejeu 5 min + déblocage idempotent).
  - `CheckoutModal` conforme au processus « double clic » (case d’acceptation CGV et renonciation au droit de rétractation numérique).
- **Suite juridique complète Web Label (8 pages interconnectées) :**
  - Configuration éditeur centralisée dans `src/config/legalConfig.ts` (surchargeable via `VITE_LEGAL_*`, zéro faux numéro RCCM/IFU inventé).
  - 8 pages complètes dans `src/components/TrustCenter.tsx` : `/mentions-legales`, `/conditions` (CGU), `/remboursements` (CGV), `/confidentialite`, `/cookies`, `/regles-contenu`, `/droits-auteur` (Notice & Takedown), `/guide-createurs` — cadrées sur le droit béninois (**Loi n° 2017-20 Code du numérique Livres IV–VI + APDP**), **OHADA**, **Accord de Bangui (OAPI)**, **Convention de Berne**, **RGPD** et **Directive UE 2011/83/UE**.
- **Durcissement sécurité HTTP & SEO (`90_RECETTE_SITE.md`) :**
  - En-têtes `HSTS`, `CSP`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` configurés dans `vercel.json`, `netlify.toml` et `public/_headers`.
  - `robots.txt` excluant `/admin`, `/compte`, `/devenir-createur`, `/lire/` ; balises Open Graph / Twitter + JSON-LD (`Organization` Web Label & `WebSite` Afrocomics) dans `index.html`.
  - Unification source de vérité du thème Clair/Sombre (`:root` / `:root[data-theme="dark"]`) + nettoyage automatique des anciennes clés `localStorage` N1/N2.

- **Rebuild N3 Workflow Digital HBI v2.5 (`v5.1-n3-v25`, 2027-01-01) :**
  - **Copywriting & Conversion trafic froid (`07_` + `08_`) :** réécriture complète sur l’ADN validé **Option A (Direct Créateur & Anti-PDF WhatsApp)** au **vouvoiement** (`src/data/marketingContent.ts`, `i18n.ts`, `HomePage.tsx`, `ChapterSalesPage.tsx`, `StudioRulesPage.tsx` et tous les écrans secondaires), levée d’objections `CLOSER` près des CTA, accordéons FAQ `BLUF` natifs (`<details>`), purge totale des clichés IA et tirets cadratins décoratifs.
  - **SEO + AEO/GEO & Pré-rendu statique SSG (`CAP_CONTENU_SEO_GEO_CMS`) :** pré-rendu au build (`src/entry-server.ts` + `scripts/prerender.mjs` + `src/config/seoRoutes.ts`) des **12 routes publiques et légales** (`dist/<route>/index.html`) avec HTML sémantique complet dès le premier octet, `<title>` / `<meta description>` / `<link rel="canonical">` / Open Graph dédiés, JSON-LD `Organization` + `WebSite` + `WebPage`/`CollectionPage` + `BreadcrumbList` + `FAQPage`, génération systématique de `dist/sitemap.xml`, `vercel.json` (`cleanUrls: true`, `trailingSlash: false`) et `robots.txt` différenciant bots de recherche/citation IA (`OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`, `Claude-User` autorisés, dont `/devenir-createur/regles`) et bots d’entraînement IA (`GPTBot`, `ClaudeBot`, `Google-Extended`, `CCBot` bloqués).
  - **Performance Web, CWV & Plancher typo `12 px` (`09_` + `03_`) :** découpage `React.lazy` + préchargement d’hydratation sans flash (`src/lib/routeChunks.ts`, `main.tsx` avec garde `data-prerender-path`), chunk applicatif initial ramené de `691 KB` à **`117 KB` (`35,7 KB` gzippé)** avec séparation `vendor-react` / `vendor-supabase`, `content-visibility: auto` + `contain-intrinsic-size` sous la ligne de flottaison, `sw.js` `v3` par route, plancher `>= 12 px` sur 100 % de `App.css`, mesure `65ch`, et correction du contraste tiroir mobile Clair↔Sombre (source unique `:root` / `:root[data-theme="dark"]` sans `backdrop-filter` bloquant sur `.site-header`).
  - **Durcissement Backend OWASP 2025 (`06_`) :** redéploiement des 3 Edge Functions (`create-chapter-checkout` v2, `get-chapter-pages` v4, `admin-review-work` v3) avec **double rate limiting (User ID + IP SHA-256)** et validation UUID stricte (`A10:2025`) vérifiée en live (`HTTP 400`).
  - **Analytics orienté vie privée (`CAP_ANALYTICS_TRACKING_AB`) :** adaptateur `src/lib/analytics.ts` strictement bloqué à `0` requête avant consentement explicite, événements `lowercase_with_underscores`, classification `AI traffic`, exécution différée hors chemin INP + `fetchLater()`.
- **Évolution Commerciale v5.2 (`v5.2-n3-ads-inter`, 2027-01-02 — benchmarking Chariow & police sans-serif) :**
  - **Grille transparente commissions & versements :** bloc 3 métriques **`0 F CFA` d’abonnement fixe · `10 %` fixe par vente (`90 %` au créateur) · reversement sous `72 h ouvrées`** affiché sur `/`, `/devenir-createur/regles`, FAQ `BLUF`, `legalConfig.ts` (`v1.1`) et `/guide-createurs`. **Zéro Mobile Money** (Carte bancaire, PayPal, Apple Pay, Google Pay uniquement, conformément à la consigne propriétaire).
  - **Outils conversion Ads réels (Supabase + Edge Functions + Studio + Acheteur) :**
    - Migration Postgres `20270102000100_creator_pixels_bundles_promos.sql` appliquée en prod (`creators.meta_pixel_id` / `tiktok_pixel_id`, `works.bundle_enabled` / `bundle_price_amount` / `bundle_price_currency`, table privée `promo_codes` sous RLS owner/admin uniquement sans `SELECT` public, `purchases.purchase_kind` + `promo_code_id`, `private.increment_promo_code_use`).
    - Edge Functions redéployées (`create-chapter-checkout` **v3** avec `action: 'preview_promo'` + checkout `bundle` + remise calculée côté serveur ; `payment-webhook` **v2** débloquant `bundle` et incrémentant les codes promo de manière idempotente).
    - **Pixels Meta & TikTok opt-in (`P07`) :** configurables dans le Studio Créateur (`/devenir-createur`), bloqués à `0` script / `0` requête tant que le visiteur n’a pas cliqué explicitement sur `Accepter` dans `CreatorPixelConsentBar` (bandeau affiché uniquement sur les fiches d’un créateur ayant renseigné un pixel ; politique `/cookies` v1.1 mise à jour).
    - **Pack Intégral de la série (Bundle) + Codes promo créateur :** configuration Pack Intégral dans `StudioChaptersListPage`, gestion CRUD des codes promo dans `StudioDashboardPage`, carte d’achat Pack Intégral sur `WorkDetailPage` et `ChapterSalesPage`, champ code promo vérifié côté serveur dans `CheckoutModal`.
  - **Typographie 100 % Sans-Serif auto-hébergée (`Inter Variable`) :** `@fontsource-variable/inter` remplace `Georgia` sur l’ensemble du site (`inter-latin-wght-normal-*.woff2` auto-hébergé, `0` requête Google Fonts).
  - **Correctifs UI audit live v5.2 :** centrage vertical exact (`inline-flex`) des 8 onglets `.chip-btn` juridiques et suppression définitive du délai de repeinture Chromium lors de la bascule Clair ↔ Sombre dans le tiroir mobile ouvert (`is-theme-switching` + retrait `:root:has(> head > meta[name="color-scheme"])` + suppression `backdrop-filter`).

---

## 2. Vérifié avec preuves observables (Plancher P01 & `90_RECETTE_SITE.md`)

| Critère / Scénario | Environnement & Jeu de données | Résultat observé | Statut | Preuve |
|---|---|---|---|---|
| **Lint, Build SSG & TypeScript** | Build prod Vite 8 (`tsc -b && vite build && vite build --ssr && prerender.mjs`) | `oxlint` `0` err / `0` warn (53 fichiers) · 12 routes SSG + `sitemap.xml` · `Inter Variable` auto-hébergé (`49,3 KB` latin woff2) · `index-*.js` = `135,8 KB` (`40,6 KB` gzip) | **PASS** | Commande CLI vérifiée |
| **Invariants Sécurité, N3, v2.5 & v5.2** | `node --test` (`project-invariants.test.mjs`) | `10 / 10` suites vertes (RLS incl. `promo_codes`, OWASP 2025, SSG/AEO, commissions `10 % / 72 h`, pixels opt-in, bundle, `Inter Variable`, zéro Mobile Money) | **PASS** | Sortie `npm test` |
| **Vulnérabilités prod** | `npm audit --omit=dev` | `0 vulnerabilities` | **PASS** | Sortie CLI |
| **Scan Anti-Fake `--strict`** | `scan_antifake.py` sur `src/` & `supabase/functions/` | `P0=0 · P1=0 · P2=0` (`VERDICT PROPRE` — 47 + 4 fichiers) | **PASS** | `GAB_05` clôturé |
| **Supabase v5.2 (DDL + Edge Functions)** | `hghyxwtknvvmvlnittwk` (migration `20270102000100`, `create-chapter-checkout` v3, `payment-webhook` v2) | `ACTIVE`, Advisor sécurité : `0` nouvel avertissement | **PASS** | MCP Supabase live |
| **Rendu Inter Sans-Serif, Commissions & Zéro traceur** | Audit navigateur live `1440 / 768 / 360 px` (Clair ↔ Sombre) | `0` erreur console/hydratation, `0` Georgia/serif, `0` requête `fonts.googleapis.com` / `facebook` / `tiktok` sur `/`, grille `0 F CFA / 10 % / 72 h` alignée, `0` overflow horizontal, tiroir mobile Clair ↔ Sombre instantané, 8 onglets légaux centrés | **PASS** | Captures `final_step_59.png`, `final_step_93.png` |

---

## 3. État des 10 Piliers du Plancher (`01_NOYAU_ET_PLANCHER.md`)
- **P01 (Preuve observable) :** **PASS** — toutes les vérifications sont exécutées et distinguées des limites opérateur ci-dessous.
- **P02 (Secrets & données) :** **PASS** — `0` secret dans Git/bundle, `.env.local` ignoré, aucune donnée personnelle tierce.
- **P03 (Autorisation serveur) :** **PASS** — RLS 100 % activé, `admin-review-work`, `get-chapter-pages`, `create-chapter-checkout` et `payment-webhook` vérifient strictement JWT/rôle/signature HMAC côté serveur.
- **P04 (Purge Anti-Fake) :** **PASS** — `GAB_05` clôturé à 100 %, `checkout-sandbox` détruit (`410 Gone`).
- **P05 (Confirmation irréversible) :** **PASS** — purge BDD exécutée uniquement après confirmation explicite du propriétaire et sauvegarde préalable sur Google Drive.
- **P06 (Sauvegardes & reprise) :** **ACTION OPÉRATEUR** — sauvegardes Git + archives Google Drive validées ; activer les sauvegardes automatiques quotidiennes / PITR dans le tableau de bord Supabase (plan Pro) dès montée en charge commerciale.
- **P07 (Conformité juridique datée) :** **PASS (cadré 2026-12-30)** — vérifié sur sources officielles (Loi n° 2017-20 Bénin / APDP, OHADA, OAPI Accord de Bangui, RGPD, Directive UE 2011/83/UE) ; à faire relire par un juriste béninois et compléter les champs `VITE_LEGAL_*` dès immatriculation définitive de Web Label.
- **P08 (Accessibilité & résilience) :** **PASS** — contrastes WCAG, focus visible, `Escape`, `prefers-reduced-motion`, `forced-colors`, états vides/chargement/erreur soignés, zéro stack trace exposée.
- **P09 (Licences commerciales) :** **PASS** — 100 % licences commerciales (`Inter` SIL OFL via `@fontsource-variable/inter`, `system-ui`, `lucide-react` ISC, `pdfjs-dist` Apache-2.0, `@supabase/supabase-js` MIT, SVG maison).
- **P10 (Coûts, quotas, anti-abus) :** **PASS** — rate-limiting serveur (`90 req/min` lecteur, `20 req/min` checkout), limites d’import PDF/planches (`30 Mo` / `40 pages`).

---

## 4. Limites connues & Actions Opérateur avant encaissement réel
- **Non exécuté (par choix propriétaire A2/A4) :**
  1. **Encaissement carte/PayPal Live :** `create-chapter-checkout` et `payment-webhook` sont en ligne et prêts ; l’encaissement réel s’active dès l’ajout des secrets Supabase `PAYMENT_PROVIDER`, `PAYMENT_MERCHANT_SECRET_KEY`, `PAYMENT_WEBHOOK_SECRET` et `PUBLIC_SITE_URL` (à noter : au Bénin, privilégier FedaPay, un Merchant of Record tel que Lemon Squeezy/Paddle, ou une entité éligible Stripe).
  2. **Immatriculation Web Label (`src/config/legalConfig.ts`) :** dès obtention du RCCM, de l’IFU, de l’adresse du siège, des adresses e-mail officielles et du domaine HTTPS final, renseigner les variables `VITE_LEGAL_*` et `VITE_PUBLIC_SITE_URL` dans Vercel puis redéployer (ce qui génère également `sitemap.xml` automatiquement).
  3. **Sécurité Auth Supabase :** activer *Leaked Password Protection* (HaveIBeenPwned) dans *Supabase Dashboard → Authentication → Settings* (relevé par l’Advisor sécurité).
  4. **Brouillon privé propriétaire :** le brouillon `Nouvelle œuvre` contient encore 2 anciennes planches d’essai pointant vers `/artworks/` ; il pourra les remplacer par ses vraies planches puis supprimer les 2 derniers fichiers de `public/artworks/`.
- **Performance Advisor Supabase (non bloquant) :** 2 avertissements `multiple_permissive_policies` (`SELECT` sur `works` et `work_chapters`) sans impact sécurité.

---

## 5. Déploiement, Retour arrière & Prochaine étape
- **Déploiement exécuté :** Edge Functions déployées sur `hghyxwtknvvmvlnittwk` + commit et push sur `github.com/ulrich-chabi/Tchitchavi.git` (`main`, déploiement automatique Vercel).
- **Procédure de retour arrière :** tag Git `v4.1-n2-final` (`5474385`) et archive complète `Afrocomics_N2_v4.1_final_5474385.zip` disponibles dans Google Drive (`07_ARCHIVES_ET_BACKUPS_PROJETS / Afrocomics`).
- **Prochaine étape recommandée :** connecter le nom de domaine officiel HTTPS (`VITE_PUBLIC_SITE_URL`) et renseigner les coordonnées finales Web Label (`VITE_LEGAL_*`) puis publier la première vraie série créateur sur Afrocomics.
