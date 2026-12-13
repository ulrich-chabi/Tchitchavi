# Travaux à confirmer avant lancement réel

Ce document sépare les décisions commerciales, juridiques et opérationnelles du prototype technique. La zone de priorité produit est l’Afrique de l’Ouest, Nigeria inclus; la liste des pays d’ouverture n’est pas encore arrêtée.

## Décisions et validations externes

- Pays d’immatriculation, structure juridique, pays servis et éventuelles restrictions d’âge.
- Fournisseur de paiement, pays d’éligibilité du marchand, devises acceptées, moyens par pays, frais, délais et procédure de remboursement.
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
- Compléter les interfaces lecteur/créateur (performances de lecture et conversion) et l’administration; le retrait manuel est maintenant prototypé mais ses procédures et seuils doivent être validés. Protéger chaque action côté serveur avec vérification du rôle et RLS.
- Étendre la modération (suspensions, procédures et journal d’audit); compléter la traduction IA d’exemple et les recommandations. Les versements manuels restent à recetter dans Supabase.
- Produire des jeux de données de démonstration complets, comptes temporaires sécurisés et nettoyage sans supprimer de données réelles.
- Concevoir le téléchargement hors ligne chiffré avec gestion de clé, révocation, quotas et suppression; le service worker actuel ne met en cache que l’application statique.
- Finaliser traductions anglaises, contenus légaux validés, performance, accessibilité, observabilité et procédures de support.
- Tester les migrations et toutes les politiques avec un projet Supabase jetable, puis réaliser une revue de sécurité et un exercice de restauration.
