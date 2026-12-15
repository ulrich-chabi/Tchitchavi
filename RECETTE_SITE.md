# Recette du site Tchitchavi

## Environnement de recette

- Date : 15 décembre 2026 (passe finale Bénin & Afrique de l’Ouest / zone FCFA).
- Révision de base : `09a9d23` sur `main` (+ correctifs de finalisation et de reprise sur l’arbre local).
- Domaine de préproduction : non configuré. Build de production servi localement sur `http://127.0.0.1:4173/` (`vite preview`).
- Navigateurs/appareils de cette passe : Chromium automatisé en vues ordinateur (`1440 × 900`), intermédiaire/zoom 200 % simulé (`720 × 900`) et mobile (`390 × 844`), parcours interactifs réels exécutés (clic, recherche, filtres, tri, navigation clavier, bascule thème/langue, rechargement direct de routes profondes). Aucun test sur appareil physique ni lecteur d’écran natif (NVDA/VoiceOver) n’a été exécuté.
- Backend : aucune URL ou clé Supabase configurée; aucun compte de test ni donnée distante utilisés.
- Langues/devises examinées : français par défaut, anglais (`FR`/`EN` vérifiés visuellement et fonctionnellement); XOF, NGN, KES, EUR et USD.
- Données : 25 œuvres et 12 créateurs fictifs dans le catalogue local; pages et comptes distants non chargés. Les scripts de seed et nettoyage ont passé `node --check`, sans être exécutés contre une base.
- Responsable : à désigner par le propriétaire pour la recette sur préproduction Supabase.

## Résultats

| Scénario | Statut | Preuve et limites | Responsable |
|---|---|---|---|
| Build statique et intégration Tailwind/PWA | PASS | `npm run build` réussit (`tsc -b && vite build && node scripts/generate-sitemap.mjs`, 1,08 s). Manifeste, icônes PNG/SVG, service worker et réécritures SPA présents. Cela ne prouve pas l’installation PWA réelle sur téléphone. | Automatisé localement |
| Typage des Edge Functions | PASS | `npm run edge:check` (`deno check` sur les **9 points d’entrée**, incluant `payment-webhook/index.ts` et `_shared/payments.ts`) réussit sans erreur. Cela vérifie TypeScript et imports, pas le déploiement, les secrets ni l’exécution contre Supabase. | Automatisé localement |
| Qualité statique, lint et invariants | PASS | `npm run lint` (`oxlint`, 53 fichiers, 116 règles) : **0 erreur, 0 avertissement**. `npm test` : **11/11 invariants passent** (RLS sur les 26 migrations incluant `private.payment_webhook_events`, bucket privé, opt-in seed/clean, 25 œuvres/12 créateurs démo incluant le Bénin, réécritures SPA, liens adressables, parrainage à 0, typographie mobile 16 px / interligne 1,5, tri populaire non divulguant, contraste mode sombre sur accent citron, menu mobile non flottant, couvertures sans collision, et vérification HMAC-SHA256 / idempotence des webhooks FedaPay et Wave). | Automatisé localement |
| Vulnérabilités des dépendances de production | PASS | `npm audit --omit=dev` retourne 0 vulnérabilité sur l’arbre de production. Les dépendances de développement ne sont pas couvertes par cette commande. | Automatisé localement |
| Accueil public sur ordinateur (`1440 × 900`), intermédiaire (`720 × 900`) et mobile (`390 × 844`) | PASS | Recette navigateur réelle sur `http://127.0.0.1:4173/` : 0 erreur console, 0 requête réseau en échec, 0 débordement horizontal aux trois largeurs. Mode clair et mode sombre vérifiés (contraste corrigé sur badges/boutons citron et avatars). Bascule `FR`/`EN` vérifiée (`html[lang]` mis à jour, accueil, cartes, créateurs et sélections traduits, accords singulier/pluriel corrigés). Couvertures sans collision de badges. Menu mobile reste ancré dans l’en-tête au défilement (`aria-expanded` bascule correctement) et toutes les cibles tactiles mesurées atteignent 44 px. Limite : non vérifié sur terminal mobile physique ni Safari iOS. | Automatisé sur navigateur local |
| Découverte, recherche, filtres, tri, états vide et routes profondes | PASS (local démo) | Parcours réel sur `/decouvrir` (navigation, lien pied de page « Par genre » vers `#genre-filter` avec focus, rechargement direct HTTP 200) : recherche correspondante (`Niani` → 1 œuvre), recherche vide (`zzzzzz` → état vide explicatif + « Effacer les filtres » rétablit 25 œuvres), filtres combinés (Format + Genre), tri croissant/décroissant, listes déroulantes à flèche unique (desktop et mobile). Limite : catalogue Supabase connecté et erreur réseau serveur restent à recetter sur préproduction. | Automatisé sur navigateur local |
| Fiche d’œuvre, profil créateur, centre de confiance et page 404 | PASS (local démo) | Parcours réel sur `/oeuvre/sable-et-lumiere/demo-work-03`, `/oeuvre/les-jardins-de-niani/demo-work-01`, `/?createur=Nafi%20Sarr`, les 7 routes du centre de confiance (dont `/confidentialite` citant la Loi n° 2017-20 et l’APDP Bénin, et `/remboursements` détaillant MTN MoMo, Moov Money, Celtiis Cash, Wave, FedaPay) et `/page-inconnue-recette` : HTTP 200, titres de document spécifiques, ligne moyens de paiement Bénin/FCFA vérifiée, 0 erreur console/réseau. | Automatisé sur navigateur local |
| Aperçu gratuit et commandes du lecteur | PARTIEL | En mode démo local : aperçu 3 planches vérifié, titre sans doublon de chapitre, bascule mode vertical / économie de données (page par page `Page 1 / 3` avec boutons et flèches clavier `ArrowLeft`/`ArrowRight`), réglage de taille de texte (`--reader-text-scale` 1 / 1,15 / 1,3) et case d’effets créateur vérifiés. **Non exécuté** : refus d’une page payante via bucket privé `work-pages` et URL signées `get-preview-pages` sur une instance Supabase réelle. | Automatisé localement / à désigner (Supabase) |
| Clavier, focus visible, zoom 200 % et réduction des animations | PARTIEL | Vérifié sur navigateur : lien d’évitement `#main-content` visible au focus clavier, anneaux de focus visibles sur la navigation et contrôles, navigation clavier du lecteur, mise en page sans débordement à `720 × 900` (équivalent zoom 200 % sur 1440 px) avec espacements vérifiés (47 px dans l’en-tête, 18 px dans l’illustration d’accueil), respect CSS de `prefers-reduced-motion`. **Non exécuté** : test complet avec lecteur d’écran réel (NVDA/VoiceOver) et audit de contraste automatisé sur les vues authentifiées/admin. | Automatisé localement / à désigner |
| Formulaires d’authentification, validation, double envoi et espaces lecteur/créateur/admin | PARTIEL | En mode local sans backend : l’écran « Se connecter » affiche clairement l’indisponibilité des comptes sans erreur ni impasse. **Non exécuté** : inscription, connexion, récupération mot de passe, soumission des formulaires lecteur/créateur/admin et gestion d’erreurs réseau réelles contre Supabase. | À désigner |
| Vie privée, RLS et Storage | PARTIEL | Inspection statique (`npm test`) : 41 tables `public` et 2 `private`, toutes avec RLS activée; chaque table publique a au moins une politique déclarée, les deux privées n’en exposent aucune au client, `work-pages` privé sans lecture client directe. **Non exécuté** : exécution réelle des migrations et tests de droits `anon`/`authenticated`/`service_role` sur un projet Supabase. | À désigner |
| Seed/clean des données fictives | PARTIEL | `node --check scripts/seed.mjs` et `node --check scripts/seed-clean.mjs` réussissent; garde d’opt-in `TCHITCHAVI_DEMO_MUTATIONS=approved` et vérifications de clés étrangères testés statiquement. **Non exécuté** : exécution réelle sur une base Supabase jetable. | À désigner |
| Achats simulés, crédits, bibliothèque, retraits, précommandes, Pass, packs et pourboires | NON EXÉCUTÉ | Le mode simulé n’effectue aucun débit réel et dépend des migrations, secrets Edge (`ALLOW_SIMULATED_PAYMENTS=true`) et comptes Supabase de recette. | À désigner |
| Hors ligne chiffré, reprise, quotas et révocation d’appareil | NON EXÉCUTÉ | Les parcours nécessitent IndexedDB, un navigateur réel et Supabase connecté; ils ne sont pas prouvés par le build ni par le mode démo local. | À désigner |
| Domaine HTTPS, redirections hébergeur, sitemap, sauvegarde/restauration, surveillance et retour arrière | NON EXÉCUTÉ | Les configurations Vercel, Netlify et Cloudflare Pages sont présentes et testées statiquement; aucun domaine, projet hébergé, sauvegarde ou alerte n’est configuré. Le sitemap reste volontairement non généré tant que `VITE_PUBLIC_SITE_URL` n’est pas renseigné. | À désigner |

## Décision de publication

La recette locale valide la qualité du prototype statique (build, lint à 0 avertissement, 10 invariants, typage Deno des 8 Edge Functions et parcours publics desktop/mobile sur navigateur). **Elle n’autorise pas encore une mise en production commerciale** (`HBI-U-IAC-026`, `HBI-U-SYS-011`) : l’exécution des migrations et politiques RLS sur un projet Supabase de préproduction, la recette authentifiée (lecteur, créateur, admin, paiements simulés, hors ligne chiffré), les choix juridiques/pays d’ouverture, l’intégration d’un prestataire de paiement réel et la configuration d’hébergement/sauvegardes restent à réaliser selon `AVANT_LANCEMENT.md` et `LANCEMENT_REEL.md`.

## Commandes de reproduction

```powershell
npm run build
npm run lint
npm test
npm run edge:check
npm audit --omit=dev
```
