# Notes de version d’AppDex

## 1.1.1 · 30 novembre 2026

- Ajout de 11 ressources issues de GitHub. Le catalogue passe à **569 ressources**.
- Design & Inspiration : UI UX Pro Max, Taste Skill, Diagram Design, Hallmark, Frontend Slides et Jakub Krehel Skills.
- UI & Components : AI Website Cloner Template et Stitch Design Skills.
- Productivité : NectarLink. Code & Tokens : Archify. Animation & Motion : Scroll World.
- Les nouvelles fiches portent un badge décrivant leur usage et indiquent leur licence dans les détails. Elles restent accessibles via le filtre Open-Source. La fiche Scroll World précise les coûts liés aux services de génération.

## 1.1.0 · 30 novembre 2026

Cette version remet les vrais totaux dans le menu et ajoute des raccourcis, le mode Zen et des réglages pour la copie rapide.

### Catalogue et navigation

- **558 ressources réparties dans 18 catégories.** Le menu latéral affiche le nombre de ressources dans chaque catégorie. Les totaux du menu restent stables pendant une recherche ou un filtrage. Le compteur au-dessus de la grille indique le nombre de résultats affichés pour la recherche et les filtres actifs.
- **Favoris.** Le compteur du menu correspond au nombre de ressources enregistrées dans le navigateur.
- **Filtre `< 5 kB`.** Il permet de retrouver 100 fiches dont le SVG hébergé par AppDex pèse moins de 5 000 octets. Ce seuil concerne le fichier SVG et ne mesure pas le poids d’une bibliothèque JavaScript.

| Catégorie | Ressources |
| --- | ---: |
| Toutes les ressources | 558 |
| Assistants de code IA | 2 |
| Icônes et symboles | 18 |
| Logos et marques | 116 |
| Typographie et polices | 233 |
| Interfaces et composants | 25 |
| Couleurs et palettes | 8 |
| Animation et mouvement | 11 |
| Design et inspiration | 15 |
| 3D et shaders | 8 |
| ASCII et textures | 6 |
| Audio et vidéo | 2 |
| Code et tokens | 33 |
| Illustrations | 7 |
| Images et fichiers | 8 |
| Web et sécurité | 4 |
| Productivité | 7 |
| Recherche et apprentissage | 6 |
| Roguelite 2D et Godot | 49 |

### Raccourcis et copie

| Raccourci | Action |
| --- | --- |
| `⌘ K` ou `Ctrl + K` | Ouvrir la recherche Spotlight |
| `C` | Copier la ressource survolée selon le format choisi |
| `Espace` | Ouvrir la fiche rapide de la carte survolée ou ciblée au clavier |
| `1` à `6` | Accéder à Tout, Icônes, Logos, Polices, UI et Assistants IA |
| `F` | Activer ou quitter le mode Zen |
| `⌘ ,`, `Ctrl + ,` ou `?` | Ouvrir les réglages |
| `Échap` | Fermer la fenêtre active ou vider la sélection |

- Trois formats pour `C` : contexte Markdown, commande d’installation ou lien direct. Les copies rapides réussies et les erreurs de presse-papiers sont signalées par Sonner.
- Le compteur de copies enregistre uniquement les contextes Markdown copiés avec succès.
- Le mode Zen replie le menu et masque le bandeau d’accueil. Un bouton dans l’en-tête permet d’en sortir.

### Réglages et données locales

- Les onglets **Shortcuts** et **Preferences** regroupent les raccourcis, le format de copie et les préférences d’affichage.
- La section **Recent** donne accès aux cinq dernières fiches consultées depuis ce navigateur.
- Le bandeau d’accueil est masqué par défaut. Les réglages permettent de l’afficher et de masquer les rappels de touches.
- Les préférences, favoris, sélections, suggestions, l’historique et le compteur de copies sont stockés dans le navigateur. Leur réinitialisation demande une confirmation.

### Interface et publication

- Fond charbon mat, accents corail, icônes Lucide affinées et animations plus courtes. Le nouveau logo cube est repris dans l’en-tête et les icônes du site.
- Les logos du catalogue sont servis avec le site lorsqu’un fichier est disponible. Unavatar et les monogrammes couvrent les logos manquants.
- Les chemins des images, les métadonnées de partage, le sitemap et le manifeste tiennent compte du sous-chemin `/AppDex/` sur GitHub Pages.
