# Mémoire Vivante — Afrocomics *(by Web Label)*

- **Dernière mise à jour :** 2027-01-02
- **Architecture de marque (définitive) :**
  - **Entreprise mère :** **`WEB LABEL`** (logo ruban cyan → violet finalisé)
  - **Plateforme commerciale :** **`Afrocomics`** (*by Web Label*) — dossier/dépôt : `Tchitchavi`
- **Type & Capacités (HBI v2.5) :** `SITE` (`10_SITES_WEB/Tchitchavi/`) · `CAP-AUTH`, `CAP-DATA`, `CAP-STORAGE`, `CAP-PAYMENTS-LIVE-READY`, `CAP-MODERATION`, `CAP-SEO-GEO`, `CAP-ANALYTICS`
- **Niveau actuel :** **`N3 — Produit Final Commercialisable (v5.2)`** · **Statut :** **`Commercialisable`** (`P01`–`P10` vérifiés)
- **Backend Production :** Supabase `afrocomics-n2` (`hghyxwtknvvmvlnittwk`, Paris `eu-west-3`) · Déploiement auto **Vercel** sur `github.com/ulrich-chabi/Tchitchavi.git` (`main`)
- **Sauvegardes jalons Google Drive (`07_ARCHIVES_ET_BACKUPS_PROJETS / Afrocomics`, `1Zaq5SiBdMBAlyk1BDFmDWPY-OBNSdD9D`) :**
  - N1 validée : tag **`v2.9-n1-final`** (`4ae9709`) · `Afrocomics_N1_v2.9_4ae9709.zip` (`1SR2op2mYf-hq1sj3Io25k70Y13jTRusI`)
  - N2 pré-refonte v4.0 : tag **`v3.1.1-pre-refonte`** (`7e7efaa`) · `Afrocomics_N2_v3.1.1_7e7efaa.zip` (`1JTNcWLR9E7Dzhogb-z5Tt2gz6W5GGx9t`)
  - N2 finale validée : tag **`v4.1-n2-final`** (`5474385`) · `Afrocomics_N2_v4.1_final_5474385.zip` (`1DGtJEq92PLaESbWvo8ujnSR0zPXzmkQ9`)

---

## 1. Direction Artistique & Décisions Verrouillées
- **DA éditoriale ([`GAB_02_DIRECTION_ARTISTIQUE.md`](GAB_02_DIRECTION_ARTISTIQUE.md)) :** 60/30/10 **Mode Clair papier ivoire `#F7F4EC` par défaut** + bascule **Ardoise sombre `#0E1015`** (source unique `:root` / `:root[data-theme="dark"]`, bascule instantanée sans latence) ; 1 seul accent Vermillon (`#CC361B` / `#E85D43`) isolé des tokens `--status-*` ; zéro AI slop ; `tabular-nums` ; **typographie 100 % Sans-Serif auto-hébergée (`Inter Variable` via `@fontsource-variable/inter`)** + `ui-monospace`.
- **Logo `AC` sans cadre extérieur :** cadre Or Solaire à 4 coins rentrants + monogramme `AC`. En-tête `Afrocomics.` seul ; pied de page `Afrocomics. · BY WEB LABEL`.
- **Règles produit verrouillées :**
  - **100 % français** (zéro sélecteur de langue), **Genre uniquement** (zéro formats), **zéro IA**, **sobriété géographique**, **aucun badge redondant « Vérifié par Web Label » sur les œuvres** (toute série publiée est contrôlée par défaut).
  - **1 page = 1 fonction** : `/`, `/decouvrir` (`Rechercher`), `/createurs`, `/bibliotheque`, `/compte`, `/admin`, `/devenir-createur` (pages dédiées Fiche / Chapitres / Éditeur / Guide) et 8 pages juridiques. Tiroir mobile droite → gauche (`Escape`). Retour contextuel dynamique (`navHistory.ts`).
  - **Modèle Chariow Chapitre par Chapitre + Conversion Ads (`v5.2`) :** chaque chapitre fixe librement son tarif (`Gratuit` ou prix libre `XOF` / `EUR` / `USD`, révisable après lancement), option aperçu 2 planches, page de vente directe `/oeuvre/:slug/:id/chapitre/:n`, **Pack Intégral de la série (Bundle)** dès 2 chapitres payants publiés, **codes promo créateur** vérifiés côté serveur (`promo_codes` privé sous RLS), et **Pixels Meta / TikTok opt-in** (zéro script avant clic explicite `Accepter`). **Paiements :** Carte bancaire, PayPal, Apple Pay, Google Pay uniquement (**zéro Mobile Money** par choix propriétaire). **Commissions affichées :** `0 F CFA` fixe · `10 %` fixe par vente (`90 %` au créateur) · reversement sous `72 h ouvrées`.
  - **Lecteur pur-images :** `Défilement` / `Page par page`, URL persistante `?ch=<n>`, planches privées (`work-pages`) servies par URL signées 90 s (`get-chapter-pages`).
  - **Modération Web Label (`/admin`) :** bureau maître-détail avec 4 KPI réels, inspection par chapitre, checklist 3 points, motifs rapides et note obligatoire avant refus.

---

## 2. État Production N3 (v5.0) & Actions Opérateur restantes
- **Voix & Copywriting (`07_` + `08_`) :** ADN **Option A (Direct Créateur & Anti-PDF WhatsApp)** au **vouvoiement (« vous »)** partout, ratio `80/20`, zéro cliché IA / tiret cadratin décoratif, levée d’objections `CLOSER` et FAQ `BLUF` natives sur `/` et `/devenir-createur/regles`.
- **SEO / AEO-GEO / CWV (`v5.1`) :** pré-rendu SSG au build des 12 routes publiques et légales (`dist/<route>/index.html`, `sitemap.xml`, JSON-LD `FAQPage`/`Organization`/`WebSite`), politique crawlers IA différenciée dans `robots.txt`, découpage `React.lazy` (`index-*.js` = `117 KB` / `35,7 KB` gzip), plancher `>= 12 px`, mesure `65ch`, analytics `src/lib/analytics.ts` bloqué à `0` requête avant consentement.
- **Durcissement OWASP 2025 :** double rate limiting (`User ID + IP SHA-256`) + validation UUID stricte sur `create-chapter-checkout` (`v2`), `get-chapter-pages` (`v4`) et `admin-review-work` (`v3`).
- **Actions opérateur côté Web Label :**
  1. Renseigner `VITE_LEGAL_*` (RCCM, IFU, siège, e-mails officiels) et `VITE_PUBLIC_SITE_URL` dans Vercel dès immatriculation définitive.
  2. Configurer les secrets paiement Live (`PAYMENT_PROVIDER`, `PAYMENT_MERCHANT_SECRET_KEY`, `PAYMENT_WEBHOOK_SECRET`) pour activer les achats payants (chapitres gratuits déjà 100 % ouverts).
  3. Activer *Leaked Password Protection* et sauvegardes automatiques dans Supabase Dashboard.

---

## 3. Journal synthétique
| Date | Version | Résumé & Preuves |
|---|---|---|
| 2026-12-16 → 18 | **v2.2 → v2.9 (N1)** | Identité Afrocomics, logo `AC`, PDF `pdfjs-dist`, `1 page = 1 fonction`, retour contextuel (`4ae9709`, Drive `1SR2op2mYf-hq1sj3Io25k70Y13jTRusI`). |
| 2026-12-18 → 26 | **v3.0 → v3.1.1 (N2)** | Backend Supabase RLS + Storage privé + 3 Edge Functions, pivot Chariow chapitre/chapitre, 15 correctifs CSS `360px` (`7e7efaa`, Drive `1JTNcWLR9E7Dzhogb-z5Tt2gz6W5GGx9t`). |
| 2026-12-29 → 30 | **v4.0 → v4.1.1 (N2 final)** | Refonte éditoriale 60/30/10, 8 correctifs métier, audit parcours 2027 (post-auth, `?ch=`, toasts, readiness), refonte `/admin` maître-détail, retrait badge redondant (`5474385`, tag `v4.1-n2-final`, Drive `1DGtJEq92PLaESbWvo8ujnSR0zPXzmkQ9`). |
| 2026-12-30 | **v5.0 (Passage N3)** | Purge totale BDD/code (`0/0/0`), `checkout-sandbox` → `410 Gone`, `create-chapter-checkout` + `payment-webhook`, suite juridique 8 pages (`legalConfig.ts`), CSP/HSTS, `oxlint` `0/0`, `test` `8/8`. |
| 2027-01-01 | **v5.1 (Rebuild N3 v2.5)** | Refonte Copywriting Option A + vouvoiement + CRO `CLOSER` + FAQ `BLUF`, SSG 12 routes + `sitemap.xml` + `robots.txt` IA, `React.lazy` (`117 KB`), plancher `12px`, analytics consent-gated, OWASP 2025 double rate limit (`User+IP`) déployé, `oxlint` `0/0`, `test` `9/9`, audit navigateur **100 % PASS**. |
| 2027-01-02 | **v5.2 (Ads & Inter Sans-Serif)** | Grille commissions transparente (`0 F CFA` / `10 %` / `72 h ouvrées`), migration `20270102000100` (`meta_pixel_id`/`tiktok_pixel_id`, `bundle_*`, `promo_codes` RLS), Edge Functions (`create-chapter-checkout` v3, `payment-webhook` v2), Pack Intégral + codes promo + Pixels Meta/TikTok opt-in, bascule complète vers **Inter Variable** sans-serif auto-hébergé, correctif bascule thème instantanée tiroir mobile + onglets légaux centrés, `oxlint` `0/0`, `test` `10/10`, audit navigateur **100 % PASS**. |
