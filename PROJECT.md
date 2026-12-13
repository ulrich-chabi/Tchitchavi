# Contrat de session — Tchitchavi

Date de cadrage : 2026-12-13

## Objectif et résultat observable

Construire le site Tchitchavi conformément au brief utilisateur : permettre à des lecteurs de découvrir des mangas, BD, comics et webtoons africains, d’en lire un aperçu gratuit, puis d’acheter et retrouver les œuvres dans leur bibliothèque. Les créateurs doivent pouvoir publier et percevoir leurs revenus. Le résultat final doit être un front statique installable, un backend Supabase déployable et une documentation de reprise.

Proposition de valeur de départ : « Découvrez des mangas, BD et comics créés par des talents africains. Lisez un aperçu gratuit, achetez vos favoris et retrouvez-les dans votre bibliothèque. »

## Type et périmètre

- Périmètre choisi à la demande du propriétaire : **SITE**, règles générales et règles spécifiques du dossier 10_SITES_WEB.
- Le site public et ses espaces interactifs seront réalisés dans ce périmètre. Ne pas charger le dossier « Applications web ».
- La tranche en cours couvre Accueil → Découverte/recherche → Fiche d’œuvre → Aperçu gratuit.
- Le livrable complet demandé comprend aussi comptes, bibliothèque, achats, créateurs, administration, données fictives nettoyables, PWA, Supabase, Edge Functions, paiements de test, IA d’exemple, hébergement et documentation.
- L’existant initial était vide; le projet Vite est maintenant amorcé. Aucun dépôt Git n’existait dans le dossier.

## Personnes, tâches et contraintes

- **Lecteur** : découvrir une œuvre, filtrer le catalogue, lire un aperçu, puis acheter.
- **Créateur** : publier, gérer ses œuvres et consulter ses revenus.
- **Administration** : régler la plateforme, traiter les signalements et les retraits.
- Téléphones en priorité, ordinateur également; viser une expérience tolérante aux connexions lentes.
- Français par défaut et anglais; FCFA, NGN, KES, EUR et USD demandés.
- Zone prioritaire confirmée dans la conversation : **Afrique de l’Ouest, Nigeria inclus**. La liste précise des pays d’ouverture reste à confirmer.
- Direction visuelle issue du brief : chaleureuse, contemporaine, colorée sans clichés. Première proposition de travail : esprit éditorial, accent corail, neutres ivoire et vert forêt; typographie système lisible avec une serif de repli. Ces choix visuels sont une proposition de réalisation, pas une préférence propriétaire enregistrée.
- Stack imposée : React, TypeScript, Vite, Tailwind CSS, Supabase exclusivement pour le backend; hébergement statique sur Vercel, Netlify ou Cloudflare Pages.

## Données et risques à traiter

- Comptes, courriels, achats, lecture, commentaires et demandes de retrait sont des données potentiellement personnelles ou financières; finalités, durées, sous-traitants et transferts devront être documentés.
- Supabase et tout prestataire de paiement ou d’IA nécessiteront une vérification de leurs flux et de leur disponibilité dans les pays finalement retenus.
- La zone régionale est connue, mais les juridictions, les moyens de paiement commercialement retenus et les obligations applicables restent À VÉRIFIER avant lancement.
- Les pages payantes doivent rester dans un bucket privé et ne parvenir au lecteur qu’après contrôle d’accès côté serveur et émission d’un lien signé de courte durée.
- Les données fictives sont identifiées par is_demo; elles ne doivent pas devenir de fausses preuves sociales publiques. Les titres, créateurs et illustrations de démonstration sont inventés.
- Le brief interdit actuellement les œuvres générées par IA tout en demandant des fonctions d’assistance IA. Leur périmètre exact reste ouvert; les exemples doivent être signalés et ne pas être présentés comme traductions validées.
- Le brief propose 25 % de commission par défaut et la rend modifiable; le taux final reste une décision à confirmer.

## Première tranche et critères d’acceptation

1. **Accueil — acteur : lecteur anonyme.** Déclencheur : ouverture du site. État initial : catalogue en chargement. Résultat : proposition de valeur claire, accès à la découverte et œuvres fictives visibles lorsqu’elles existent. Cas vide/erreur : expliquer l’absence de contenu ou l’échec et offrir une reprise. Preuve : parcours observable sur téléphone et ordinateur, états chargement/vide/erreur consignés.
2. **Découverte — acteur : lecteur anonyme.** Déclencheur : recherche par titre, créateur ou filtre. État initial : catalogue chargé. Résultat : résultats cohérents avec recherche, genre et format. Cas vide : expliquer et permettre d’effacer les filtres. Preuve : parcours recherche → résultat et recherche sans résultat.
3. **Fiche — acteur : lecteur anonyme.** Déclencheur : sélection d’une œuvre. État initial : œuvre publiée et chargée. Résultat : titre, créateur, résumé, langue, format, prix et action d’aperçu affichés. Cas erreur : retour au catalogue possible. Preuve : fiche d’une œuvre de démonstration identifiable.
4. **Aperçu — acteur : lecteur anonyme.** Déclencheur : action « Lire l’aperçu gratuit ». Résultat : pages d’aperçu originales affichées. Refus : aucune page payante accessible par cette route. Preuve : contrôle d’accès côté serveur et stockage, à exécuter avec l’infrastructure Supabase configurée.
5. **Configuration sans backend — acteur : développeur.** Déclencheur : démarrage sans variables Supabase. Résultat : catalogue local de démo, clairement marqué et dépourvu de vraies données. Erreur : jamais de repli silencieux sur les données fictives si un backend configuré échoue. Preuve : build de production et état de la page observables.

## Définition de terminé

Le projet est terminé quand le périmètre complet du brief est implémenté, que les règles d’accès sont appliquées à toutes les tables et aux fichiers, que les commandes npm run build, npm run seed et npm run seed:clean sont documentées et utilisables, que les configurations SPA/PWA sont présentes pour les hébergeurs demandés, et que le README, les contrôles avant lancement et les tâches restantes sont remis. La mise en production réelle reste soumise à des choix de juridiction, de contrat et de prestataires qui ne sont pas encore confirmés.

## Vérification et limites de cette tranche

- Vérification exécutée à ce stade : npm run build a terminé avec succès.
- Les parcours dans un navigateur, l’accessibilité avec technologies d’assistance, les droits Supabase, les paiements, la PWA installée et les sauvegardes ne sont pas encore vérifiés.
- Aucune donnée personnelle réelle ni clé secrète n’est incluse dans les données de démonstration ou le front.

## Références Workflow Digital

- Cadrage et portes : 00_SOCLE/02_METHODE_ET_PORTES.md, 00_SOCLE/03_CADRAGE_ET_SPECIFICATIONS.md, 95_PROMPTS/00_DEMARRAGE_PROJET.md.
- Direction visuelle, proposition de valeur et preuves : 10_SITES_WEB/31_site_des_01.md, 31_site_met_01.md, 31_site_cmp_01.md, 31_site_prv_01.md.
- Tâches, états et actions : 31_site_uxp_01.md, 31_site_tpl_01.md, 31_site_eta_01.md, 31_site_btn_01.md.
- Honnêteté sur les preuves et le travail : HBI-SITE-PRV-002, HBI-SITE-PRV-003, HBI-U-SYS-001. Juridictions : HBI-U-SYS-011.
