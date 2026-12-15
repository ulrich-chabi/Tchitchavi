# Travaux à confirmer avant lancement réel

Ce document sépare les décisions commerciales, juridiques et opérationnelles du prototype technique. Le pays d’ancrage confirmé est la **République du Bénin**, avec ouverture sur l’**Afrique de l’Ouest** (priorité aux pays de la **zone FCFA / UEMOA** : Bénin, Sénégal, Côte d’Ivoire, Togo, Burkina Faso, Mali, Niger, Guinée-Bissau, plus marchés voisins dont Nigeria et Ghana). Les moyens de paiement retenus sont ceux du **Bénin** (**MTN MoMo, Moov Money, Celtiis Cash, cartes Visa/Mastercard**) complétés par **Wave**, **Orange Money** et les passerelles ouest-africaines (**FedaPay**, **Wave Business**, **KKiaPay**, **CinetPay**).

## Décisions et validations externes

- Immatriculation de la structure au **Bénin** (raison sociale, forme juridique, RCCM, IFU, siège social) et liste définitive des pays d’ouverture et restrictions d’âge.
- Ouverture des comptes marchands **FedaPay** (Bénin + UEMOA : MTN MoMo, Moov Money, Celtiis Cash, cartes) et **Wave Business** (et/ou **KKiaPay** / **CinetPay**), configuration des clés API et secrets webhook dans Supabase Secrets, vérification des frais, délais et procédure de remboursement.
- Formalités auprès de l’**APDP Bénin (`apdp.bj`)** au titre de la **Loi n° 2017-20 portant Code du numérique en République du Bénin (Livre V)** (source consultée le 15 décembre 2026) : déclarations/autorisations, durées de conservation, sous-traitants (Supabase, hébergeur, passerelles de paiement) et encadrement des transferts internationaux.
- Contrat créateur, propriété intellectuelle, licence d’exploitation, partage des revenus, exclusivité, précommandes et résiliation.
- Commission finale (25 % est uniquement la valeur initiale de démonstration), seuils et calendrier de retraits, traitement des litiges.
- Fiscalité, TVA/taxes numériques, obligations de facturation et comptabilité dans les pays retenus.
- Conditions générales, politique de remboursement, politique de confidentialité, cookies, règles de contenu, âge minimum et procédure de réclamation.
- Base légale, durées de conservation, droits d’accès/suppression/export, sous-traitants et transferts internationaux des données.
- Modération, contenus adultes/violents, droit d’auteur, contre-notification, escalade et délais de traitement des signalements.
- Position finale sur l’assistance IA : données envoyées au prestataire, consentement, validation humaine, conservation et transparence.

## Travaux techniques restants

- Compléter les comptes et vérifier bibliothèque, achats, suivi de lecture, commentaires, favoris, abonnements et appareils; récupération par courriel intégrée, Google OAuth non configuré.
- Choisir un fournisseur dans le cadrage, réaliser l’intégration test côté Edge Function, webhook signé et traitement idempotent avant toute activation réelle.
- Recetter les packs simulés : règles de propriété et prix réduit, lecteurs possédant déjà un titre, achats concurrents, bibliothèque et crédit unique du créateur.
- Recetter la sélection éditoriale : soumission par le propriétaire seulement, décision admin, rendu public après approbation, retrait sur archivage et refus d’accès aux demandes privées par les autres comptes.
- Compléter les interfaces lecteur/créateur (performances de lecture et conversion) et l’administration; le retrait manuel est maintenant prototypé mais ses procédures et seuils doivent être validés. Protéger chaque action côté serveur avec vérification du rôle et RLS.
- Étendre la modération (suspensions, procédures et journal d’audit); compléter la traduction IA d’exemple et les recommandations. Les versements manuels restent à recetter dans Supabase.
- Produire des jeux de données de démonstration complets, comptes temporaires sécurisés et nettoyage sans supprimer de données réelles.
- Recetter les téléchargements hors ligne chiffrés : achat confirmé, reprise après interruption, progression, suppression, révocation d’appareil, stockage saturé/évincé et fonctionnement après fermeture du navigateur. Le service worker ne met en cache que l’application statique.
- Finaliser traductions anglaises, contenus légaux validés, performance, accessibilité, observabilité et procédures de support.
- Tester les migrations et toutes les politiques avec un projet Supabase jetable, puis réaliser une revue de sécurité et un exercice de restauration.
- Définir `CORS_ALLOWED_ORIGINS` pour tous les domaines HTTPS servis, puis vérifier les réponses `OPTIONS` et le refus des origines non autorisées; sans ce secret, seules les origines locales de développement fonctionnent.
