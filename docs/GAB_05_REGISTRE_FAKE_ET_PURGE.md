# Registre de Purge Anti-Fake (`GAB_05`) — Afrocomics *(by Web Label)*

- **Projet Supabase N2 :** `afrocomics-n2` (`hghyxwtknvvmvlnittwk`, région `eu-west-3` Paris)
- **Niveau courant :** **`N2 — Produit Test (Temps réel + Données synthétiques)`**
- **Statut cible :** **`Commercialisable` (N3 = 0 % donnée factice)**

> **Règle Plancher P04 :** chaque donnée synthétique, paiement sandbox ou texte provisoire actif en N2 est listé ci-dessous et **doit être purgé à 100 %** avant l’ouverture commerciale (N3).

---

## Inventaire exact à purger avant N3

| Catégorie | Emplacement / Table | Marqueur d’isolation | Action de purge avant N3 | Statut |
|---|---|---|---|---|
| **Créateurs synthétiques (9)** | `public.creators` (seedés via `supabase/seed.sql`) | `is_demo = true` | `DELETE FROM public.creators WHERE is_demo = true;` | Actif N2 |
| **Œuvres synthétiques (11)** | `public.works` | `is_demo = true` | `DELETE FROM public.works WHERE is_demo = true;` | Actif N2 |
| **Chapitres synthétiques (29)** | `public.work_chapters` | `is_demo = true` | `DELETE FROM public.work_chapters WHERE is_demo = true;` | Actif N2 |
| **Planches synthétiques (87)** | `public.work_pages` | `is_demo = true` | `DELETE FROM public.work_pages WHERE is_demo = true;` | Actif N2 |
| **Achats & abonnements sandbox** | `public.purchases`, `public.subscriptions` | `is_demo = true`, `provider = 'sandbox'` | `DELETE FROM public.purchases WHERE is_demo = true;` + `DELETE FROM public.subscriptions WHERE is_demo = true;` | Actif N2 |
| **Edge Function paiement test** | `supabase/functions/checkout-sandbox/index.ts` | Mode sandbox N2 | Remplacer par Stripe Checkout / PayPal Live + webhooks HMAC signés | Actif N2 |
| **Repli catalogue local** | `src/data/demoWorks.ts` | `is_demo: true` | Retirer le fallback statique en N3 (catalogue 100 % BDD prod) | Actif N2 |
| **Bandeau haut test** | `src/components/SiteHeader.tsx` (`tc-demo-ribbon`) | `PRODUIT TEST N2` | Retirer le bandeau N2 en production | Actif N2 |
| **Textes légaux brouillon** | `src/components/TrustCenter.tsx` | `DOCUMENTS DE TRAVAIL` | Remplacer par CGU/CGV, mentions légales et politique de confidentialité validées juridiquement (P07) | Actif N2 |
| **Illustrations d’essai** | `public/artworks/` | Catalogue fictif N1/N2 | Purger si non utilisées par de vraies œuvres publiées | Actif N2 |
