# Fiche Direction Artistique & Voix Produit — Afrocomics *(by Web Label)* — v5.2

- **Date :** 2027-01-02
- **Marque mère / Plateforme :** **Web Label** (entreprise mère) · **Afrocomics** (plateforme commerciale)
- **Type de produit & Niveau :** `SITE` (Plateforme éditoriale & vente chapitre par chapitre) · **`N3 — Produit Final Commercialisable (v5.2)`** · **Statut : Commercialisable**
- **Standard appliqué :** Workflow Digital HBI v2.5 (60/30/10, plancher typo `12 px`, mesure `65ch`, Copywriting `07_` + CRO `08_` + CWV `09_` + SEO/AEO/GEO)

---

## 1. Direction (5 lignes fondatrices)
- **Produit :** Maison d’édition numérique et boutique de vente chapitre par chapitre permettant aux créateurs de récits illustrés de publier, tarifer librement chaque épisode (F CFA, €, $) et partager un lien de vente direct vers un lecteur pur-images.
- **Caractère :** **Éditorial · Calme · Précis · Chaleureux**
- **Univers matériel :** **Papier d’édition ivoire chaud & encre d’atelier** — les planches et couvertures illustrées portent toute la richesse chromatique ; l’interface reste silencieuse et structurée.
- **Moments lumineux :** La vitrine Hero éditoriale (couverture droite posée comme un album imprimé + sélecteur numéroté `01 / 05`), les couvertures du catalogue, et la page de vente dédiée par chapitre (prête pour les campagnes Ads).
- **Geste signature :** Le **repère d’édition à filet vertical / encoche dorée** issu du monogramme `AC` sans cadre extérieur, associé aux repères chiffrés en `tabular-nums`.

---

## 2. Les 8 Curseurs Stylistiques (Workflow HBI v2.4)

| # | Curseur | Positionnement Afrocomics v4.0 |
|---|---|---|
| **1** | **Densité d’information** | Équilibrée, aérée sur les pages vitrine et vente, dense et structurée dans le Studio Créateur (`1 page = 1 fonction`). |
| **2** | **Température & Palette (60/30/10)** | **Mode Clair par défaut** : 60 % papier ivoire chaud (`#F7F4EC`), 30 % surfaces tonales (`#FFFDF9` / `#EFECE2`) et encre chaude (`#171614`), ≤ 10 % accent focal Vermillon d’édition (`#CC361B`). **Mode Sombre** : ardoise chaude (`#0E1015`), élévation par luminance croissante (`#151821` → `#1C202B` → `#242937`) + hairlines translucides, accent désaturé (`#E85D43`). Tokens sémantiques strictement séparés de la marque. |
| **3** | **Typographie & Échelle** | **100 % Sans-Serif auto-hébergé (`@fontsource-variable/inter`)** : `'Inter Variable', system-ui, -apple-system, 'Segoe UI', sans-serif` pour les titres (`700`/`800`, `letter-spacing: -0.02em` à `-0.035em`, `text-wrap: balance`, `line-height: 1.08–1.18`) et l’interface (`65ch` max, `text-wrap: pretty`, plancher `>= 12 px`) + `ui-monospace` (`tabular-nums` sur tous les prix, chapitres et compteurs). Zéro requête Google Fonts externe, zéro serif. |
| **4** | **Géométrie & Rayons** | Rayons concentriques stricts sur échelle 4/8 px en `rem` : `--radius-lg: 16px`, `--radius-md: 12px`, `--radius-sm: 8px`, `--radius-xs: 4px`. |
| **5** | **Matière & Profondeur** | Zéro radial-gradient blob, zéro halo coloré, zéro ombre néon : bordures hairlines nettes, ombres neutres subtiles en clair, élévation par luminance + filet supérieur discret en sombre. |
| **6** | **Motion & Rythme** | **Fluide & sobre (3 gestes calibrés)** : `<dialog>` top-layer animé via `@starting-style` + `transition-behavior: allow-discrete` (`220 ms` entrée / `150 ms` sortie), tiroir mobile symétrique droite→gauche (`260 ms` / `180 ms`), micro-pulsation de confirmation sur copie/validation réelle (`180 ms`). Respect total de `prefers-reduced-motion`. |
| **7** | **Imagerie & Visuels** | Couvertures illustrées originales pleine netteté (`aspect-ratio: 2 / 3`), lecteur 100 % pur-images, zéro IA sur la plateforme, logo `AC` vectoriel sans cadre extérieur. |
| **8** | **Voix & Ton éditorial (`07_`)** | **ADN Option A — Direct Créateur & Anti-PDF WhatsApp** · **Vouvoiement (« vous »)** tenu partout · 100 % français (`<html lang="fr">`) · ratio `80/20` centré utilisateur · zéro cliché IA (*fluide*, *propulser*, *Comment ça marche*, tirets cadratins décoratifs `—`) · zéro promesse ou chiffre inventé (`P04`). |

---

## 3. Voix & Copywriting verrouillés (`07_COPYWRITING_ET_VOIX.md`)
- **Adresse éditoriale :** Vouvoiement (« vous ») cohérent sur l’accueil, les pages de vente, l’espace créateur, les messages d’erreur et le centre légal Web Label.
- **Conflit central (`ABC`) :** Remplacer la vente de fichiers PDF statiques envoyés sur WhatsApp (faciles à pirater, pénibles à lire sur téléphone) ainsi que les plateformes à abonnements imposés / packs de pièces par une **vente directe chapitre par chapitre lue dans le navigateur**.
- **Promesse validée au Test des 3 filtres (*visualisable · falsifiable · exclusif*) :**
  - **H1 :** *« Vendez votre BD chapitre par chapitre, lue directement sur le site »*
  - **Sous-titre :** *« Importez vos images ou votre PDF, fixez votre prix en F CFA, € ou $, puis partagez un lien de vente prêt pour vos réseaux. Vos lecteurs lisent dans le navigateur, sans fichier PDF qui tourne sur WhatsApp. »*
- **Preuves & levées d’objection (`CLOSER O` + FAQ `BLUF`) :** Inscription gratuite, 100 % des droits d’auteur conservés, prix modifiable à tout moment sans repasser en modération, lecture mobile sans téléchargement PDF, découpe automatique des doubles pages PDF.
