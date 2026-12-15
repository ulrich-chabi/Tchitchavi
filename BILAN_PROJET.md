# Bilan de fin de projet — Tchitchavi

Date : 2026-12-15
Périmètre appliqué : **SITE** (`10_SITES_WEB` + `00_SOCLE`, sans chargement du dossier `20_APPLICATIONS_WEB`, conformément à la décision du propriétaire).
Statut : **Prototype technique finalisé localement et recetté côté front ; non autorisé pour la mise en production commerciale** tant que la recette Supabase, les validations juridiques/paiement et la configuration d’hébergement (`AVANT_LANCEMENT.md`, `LANCEMENT_REEL.md`) ne sont pas exécutées.

> Ce bilan appartient au dossier du projet `Tchitchavi`. Conformément à `HBI-U-SYS-002` et `HBI-U-SYS-006`, aucun fichier du `Workflow Digital` n’a été modifié ; les pistes ci-dessous distinguent **observations vérifiables** et **propositions candidates** soumises à validation du propriétaire.

---

## 1. Règles qui ont aidé, gêné, été floues ou ignorées

### Règles qui ont fortement aidé
- **`HBI-U-SYS-001` et `HBI-U-IAC-026` (honnêteté sur les preuves et statut de démonstration)** : ont évité de présenter le prototype comme prêt à publier alors qu’aucune instance Supabase ni aucun prestataire de paiement n’était branché. `RECETTE_SITE.md` sépare clairement les scénarios `PASS`, `PARTIEL` et `NON EXÉCUTÉ`.
- **`HBI-U-SEC-001`, `HBI-U-SEC-002`, `HBI-U-SEC-004`, `HBI-CTX-AUT-011` (sécurité serveur et secrets)** : ont guidé la séparation du bucket privé `work-pages`, les URL signées de courte durée (`get-preview-pages`), les 41 tables publiques + 2 privées toutes sous RLS, et l’opt-in explicite `TCHITCHAVI_DEMO_MUTATIONS=approved` sur `seed` / `seed:clean`.
- **`HBI-U-SYS-011` et `HBI-P-DEC-002` (juridictions non présumées)** : ont évité d’inventer des mentions légales, un taux de TVA ou des conditions contractuelles définitives pour l’Afrique de l’Ouest avant confirmation des pays d’ouverture.
- **`31_site_typ_01.md` / `32_site_col_02.md` / `31_site_nav_01.md` (lisibilité mobile, contrastes, liens natifs)** : ont directement conduit à l’invariant 16 px / interligne 1,5, aux liens adressables natifs et à la détection/correction des contrastes en mode sombre et des cibles tactiles mobiles de 44 px lors de la recette navigateur.

### Frictions ou zones floues observées
- **Observation — Périmètre SITE vs fonctionnalités applicatives riches (`HBI-P-DEC-001`, `HBI-U-SYS-004`)** : Tchitchavi a été cadré en périmètre **SITE** à la demande du propriétaire, mais comporte en pratique 25 migrations SQL, 8 Edge Functions, 3 rôles (lecteur, créateur, admin), un portefeuille créateur et du stockage hors ligne chiffré (IndexedDB + AES-GCM). Ne pas charger `20_APPLICATIONS_WEB` a respecté la contrainte, mais plusieurs contrôles typiques d’application (ex. effets React, idempotence de checkout, quotas hors ligne) ont dû être portés via le socle et des invariants sur mesure.
- **Observation — Audit statique vs recette navigateur réelle (`90_RECETTE_SITE.md`)** : la session précédente n’avait pas d’automatisation navigateur locale et s’était arrêtée sur une capture statique obsolète. Dès l’ouverture sur un vrai navigateur (`1440 × 900`, `720 × 900`, `390 × 844`), 10 défauts concrets invisibles au build ont été détectés et corrigés (contraste blanc-sur-citron en mode sombre, collisions d’étiquettes de couverture, double flèche sur `<select>`, bouton menu mobile flottant sur les titres au scroll, chaînes non traduites en anglais, titres `document.title` génériques, commandes lecteur absentes en démo).

---

## 2. Situations rencontrées sans règle dédiée dans le périmètre SITE

- **Observation** : Lecture hors ligne chiffrée dans le navigateur (Web Crypto AES-GCM + IndexedDB, éviction de stockage navigateur, limite déclarative à 3 navigateurs distincte d’une empreinte matérielle) et conversion PDF → WebP côté client (`pdfjs-dist`).
- **Observation** : Reprise inter-IA (transfert d’un projet entamé avec une première IA vers une seconde IA avec un arbre Git contenant de nombreux changements non commités et une session interrompue en milieu de tâche). Le prompt `95_PROMPTS/03_REPRISE_ET_CLOTURE.md` a bien cadré la reprise, mais ne précise pas de contrôle systématique d’un arbre Git sale ou de vérification des avertissements de lint hérités.

---

## 3. Décisions propriétaire confirmées et points restants avant lancement réel

### Décisions confirmées le 2026-12-15
- **Pays d’ancrage et zone de lancement** : **République du Bénin**, avec ouverture sur l’**Afrique de l’Ouest** et priorité aux pays de la **zone FCFA / UEMOA** (Bénin, Sénégal, Côte d’Ivoire, Togo, Burkina Faso, Mali, Niger, Guinée-Bissau + marchés voisins).
- **Moyens de paiement et passerelles** : moyens du **Bénin** (**MTN MoMo, Moov Money, Celtiis Cash, Visa/Mastercard**) + **Wave** et opérateurs populaires d’Afrique de l’Ouest (**Orange Money**), avec architecture technique prête pour **FedaPay**, **Wave Business**, **KKiaPay** et **CinetPay** (webhooks signés HMAC-SHA256 + idempotence).

### Points externes restants avant mise en production commerciale (`HBI-U-SYS-011`, `HBI-U-LEG-009`)
1. **Immatriculation et identité opérateur au Bénin** : raison sociale, RCCM, IFU, siège social, courriel d’assistance et revue juridique du contrat créateur et des pages du centre de confiance.
2. **Formalités APDP Bénin** (`apdp.bj`, Loi n° 2017-20, Livre V) : déclarations/autorisations de traitement et encadrement des transferts hors Bénin/CEDEAO.
3. **Comptes marchands & secrets production** : activation des clés FedaPay / Wave Business en sandbox puis live, tests de webhooks réels et politique de remboursement.
4. **Paramètres commerciaux définitifs** : taux de commission (25 % = démonstration), seuils de retrait, répartition de revenus du Pass lecture vers les créateurs, et montants de crédit parrainage (initialisés à `0`).
5. **Environnement Supabase de préproduction et domaine HTTPS final** (`VITE_PUBLIC_SITE_URL`, `CORS_ALLOWED_ORIGINS`, sauvegardes et exercice de restauration).

---

## 4. Défauts et reprises qui auraient pu être évités

- **Observation — Avertissements lint tolérés au fil des tranches** : 7 avertissements `react(set-state-in-effect)` s’étaient accumulés sur 7 composants admin/Pass. Les traiter dès le premier composant (en séparant le fetch pur du `setState` dans `useEffect`) évite la dette et les appels `setState` après démontage.
- **Observation — Chaînes en dur dans `App.tsx`** : lors de l’ajout rapide de sections d’accueil, plusieurs textes français sont restés codés en dur au lieu de passer par le dictionnaire `copy[language]`, créant des mélanges FR/EN visibles seulement en basculant la langue dans le navigateur.
- **Observation — Mode sombre testé uniquement par variables sans contrôle visuel** : réutiliser `var(--ink)` (qui devient clair en mode sombre) sur un fond clair constant (`var(--lime)`) a cassé le contraste sur les badges et le bouton principal de la section manifeste. Un jeton dédié `--ink-on-lime` règle définitivement la classe d’erreur.
- **Observation — `App.tsx` monolithique (1 500+ lignes)** : la croissance rapide en tranches a concentré routage, dictionnaire i18n, vues publiques, lecteur et espaces compte/créateur dans un seul fichier. Ce n’est pas bloquant pour le prototype, mais un découpage par page/route facilitera la maintenance avant le passage en production.

---

## 5. Propositions candidates pour le Workflow Digital (soumises à votre validation)

> Conformément à `95_PROMPTS/06_BILAN_FIN_DE_PROJET.md` et `HBI-U-SYS-006`, aucune de ces propositions n’a été ajoutée au Workflow Digital. Si vous souhaitez en retenir certaines, elles suivront `95_PROMPTS/05_ENREGISTRER_UNE_EVOLUTION.md`.

1. **Proposition — Checklist de recette visuelle automatique multi-états (mode clair + mode sombre + bilingue + 390 px / 720 px / 1440 px)** : ajouter un modèle dans `10_SITES_WEB/` imposant de vérifier chaque thème et chaque langue sur navigateur avant de marquer l’accueil `PASS`, afin de détecter immédiatement les contrastes inversés et les chaînes non traduites.
2. **Proposition — Critère « zéro avertissement lint » à chaque clôture de tranche** : recommander `0 error, 0 warning` comme garde-fou de fin de tranche plutôt que de laisser s’accumuler des avertissements préexistants.
3. **Proposition — Règle d’hygiène de reprise Git (`03_REPRISE_ET_CLOTURE.md`)** : ajouter une étape vérifiant l’état de l’arbre Git (`git status`, `git diff --check`) et l’exécution des commandes de contrôle avant toute modification lors d’une reprise de projet.
