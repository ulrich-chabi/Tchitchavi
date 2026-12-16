# Plan Produit Tchitchavi — Juste Milieu V1 vs Fonctionnalités Futures (V2 / V3)

Date : 2026-12-16 · Statut : **Commercialisable** · Phase actuelle : **N1 (UI / UX / DA)**

> **Principe directeur :** lancer vite une plateforme irrésistible sur la boucle cœur (**Découvrir → Lire un aperçu → Acheter en FCFA / Mobile Money → Lire dans sa bibliothèque + Publier côté créateur**), puis activer les couches d’extension une fois les premiers vrais lecteurs et auteurs en place.

---

## 1. Périmètre V1 — L’Essentiel Lançable (Actif dès N1, branché sur Supabase en N2)

| Module V1 | Ce qu’il fait pour l’utilisateur | État en N1 (Prototype) | Activation en N2 (Produit Test) |
|---|---|---|---|
| **1. Accueil Vitrine Cinéma-Manga** | Hero spotlight interactif, Tendances, Nouveautés, filtres rapides par format (Manga / Webtoon / BD / Comics), Créateurs à l’honneur, appel créateurs, moyens de paiement Bénin/UEMOA. | 100 % visuel & interactif (catalogue démo illustré). | Catalogue dynamique Supabase (`works` publiées). |
| **2. Découverte & Recherche (`/decouvrir`)** | Recherche instantanée (`/`), filtres équilibrés (Format, Genre, Pays, Langue, Prix, Tri), cartes illustrées lisibles desktop & mobile, état vide clair. | 100 % fonctionnel sur les 25 œuvres démo. | Requêtes filtrées Supabase + pagination. |
| **3. Fiche d’Œuvre (`/oeuvre/:slug/:id`)** | Bannière immersive, couverture grand format, synopsis, métadonnées, liste des chapitres (gratuit vs payant), favori, créateur cliquable, œuvres similaires. | 100 % interactif + modale checkout N1 démontrant MTN MoMo / Moov Money / Celtiis Cash / Wave / Carte. | Prix multi-devises réels + création session FedaPay / Wave Business (sandbox puis live). |
| **4. Lecteur Immersif BD / Manga / Webtoon** | Mode **Webtoon (scroll vertical)** + Mode **Manga/BD (page par page + clavier `←`/`→`)**, barre de progression fine, contrôles masquables, taille du texte, mode économie de données, fin d’aperçu vers déblocage. | 4 planches illustrées originales + dialogues FR/EN + effets de transition. | URL signées courtes (`get-preview-pages`) depuis bucket privé `work-pages`. |
| **5. Profil Créateur (`/?createur=...`)** | En-tête créateur, bio, pays, bouton Suivre, catalogue complet de ses œuvres. | Interactif localement (suivi mémorisé). | Table `creator_profiles` + abonnements `creator_follows` sous RLS. |
| **6. Ma Bibliothèque (`/bibliotheque`)** | Retrouver ses lectures en cours (reprise exacte de page), ses œuvres débloquées, ses favoris et ses créateurs suivis. | Interactif via état local (`localStorage`), étiqueté `Prototype N1`. | Auth Supabase (e-mail + récupération) + tables `library_entries`, `favorites`, `reading_progress`. |
| **7. Espace Créateur / Publier (`/publier`)** | Comprendre la plateforme en 3 étapes, transparence revenus & retraits Mobile Money, aperçu guidé de dépôt d’une première œuvre (titre, format, couverture, chapitres). | Parcours clair + simulateur/brouillon prototype. | Upload privé `work-pages` + création brouillon / publication + retraits créateurs. |
| **8. Centre de Confiance (`/conditions`, `/confidentialite`, etc.)** | Pages légales transparentes (Loi n° 2017-20 Bénin / APDP, paiements & remboursements, droits d’auteur). | Brouillons honnêtes et navigables. | Finalisation juridique (RCCM, IFU, APDP) avant N3. |

---

## 2. Fonctionnalités Futures — V2 (Croissance & Fidélisation)

*À activer une fois la boucle V1 validée avec de vrais lecteurs et créateurs (les fondations SQL déjà rédigées dans `supabase/migrations/` sont conservées en réserve pour accélérer cette phase) :*

1. **Achat au chapitre séparé** : micro-paiements à l’épisode (idéal pour les webtoons hebdomadaires et le Mobile Money).
2. **Avis & commentaires vérifiés** : notes et discussions réservées aux lecteurs ayant réellement lu/acheté l’œuvre (anti-spam et anti-faux avis).
3. **Notifications de sortie** : alerte interne (puis e-mail/push) quand un créateur suivi publie un nouveau chapitre.
4. **Lecture hors-ligne chiffrée (PWA)** : téléchargement sécurisé d’un chapitre acheté pour lire sans connexion sur mobile (IndexedDB + AES-GCM) avec gestion des appareils.
5. **Packs créateurs & Précommandes** : lots de tomes à prix réduit et précommandes de nouvelles sorties.
6. **Pourboires / Soutien direct** : permettre aux fans de soutenir un auteur favori en FCFA / Mobile Money.
7. **Import PDF automatique** : conversion côté navigateur d’un PDF auteur en planches WebP optimisées.

---

## 3. Fonctionnalités Futures — V3 (Échelle & Écosystème)

*À étudier uniquement à grande échelle, après validation économique et juridique :*

1. **Pass Lecture 30 jours (abonnement)** : nécessite d’abord un modèle comptable juste et transparent de partage des revenus entre créateurs.
2. **Parrainage & crédits multi-devises** : acquisition virale une fois les marges et la fraude maîtrisées.
3. **Profils lecteurs publics & étagères partagées** : dimension communautaire (listes curatées partageables par lien).
4. **Assistant IA créateur encadré** : aide à la traduction FR/EN des bulles avec validation humaine obligatoire et consentement explicite (toujours zéro œuvre générée par IA).
5. **Back-office multi-admin avancé** : file de modération graduée, curation éditoriale de la page d’accueil, audit des rôles et analytique conversion avancée.
