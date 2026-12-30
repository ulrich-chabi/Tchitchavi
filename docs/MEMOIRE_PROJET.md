# Mémoire Vivante — Afrocomics *(by Web Label)*

- **Dernière mise à jour :** 2026-12-30
- **Architecture de marque (définitive) :**
  - **Entreprise mère :** **`WEB LABEL`** (logo ruban cyan → violet finalisé)
  - **Plateforme commerciale :** **`Afrocomics`** (*by Web Label*) — dossier/dépôt : `Tchitchavi`
- **Type & Capacités (HBI v2.4) :** `SITE` (`10_SITES_WEB/Tchitchavi/`) · `CAP-AUTH`, `CAP-DATA`, `CAP-STORAGE`, `CAP-PAYMENTS-LIVE-READY`, `CAP-MODERATION`, `CAP-SEO`
- **Niveau actuel :** **`N3 — Produit Final Commercialisable (v5.0)`** · **Statut :** **`Commercialisable`** (`P01`–`P10` vérifiés)
- **Backend Production :** Supabase `afrocomics-n2` (`hghyxwtknvvmvlnittwk`, Paris `eu-west-3`) · Déploiement auto **Vercel** sur `github.com/ulrich-chabi/Tchitchavi.git` (`main`)
- **Sauvegardes jalons Google Drive (`07_ARCHIVES_ET_BACKUPS_PROJETS / Afrocomics`, `1Zaq5SiBdMBAlyk1BDFmDWPY-OBNSdD9D`) :**
  - N1 validée : tag **`v2.9-n1-final`** (`4ae9709`) · `Afrocomics_N1_v2.9_4ae9709.zip` (`1SR2op2mYf-hq1sj3Io25k70Y13jTRusI`)
  - N2 pré-refonte v4.0 : tag **`v3.1.1-pre-refonte`** (`7e7efaa`) · `Afrocomics_N2_v3.1.1_7e7efaa.zip` (`1JTNcWLR9E7Dzhogb-z5Tt2gz6W5GGx9t`)
  - N2 finale validée : tag **`v4.1-n2-final`** (`5474385`) · `Afrocomics_N2_v4.1_final_5474385.zip` (`1DGtJEq92PLaESbWvo8ujnSR0zPXzmkQ9`)

---

## 1. Direction Artistique & Décisions Verrouillées
- **DA éditoriale ([`GAB_02_DIRECTION_ARTISTIQUE.md`](GAB_02_DIRECTION_ARTISTIQUE.md)) :** 60/30/10 **Mode Clair papier ivoire `#F7F4EC` par défaut** + bascule **Ardoise sombre `#0E1015`** (source unique `:root` / `:root[data-theme="dark"]`) ; 1 seul accent Vermillon (`#CC361B` / `#E85D43`) isolé des tokens `--status-*` ; zéro AI slop ; `tabular-nums` ; polices natives sobres (`Georgia` + `system-ui` + `ui-monospace`).
- **Logo `AC` sans cadre extérieur :** cadre Or Solaire à 4 coins rentrants + monogramme `AC`. En-tête `Afrocomics.` seul ; pied de page `Afrocomics. · BY WEB LABEL`.
- **Règles produit verrouillées :**
  - **100 % français** (zéro sélecteur de langue), **Genre uniquement** (zéro formats), **zéro IA**, **sobriété géographique**, **aucun badge redondant « Vérifié par Web Label » sur les œuvres** (toute série publiée est contrôlée par défaut).
  - **1 page = 1 fonction** : `/`, `/decouvrir` (`Rechercher`), `/createurs`, `/bibliotheque`, `/compte`, `/admin`, `/devenir-createur` (pages dédiées Fiche / Chapitres / Éditeur / Guide) et 8 pages juridiques. Tiroir mobile droite → gauche (`Escape`). Retour contextuel dynamique (`navHistory.ts`).
  - **Modèle Chariow Chapitre par Chapitre :** chaque chapitre fixe librement son tarif (`Gratuit` ou prix libre `XOF` / `EUR` / `USD`, révisable après lancement), option aperçu 2 planches, page de vente directe `/oeuvre/:slug/:id/chapitre/:n`, lien verrouillé tant que série + chapitre non publiés avec `>= 1` planche.
  - **Lecteur pur-images :** `Défilement` / `Page par page`, URL persistante `?ch=<n>`, planches privées (`work-pages`) servies par URL signées 90 s (`get-chapter-pages`).
  - **Modération Web Label (`/admin`) :** bureau maître-détail avec 4 KPI réels, inspection par chapitre, checklist 3 points, motifs rapides et note obligatoire avant refus.

---

## 2. État Production N3 (v5.0) & Actions Opérateur restantes
- **Purge & durcissement N3 clôturés ([`GAB_05`](GAB_05_REGISTRE_FAKE_ET_PURGE.md) & [`GAB_07`](GAB_07_RAPPORT_LIVRAISON.md)) :**
  - `0 %` donnée démo en BDD live (`demo_works = 0`, `total_purchases = 0`, compte test supprimé, compte admin propriétaire et brouillon privé préservés).
  - `checkout-sandbox` désactivé en `HTTP 410 Gone` ; Edge Functions Live `create-chapter-checkout` (`v1`, rate-limit + accord rétractation numérique + blocage anti-simulation `503`) et `payment-webhook` (`v1`, HMAC-SHA256) déployées.
  - **Suite juridique Web Label complète (8 pages)** dans `TrustCenter.tsx` + configuration centrale `src/config/legalConfig.ts` (Bénin Loi n° 2017-20 / APDP, OHADA, OAPI Accord de Bangui, RGPD, Directive UE 2011/83/UE).
  - En-têtes sécurité HTTP (`HSTS`, `CSP`, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`), `robots.txt` prod, JSON-LD.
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
| 2026-12-30 | **v5.0 (Passage N3)** | Purge totale BDD/code (`src/` & `functions/` anti-fake `0/0/0`), `checkout-sandbox` → `410 Gone`, `create-chapter-checkout` + `payment-webhook`, suite juridique Web Label 8 pages (`legalConfig.ts`), CSP/HSTS/SEO, `npm audit` `0` vuln, `oxlint` `0/0`, `test` `8/8`, recette live 66 passages `360/768/1440` **100 % PASS**. |
