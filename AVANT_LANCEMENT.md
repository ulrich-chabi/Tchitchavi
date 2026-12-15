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
- [ ] Vérifier la limite de trois navigateurs, la révocation par le compte, la lecture après révocation et l’information de confidentialité; documenter que l’effacement du stockage navigateur crée une nouvelle identité.
- [ ] Après application de la migration 024, vérifier les compteurs quotidiens d’aperçu et d’achats sur un compte créateur, l’absence de données de démonstration, le refus de lecture directe des agrégats et le maintien de la lecture si l’écriture analytique échoue.
- [ ] Confirmer qu’un créateur ne modifie que ses œuvres et n’accède qu’à ses ventes et revenus.
- [ ] Créer un profil lecteur privé et vérifier qu’il est introuvable publiquement; le rendre public, publier une présentation et une étagère, puis confirmer que seules les étagères partagées sont visibles et que courriel, favoris, achats et progression restent privés; le repasser en privé.
- [ ] Tester le parrainage avec deux comptes non démo : code valide/invalide, auto-parrainage refusé, code lié une seule fois et avant tout achat, crédits égaux dans la devise du premier achat, application partielle et solde restant, montant à 0 sans attribution, puis montant admin activé et attribution des dossiers en attente.
- [ ] Confirmer que les pages payantes restent dans `work-pages` privé et que les URLs signées expirent.
- [ ] Avec un compte de test Supabase, acheter un chapitre et confirmer qu’un autre chapitre payant reste inaccessible; vérifier l’accès au chapitre acheté après reconnexion et le refus d’un achat complet en double.
- [ ] Créer un pack avec deux œuvres publiées du même créateur, vérifier le refus d’un prix non réduit et de titres d’un autre créateur, puis acheter le pack : toutes les œuvres doivent entrer dans la bibliothèque et le revenu créateur ne doit être crédité qu’une fois.
- [ ] Suivre un créateur de test, publier un nouveau chapitre puis vérifier la notification du lecteur, son marquage lu et le lien vers le bon chapitre; vérifier qu’un autre lecteur ne peut pas lire ni modifier cette notification.
- [ ] Avec un compte créateur, proposer une œuvre publiée à la sélection éditoriale; vérifier qu’un autre créateur ne peut pas soumettre cette œuvre, puis approuver/refuser avec un compte admin et confirmer que seule l’œuvre approuvée apparaît en page d’accueil.
- [ ] Importer un PDF valide en premier chapitre puis en chapitre suivant; comparer le nombre et l’ordre des pages générées, publier avec l’aperçu attendu, et vérifier le refus d’un PDF malformé, de plus de 80 pages ou de plus de 50 Mo, ainsi que le nettoyage des fichiers si l’enregistrement échoue.
- [ ] Avec des comptes séparés, modifier un rôle lecteur/créateur depuis l’admin; vérifier le motif obligatoire, le journal d’audit, l’absence de courriel dans l’interface et le refus de modifier son propre rôle ou un compte admin.
- [ ] Configurer `CORS_ALLOWED_ORIGINS` avec les origines HTTPS exactes de chaque domaine de front, puis vérifier le prévol autorisé et le refus d’une origine étrangère; les valeurs de développement par défaut ne couvrent que localhost.
- [ ] Vérifier les secrets Edge Functions, l’absence de `service_role`/secrets dans le bundle, les journaux et les variables `VITE_`.
- [ ] Vérifier le fournisseur IA, l’URL HTTPS, le consentement à l’envoi, la rétention annoncée, les erreurs et la validation humaine des traductions avant publication.
- [ ] Régler les limites de débit, alertes, journaux expurgés, sauvegardes et procédure de réponse aux incidents.
- [ ] Régler les confirmations d’adresse, récupération de compte, modèles d’e-mail et domaine d’envoi Auth.
- [ ] Tester les parcours d’accessibilité clavier, lecteur d’écran, contraste, zoom et réduction des animations.

## Commerce, contenu et opérations

- [ ] Tester les paiements en bac à sable et les webhooks signés, rejoués, dupliqués, échoués, remboursés et annulés.
- [ ] Vérifier les prix et arrondis par devise, commission, écritures comptables, remboursements et rapprochement.
- [ ] Vérifier les changements admin de commission et de seuils de retrait, les limites autorisées et leur historique avant les premières opérations réelles.
- [ ] Vérifier le pourboire simulé : minimum par devise, refus d’auto-soutien, commission, revenu en attente, journal portefeuille et absence de débit réel.
- [ ] Vérifier la modération, les signalements, retraits, droits d’auteur et suppression des contenus litigieux.
- [ ] Tester la soumission de signalements et les actions d’administration avec des rôles lecteur, créateur et admin séparés; vérifier le journal des décisions et les limites d’accès.
- [ ] Recetter retraits : réservation au dépôt, refus et restitution, approbation, journal de solde et confirmation du versement manuel; protéger les coordonnées Mobile Money/bancaires.
- [ ] Recetter Pass : tarif par devise, activation sans débit en démo, accès aux seules œuvres choisies, expiration après 30 jours et maintien des achats à vie.
- [ ] Charger les données de démonstration seulement dans un environnement identifié puis lancer `npm run seed:clean`; vérifier que seuls les fichiers/lignes `is_demo=true` sont retirés, que les références réelles arrêtent le nettoyage avant Storage, et que les comptes de démonstration contenant encore des données sont conservés avec un motif affiché.
- [ ] Valider contrat créateur, conditions générales, remboursement, confidentialité, règles de contenu et fiscalité avec les professionnels concernés.
- [ ] Faire relire et adapter le modèle de contrat créateur pour les pays servis; confirmer que les règles de droits, licence, exclusivité éventuelle, paiements, retraits et résiliation correspondent aux engagements réels.
- [ ] Réaliser une recette mobile sur connexion lente, appareils autorisés, installation PWA et gestion du stockage hors ligne.
- [ ] Pour chaque effet de lecture créateur, vérifier le rendu en mode page, la mémorisation du choix de désactivation et l’absence d’animation lorsque le système demande une réduction du mouvement.
- [ ] Comparer le nombre de planches chargées en défilement vertical et en mode économie de données, vérifier que le choix persiste sur l’appareil et qu’il reste accessible au clavier.
- [ ] Vérifier sur navigateur réel le téléchargement et la reprise d’un chapitre acheté, le chiffrement, la progression hors ligne, la suppression, la révocation d’appareil, les limites de quota et le comportement après éviction du stockage.
