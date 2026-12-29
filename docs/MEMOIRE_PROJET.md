# Mémoire Vivante — Afrocomics *(by Web Label)*

- **Dernière mise à jour :** 2026-12-29
- **Architecture de marque (verrouillée) :**
  - **Entreprise mère :** **`WEB LABEL`** (logo ruban cyan → violet finalisé)
  - **Plateforme commerciale :** **`Afrocomics`** (*by Web Label*) — dossier/dépôt : `Tchitchavi`
- **Type & Capacités (HBI v2.4) :** `SITE` (`10_SITES_WEB/Tchitchavi/`) · `CAP-AUTH`, `CAP-DATA`, `CAP-STORAGE`, `CAP-PAYMENTS-SANDBOX`, `CAP-MODERATION`, `CAP-SEO` (prêt N3)
- **Niveau actuel :** **`N2 — Produit Test`** (Supabase temps réel + données démo isolées `is_demo = true`) · **Statut :** **`Commercialisable`** (`P09` licences vérifiées)
- **Backend Supabase N2 :** `afrocomics-n2` (`hghyxwtknvvmvlnittwk`, Paris `eu-west-3`) · `https://hghyxwtknvvmvlnittwk.supabase.co` · Déploiement auto **Vercel** sur `github.com/ulrich-chabi/Tchitchavi.git` (`main`)
- **Sauvegardes jalons Google Drive (`07_ARCHIVES_ET_BACKUPS_PROJETS / Afrocomics`, `1Zaq5SiBdMBAlyk1BDFmDWPY-OBNSdD9D`) :**
  - N1 validée : tag **`v2.9-n1-final`** (`4ae9709`) · `Afrocomics_N1_v2.9_4ae9709.zip` (`1SR2op2mYf-hq1sj3Io25k70Y13jTRusI`)
  - N2 pré-refonte v4.0 : tag **`v3.1.1-pre-refonte`** (`7e7efaa`) · `Afrocomics_N2_v3.1.1_7e7efaa.zip` (`1JTNcWLR9E7Dzhogb-z5Tt2gz6W5GGx9t`)

---

## 1. Direction Artistique & Règles Verrouillées (ne jamais contredire)
- **DA éditoriale v4.0 ([`GAB_02_DIRECTION_ARTISTIQUE.md`](GAB_02_DIRECTION_ARTISTIQUE.md)) :** 60/30/10 **Mode Clair papier ivoire `#F7F4EC` par défaut** + bascule **Ardoise sombre `#0E1015`** ; 1 seul accent Vermillon (`#CC361B` / `#E85D43`) isolé des tokens sémantiques `--status-*` ; zéro AI slop (zéro halo radial/blob/tilt 3D) ; rayons concentriques ; `tabular-nums` ; polices sobres natives (`Georgia` + `system-ui` + `ui-monospace`).
- **Logo `AC` sans cadre extérieur :** cadre Or Solaire à 4 coins rentrants + monogramme `AC` (`BrandLogo.tsx`, `public/icon.svg`, PNG `180/192/512`). En-tête `Afrocomics.` seul ; pied de page `Afrocomics. · BY WEB LABEL`.
- **Produit & UX verrouillés :**
  - **100 % français** (zéro sélecteur de langue), **Genre uniquement** (zéro formats Scans/Webtoon/Comics), **zéro IA** sur le site, **sobriété géographique** (aucun filtre ni badge pays sur les œuvres).
  - **1 page = 1 fonction** : `/`, `/decouvrir` (menu `Rechercher`), `/createurs`, `/bibliotheque`, `/compte`, `/admin`, `/devenir-createur` (pages dédiées Fiche / Chapitres / Éditeur / Guide). Menu mobile tiroir droite → gauche (`Escape` + voile). Retour contextuel dynamique (`navHistory.ts`).
  - **Modèle Chariow Chapitre par Chapitre :** chaque chapitre fixe librement son tarif (`Gratuit` ou prix libre `XOF` défaut / `EUR` / `USD`, révisable après lancement avec historique), option aperçu 2 planches, page de vente Ads `/oeuvre/:slug/:id/chapitre/:n`, lien de vente verrouillé tant que série + chapitre non publiés avec `>= 1` planche. Paiements universels (Carte, PayPal, Apple Pay, Google Pay) affichés uniquement dans `CheckoutModal`.
  - **Lecteur pur-images :** modes `Défilement` et `Page par page`, barres `top: 0` masquables au clic, URL persistante `?ch=<n>`, planches servies via bucket privé `work-pages` + URL signées 90 s (`get-chapter-pages`).
  - **Validation unique Web Label (`/admin`) :** contrôle qualité & anti-arnaque obligatoire à la 1re mise en ligne ; chapitres suivants et révisions tarifaires publiés en direct.

---

## 2. État actuel (v4.1 — Vérifié) & Prochaines étapes N3
- **Actif et vérifié en N2 :**
  - RLS 100 % + Advisors Supabase `0/0` + 3 Edge Functions actives (`get-chapter-pages` v3, `checkout-sandbox` v3, `admin-review-work` v2) + accès permanent acheteurs garanti même après dépublication.
  - **Audit complet parcours utilisateurs v4.1 :** reprise post-authentification automatique (Checkout Ads / Studio / Admin via `postAuthIntent`), ouverture directe du lecteur après achat, persistance `?ch=` au rechargement lecteur + bouton `← Ch. précédent`, toasts accessibles `popover="manual"` + `aria-live`, slug canonique DB dans les URLs, reprise exacte par `chapterNumber` en Bibliothèque, barre 3 étapes pré-lancement Studio (`StudioReadinessBar`), garde `beforeunload` pendant import PDF/images, compteur badge Bibliothèque cohérent.
  - **Bureau de modération Web Label (`/admin`) refondu :** 4 KPI réels cliquables (`À valider`, `À corriger`, `Validées`, `Brouillons`), filtres + recherche sans accents + bascule `Catalogue démo`, vue maître-détail (file à gauche + dossier d’examen à droite), tableau chapitre par chapitre avec bouton `Inspecter` par chapitre, checklist qualité 3 points, motifs rapides de correction et note obligatoire en cas de refus.
- **Avant passage commercial N3 :**
  - [ ] Exécuter la purge complète [`docs/GAB_05_REGISTRE_FAKE_ET_PURGE.md`](GAB_05_REGISTRE_FAKE_ET_PURGE.md) (`is_demo = true`, `provider = 'sandbox'`).
  - [ ] Brancher Stripe / PayPal live (webhooks signés) et finaliser les mentions légales Web Label.
  - [ ] Sauvegarder jalon N2 validé sur Google Drive avant lancement N3.

---

## 3. Journal synthétique des versions
| Date | Version & Évolutions | Preuves / Commit |
|---|---|---|
| 2026-12-16 → 18 | **v2.2 → v2.9 (N1 validée)** : identité Afrocomics *(by Web Label)*, logo `AC` sans cadre, polices sobres, 100 % FR, zéro IA, PDF `pdfjs-dist`, mode clair défaut, tiroir droite→gauche, `1 page = 1 fonction`, retour contextuel (`navHistory.ts`). | `4ae9709` · Tag `v2.9-n1-final` · Drive `1SR2op2mYf-hq1sj3Io25k70Y13jTRusI` |
| 2026-12-18 → 22 | **v3.0 → v3.0.1 (Passage N2)** : Supabase `afrocomics-n2`, RLS strict, bucket privé `work-pages`, 3 Edge Functions, `/compte` & `/admin`, 14 bugs E2E & upload mobile corrigés. | `ef41ead` · Advisors `0/0` · E2E PDF/JPG PASS |
| 2026-12-26 | **v3.1 → v3.1.1 (Pivot Chariow + CSS mobile `360px`)** : vente chapitre par chapitre (`XOF`/`EUR`/`USD`), `ChapterSalesPage` Ads, aperçu 2 planches, 15 corrections CSS `360×800`. | `90d76fe` · `7e7efaa` · Tag `v3.1.1-pre-refonte` · Drive `1JTNcWLR9E7Dzhogb-z5Tt2gz6W5GGx9t` |
| 2026-12-29 | **v4.0 + v4.0.1 (Refonte HBI v2.4 + Correctifs UX)** : 8 garde-fous métier (chapitres vides, auto-achat, accès permanent acheteurs), DA 60/30/10 anti-AI-slop, fix largeur `Favoris`, pilule `✓ Tarif enregistré`, header 100 % opaque. | `889fbe3` · `40fc1e9` · `oxlint` 0/0 · `test` 8/8 |
| 2026-12-29 | **v4.1 (Audit UX complet 2027 + Bureau Admin Web Label)** : reprise post-auth Checkout/Studio/Admin, lecture immédiate post-achat, `?ch=` lecteur + `Ch. précédent`, `ToastBanner` (`popover="manual"`), `StudioReadinessBar` 3 étapes, `beforeunload` import, refonte complète `/admin` maître-détail + KPI + inspection par chapitre + checklist Web Label. | `oxlint` 0/0 · `build` 951 ms · `test` 8/8 · `scan_antifake` `P0=0` · Audit live `360/768/1440` Clair/Sombre **100 % PASS** |
