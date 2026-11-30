# AppDex

AppDex est un annuaire de ressources pour le design web et le développement assisté par IA. Il rassemble plus de 500 références dans un catalogue consultable sans compte.

[Ouvrir AppDex](https://13nawaa.github.io/AppDex/) · [Notes de version](CHANGELOG.md)

## Fonctionnalités

- Recherche Spotlight avec `Ctrl + K` ou `⌘ + K`
- Catégories partageables, filtres de licence et de stack, grille compacte et vue détaillée
- Favoris, sélection et suggestions enregistrés dans le navigateur
- Fiches Quick Look avec liens officiels, commandes d’installation et ressources similaires
- Panier IA qui génère du Markdown pour Cursor, Claude ou v0
- Copie rapide au clavier, réglages, mode Zen et historique des cinq dernières fiches

## Démarrage local

Prérequis. Node.js 22 et npm.

```sh
npm ci
npm run dev
```

Vite affiche l’adresse du serveur local. Pour tester le résultat compilé, lance `npm run build`, puis `npm run preview`. Le build écrit dans `dist/`.

## GitHub Pages

Dans **Settings → Pages**, choisis **GitHub Actions** comme source. Le workflow [pages.yml](.github/workflows/pages.yml) publie sur chaque push vers `main`. Il utilise l’URL fournie par Pages pour ajuster les chemins des fichiers, la balise canonique et le sitemap. Pour une compilation manuelle sous un sous-chemin, renseigne l’adresse déployée à l’aide de `APPDEX_SITE_URL`.

```sh
APPDEX_SITE_URL=https://13nawaa.github.io/AppDex/ npm run build
```

## Structure

| Chemin | Rôle |
| --- | --- |
| `src/resources.json` | Catalogue de ressources, liens officiels et métadonnées |
| `src/catalogue.js` | Catégories affichées et génération du Markdown |
| `src/categoryRoutes.js` | Liens partageables et paramètres de recherche |
| `src/resourceSearch.js` | Index de recherche, tags et ressources similaires |
| `src/main.jsx` et `src/PowerFeatures.jsx` | Interface React et interactions |
| `public/` et `scripts/` | Identité AppDex et métadonnées de publication |

## Licence et logos

Le code AppDex est publié sous [licence MIT](LICENSE). Les marques, logos, ressources référencées et éléments de l’identité visuelle restent soumis à leurs conditions respectives. Consulte le site de chaque ressource pour ses conditions d’utilisation.

Les logos disponibles dans `public/marks/` sont servis avec le site. Pour les ressources sans fichier local, AppDex essaie Unavatar puis affiche un monogramme si le logo reste indisponible. Pour utiliser un miroir des images, définis `VITE_APPDEX_LOGO_ORIGIN` à la compilation.
