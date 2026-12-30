# Registre de Purge Anti-Fake (`GAB_05`) — Afrocomics *(by Web Label)*

- **Projet Supabase :** `afrocomics-n2` (`hghyxwtknvvmvlnittwk`, région `eu-west-3` Paris)
- **Niveau atteint :** **`N3 — Produit Final Commercialisable (v5.0)`**
- **Statut du registre :** **`CLÔTURÉ — 100 % PURGÉ ET VÉRIFIÉ (2026-12-30)`**

---

## Inventaire de purge exécuté et vérifié (Plancher P04)

| Catégorie | Emplacement / Table | Action de purge exécutée | Vérification / Preuve | Statut |
|---|---|---|---|---|
| **Créateurs synthétiques (9)** | `public.creators` (`is_demo = true`) | `DELETE` transactionnel en BDD live | `total_creators = 1` (propriétaire uniquement) | **PURGÉ** |
| **Œuvres synthétiques (11)** | `public.works` (`is_demo = true`) | `DELETE` transactionnel en BDD live | `demo_works = 0` (`total_works = 1` brouillon privé propriétaire) | **PURGÉ** |
| **Chapitres & planches synthétiques (29 / 87)** | `public.work_chapters`, `public.work_pages` | `DELETE` transactionnel en BDD live | `0` ligne démo restante | **PURGÉ** |
| **Achats & abonnements sandbox** | `public.purchases`, `public.subscriptions` | `DELETE WHERE is_demo = true OR provider = 'sandbox'` | `total_purchases = 0` | **PURGÉ** |
| **Compte & œuvre de test synthétique** | `audit.v31@afrocomics.app` (`99999999-...-0098`) + `Chroniques Audit PDF` | `DELETE` sur `auth.users`, `creators`, `works` | `total_profiles = 1` (`hbi.sukuna@gmail.com` admin uniquement) | **PURGÉ** |
| **Script de seed démo** | `supabase/seed.sql` | Vidé (commentaire N3 zéro donnée factice) | Invariant `project-invariants.test.mjs` PASS | **PURGÉ** |
| **Edge Function paiement sandbox** | `supabase/functions/checkout-sandbox/` | Supprimée du dépôt + remplacée sur Supabase par tombe `HTTP 410 Gone` (`v4`) + déployées `create-chapter-checkout` (`v1`) et `payment-webhook` (`v1`) | `deploy_edge_function` vérifié | **PURGÉ** |
| **Catalogue fictif local & presets Studio** | `src/data/demoWorks.ts`, `DEFAULT_STUDIO_PROJECTS`, `COVER_PRESETS`, `+ Planches d’essai`, `src/lib/n2Api.ts` | Supprimés et remplacés par `src/data/catalogTypes.ts`, `src/lib/afrocomicsApi.ts`, `/default-cover.svg` | `scan_antifake.py src/ --strict` → `P0=0 · P1=0 · P2=0` | **PURGÉ** |
| **Bandeau haut & libellés N2 / Prototype / Démo** | `SiteHeader`, `CheckoutModal`, `AdminModerationPage`, `AccountPage`, `ReaderPage`, `SiteFooter`, `i18n.ts` | Supprimés intégralement (y compris auto-nettoyage des clés `localStorage` N1/N2 obsolètes) | Audit live 16 routes : `0` occurrence visible | **PURGÉ** |
| **Textes légaux brouillon & ancien modèle N1** | `TrustCenter.tsx`, `public/ressources/modele-contrat-createur.md` | Ancien fichier N1 supprimé ; 8 pages juridiques commerciales complètes + `src/config/legalConfig.ts` | Audit live 8 pages juridiques PASS | **PURGÉ** |
| **Illustrations d’essai inutilisées** | `public/artworks/` | 10 couvertures démo supprimées (2 fichiers conservés temporairement uniquement car encore liés à un brouillon privé du propriétaire, zéro référence dans le code) | Vérifié avant suppression en BDD | **PURGÉ** |

> **Note de transparence (`P01`) sur `scan_antifake.py --strict` :**
> - `src/` : **`P0=0 · P1=0 · P2=0`** (VERDICT PROPRE).
> - `supabase/functions/` : **`P0=0 · P1=0 · P2=0`** (VERDICT PROPRE).
> - Dépôt complet : les 46 correspondances `is_demo` résiduelles proviennent exclusivement des 2 migrations SQL historiques déjà appliquées (`20261218000100_afrocomics_n2_core.sql` et `20261226000100_chapter_sales_chariow_model.sql`) qui restent immuables par bonne pratique PostgreSQL, tandis qu’**aucune ligne démo ni aucun code applicatif démo n’existe en production**.
