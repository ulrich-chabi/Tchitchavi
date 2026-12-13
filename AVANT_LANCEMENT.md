# Contrôle avant mise en ligne

Cette liste est un point de départ de recette; elle ne remplace ni une revue juridique ni un audit de sécurité indépendant.

## Projet et hébergement

- [ ] Choisir les pays d’ouverture, le pays d’immatriculation et la région d’hébergement après examen des flux de données.
- [ ] Configurer le domaine, HTTPS, les redirections SPA, les URL de site et de retour Supabase Auth.
- [ ] Définir des environnements distincts de développement, préproduction et production.
- [ ] Activer les sauvegardes, vérifier leur rétention et répéter une restauration.
- [ ] Vérifier que `npm run build` réussit et que les journaux d’hébergement ne contiennent aucune clé.

## Identité et sécurité

- [ ] Vérifier toutes les tables exposées : RLS activée, privilèges SQL minimaux, tests avec rôles anon/authenticated/service_role.
- [ ] Confirmer qu’un lecteur ne peut voir que ses propres achats, favoris, progression et appareils.
- [ ] Confirmer qu’un créateur ne modifie que ses œuvres et n’accède qu’à ses ventes et revenus.
- [ ] Confirmer que les pages payantes restent dans `work-pages` privé et que les URLs signées expirent.
- [ ] Vérifier les secrets Edge Functions, l’absence de `service_role`/secrets dans le bundle, les journaux et les variables `VITE_`.
- [ ] Vérifier le fournisseur IA, l’URL HTTPS, le consentement à l’envoi, la rétention annoncée, les erreurs et la validation humaine des traductions avant publication.
- [ ] Régler les limites de débit, alertes, journaux expurgés, sauvegardes et procédure de réponse aux incidents.
- [ ] Régler les confirmations d’adresse, récupération de compte, modèles d’e-mail et domaine d’envoi Auth.
- [ ] Tester les parcours d’accessibilité clavier, lecteur d’écran, contraste, zoom et réduction des animations.

## Commerce, contenu et opérations

- [ ] Tester les paiements en bac à sable et les webhooks signés, rejoués, dupliqués, échoués, remboursés et annulés.
- [ ] Vérifier les prix et arrondis par devise, commission, écritures comptables, remboursements et rapprochement.
- [ ] Vérifier les changements admin de commission et de seuils de retrait, les limites autorisées et leur historique avant les premières opérations réelles.
- [ ] Vérifier la modération, les signalements, retraits, droits d’auteur et suppression des contenus litigieux.
- [ ] Tester la soumission de signalements et les actions d’administration avec des rôles lecteur, créateur et admin séparés; vérifier le journal des décisions et les limites d’accès.
- [ ] Recetter retraits : réservation au dépôt, refus et restitution, approbation, journal de solde et confirmation du versement manuel; protéger les coordonnées Mobile Money/bancaires.
- [ ] Recetter Pass : tarif par devise, activation sans débit en démo, accès aux seules œuvres choisies, expiration après 30 jours et maintien des achats à vie.
- [ ] Charger les données de démonstration seulement dans un environnement identifié et vérifier leur suppression.
- [ ] Valider contrat créateur, conditions générales, remboursement, confidentialité, règles de contenu et fiscalité avec les professionnels concernés.
- [ ] Réaliser une recette mobile sur connexion lente, appareils autorisés, installation PWA et gestion du stockage hors ligne.
