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

## Tranche suivante — compte lecteur

- **Acteur : lecteur.** Déclencheur : bouton « Se connecter ». Résultat : inscription ou connexion par courriel avec Supabase Auth; le déclencheur SQL crée un profil lecteur. En mode sans backend, un message explique pourquoi le compte n’est pas disponible.
- **Erreur :** les erreurs d’identifiants restent génériques dans l’interface; l’état de chargement empêche l’envoi répété pendant une demande.
- **Preuve :** `npm run build` réussi après l’ajout. La création réelle de compte, la confirmation par courriel et le comportement des courriels nécessitent un projet Supabase configuré et n’ont pas été exécutés.

## Découverte élargie

- **Acteur : lecteur anonyme.** Les résultats peuvent être filtrés par recherche, genre, format, langue, pays et tranche de prix, puis triés par nouveautés ou prix. La commande « Effacer les filtres » remet l’ensemble à zéro.
- **Limite :** la fiche peut afficher le prix Supabase correspondant à la devise choisie; sans backend, seuls les prix XOF de démonstration sont tarifés. Les prix des autres devises sont des valeurs fictives indépendantes, pas des conversions.
- **Preuve :** build et lint réussis; rendu du parcours public vérifié dans un navigateur local. Les tests de filtres avec catalogue Supabase réel restent à faire.
- Depuis la fiche, le profil créateur affiche les œuvres et la biographie disponibles; le bouton de suivi envoie vers la connexion ou écrit son abonnement avec RLS après session. Parcours vu dans le navigateur avec les données de démo; l’écriture Supabase n’a pas encore été exécutée.
- Favoris et commentaires sont reliés aux tables Supabase avec contrôles RLS et texte de commentaire limité à 4000 caractères. Une œuvre archivée est retirée du catalogue public mais reste consultable par ses acheteurs payés via la fonction d’aperçu. Ces droits restent à vérifier sur un projet Supabase jetable.
- Espace créateur initial : création du profil, envoi de 1 à 12 pages image dans son espace privé, création de brouillon puis publication. Migration 004 ajoute les politiques propriétaires nécessaires pour chapitres, métadonnées et fichiers. Aucun essai de transfert ou de lecture de fichiers avec Supabase n’a encore été exécuté.
- `seed` couvre désormais les 25 œuvres/12 créateurs, genres, cinq devises indicatives fictives, deux achats et entrées de bibliothèque, favoris, avis, commentaires, revenus d’exemple et trois comptes temporaires au mot de passe aléatoire. Le seed et le nettoyage exigent l’opt-in `TCHITCHAVI_DEMO_MUTATIONS=approved`, vérifient les IDs, et ne doivent être lancés que sur le projet de démonstration choisi.
- Le paiement reste en mode simulé à la demande de l’utilisateur. L’Edge Function create-checkout vérifie le JWT et appelle une fonction SQL transactionnelle réservée à service_role; un achat simulé crée l’achat, l’entrée de bibliothèque et le montant créateur en attente sans débiter. Il faut explicitement activer `ALLOW_SIMULATED_PAYMENTS=true`; aucun paiement réel ni webhook fournisseur n’est branché.
- Le lecteur Supabase propose maintenant un mode vertical et un mode page par page. La progression d’une œuvre achetée est sauvegardée dans `reading_progress`, présentée dans la bibliothèque et persistée au retour à la fiche.
- La bibliothèque permet de consulter et reprendre les œuvres achetées, de gérer ses favoris et de créer des étagères privées. Le tableau créateur agrège ses œuvres, ventes et soldes sans exposer les achats individuels des lecteurs. Les retraits réservent le solde disponible; l’administration valide les revenus en attente, approuve ou refuse avec restitution automatique, puis consigne le versement manuel. Minimums prototype: 1 000 XOF/NGN/KES, 10 EUR/USD. La migration 010 met ces opérations sous RPC admin/auteur et journalise les changements. Le graphe de conversion reste à faire.
- Les fiches d’œuvres du catalogue connecté affichent les notes et avis visibles et proposent une note/modification. RLS exige un achat confirmé pour publier un premier avis; le site ne présente pas de note ou témoignage fictif comme preuve sociale.
- L’espace créateur peut ajouter et publier plusieurs chapitres avec pages privées; les lecteurs peuvent sélectionner un chapitre publié, les chapitres gratuits sont explicitement marqués, et l’achat simulé de l’œuvre débloque ses chapitres payants. La reprise enregistre le chapitre et la page.
- La création d’œuvre permet de saisir explicitement des prix en XOF, NGN, KES, EUR et USD; les devises régionales sont facultatives et indépendantes, sans taux de change inventé. Une politique RLS dédiée protège ces tarifs.
- Les lecteurs connectés peuvent signaler une œuvre ou un commentaire depuis les contenus. La file d’administration liste uniquement les dossiers ouverts/en cours; un admin peut masquer un commentaire, archiver/réactiver une œuvre, ou clore/classer un signalement. RLS réserve les changements de statut de rapport au rôle admin; la migration et l’interface demandent encore une recette sur Supabase avant d’affirmer leur fonctionnement réel.
- Le parcours de récupération Supabase Auth est raccordé: envoi d’un lien, réception de l’événement PASSWORD_RECOVERY, choix d’un mot de passe de remplacement. Il dépend des URL de redirection et courriels Auth correctement configurés; OAuth Google reste à configurer.
- Migration 009 durcit les politiques RLS et Storage autour des chapitres et pages: les auteurs ne modifient que leurs brouillons, les téléchargements restent dans leur dossier et une œuvre/son chapitre ne peuvent pas être publiés sans pages. Un chapitre brouillon peut être préparé pour une œuvre déjà publiée. Les triggers et politiques nécessitent encore une application et recette sur un projet Supabase de test; aucune CLI Supabase/Postgres n’est installée dans cet environnement.
- Migration 010 ajoute le parcours de retraits manuels et un journal des changements de solde. Les demandes ne se règlent pas par un fournisseur; les informations de versement sont conservées en base et visibles au créateur concerné et à l’admin. Appliquer/recetter sur Supabase de test avant toute utilisation réelle.
- Migration 011 rend la commission et les seuils de retrait ajustables par RPC admin, avec journal des anciennes/nouvelles valeurs; le taux initial de 25 % et minimums restent des valeurs de prototype.
- Migration 012 ajoute le Pass de 30 jours simulé, des prix distincts par devise, une sélection d’œuvres tenue par l’admin et un garde-fou SQL contre l’auto-ajout par un créateur. La fonction de lecture vérifie l’abonnement et le statut de l’œuvre avant de signer les pages; l’achat individuel demeure séparé.
- Limite du Pass actuel : l’abonnement simulé n’encaisse rien et aucune part de ses revenus n’est calculée ou créditée aux créateurs. Un modèle de partage et sa gestion comptable sont nécessaires avant une vente réelle.
- Le centre de confiance présente des versions de travail en français et en anglais pour conditions, remboursement, contenu, droits d’auteur, données et créateurs. Les textes signalent leurs limites et ne doivent pas être utilisés comme documents contractuels sans validation dans les territoires d’exploitation.
- L’Edge Function `ai-assistant` propose des recommandations basées sur le catalogue (avec classement facultatif via fournisseur configuré), aide à la rédaction et traduction FR/EN de bulles. Elle limite les tailles et débits; les actions créateur vérifient l’identité et la propriété de l’œuvre, exigent le consentement avant envoi externe et conservent les traductions en statut automatique jusqu’à validation humaine. Sans clés IA, elle rend des exemples explicitement marqués et n’enregistre pas de fausses traductions. Elle doit encore être déployée et recettée.

## Définition de terminé

Le projet est terminé quand le périmètre complet du brief est implémenté, que les règles d’accès sont appliquées à toutes les tables et aux fichiers, que les commandes npm run build, npm run seed et npm run seed:clean sont documentées et utilisables, que les configurations SPA/PWA sont présentes pour les hébergeurs demandés, et que le README, les contrôles avant lancement et les tâches restantes sont remis. La mise en production réelle reste soumise à des choix de juridiction, de contrat et de prestataires qui ne sont pas encore confirmés.

## Vérification et limites de cette tranche

- Vérification exécutée à ce stade : `npm run build`, `npm run lint`, `node --check scripts/seed.mjs`, `node --check scripts/seed-clean.mjs` et `git diff --check` réussis.
- Le parcours accueil, fiche, créateur, connexion et sélection NGN a été vérifié dans un navigateur local; les filtres détaillés et l’affichage mobile restent à recetter.
- Les parcours dans un navigateur, l’accessibilité avec technologies d’assistance, les droits Supabase, les paiements, la PWA installée et les sauvegardes ne sont pas encore vérifiés.
- La limite d’aperçu est provisoirement fixée à 60 demandes par minute et identité, corps de 2 Ko, 12 pages et URL signées de 90 secondes; ajuster après observation d’usage et recette avec Supabase.
- Le sélecteur anglais ne traduit pas encore toutes les chaînes statiques.
- Aucune donnée personnelle réelle ni clé secrète n’est incluse dans les données de démonstration ou le front.

## Références Workflow Digital

- Cadrage et portes : 00_SOCLE/02_METHODE_ET_PORTES.md, 00_SOCLE/03_CADRAGE_ET_SPECIFICATIONS.md, 95_PROMPTS/00_DEMARRAGE_PROJET.md.
- Direction visuelle, proposition de valeur et preuves : 10_SITES_WEB/31_site_des_01.md, 31_site_met_01.md, 31_site_cmp_01.md, 31_site_prv_01.md.
- Tâches, états et actions : 31_site_uxp_01.md, 31_site_tpl_01.md, 31_site_eta_01.md, 31_site_btn_01.md.
- Honnêteté sur les preuves et le travail : HBI-SITE-PRV-002, HBI-SITE-PRV-003, HBI-U-SYS-001. Juridictions : HBI-U-SYS-011.
