export const categorySlugs = Object.freeze({
  'Assistants de code IA': 'ai',
  'Icônes & symboles': 'icons',
  'Logos & marques': 'logos',
  'Typographie & polices': 'fonts',
  'Composants UI': 'ui',
  'Couleurs & dégradés': 'colors',
  Animations: 'motion',
  'Design & inspiration': 'design',
  '3D & shaders': '3d',
  'ASCII & textures': 'textures',
  'Audio & vidéo': 'audio-video',
  'Code & tokens': 'code',
  Illustrations: 'illustrations',
  'Images & fichiers': 'images-files',
  'Outils web & sécurité': 'web-security',
  Productivité: 'productivity',
  'Recherche & études': 'research',
  'Roguelite 2D · Godot': 'godot',
});

const categoryBySlug = new Map(Object.entries(categorySlugs).map(([category, slug]) => [slug, category]));
categoryBySlug.set('favorites', 'favorites');

export const homeTitle = 'AppDex — The AI-Dev Resource Index (Icons, Logos, Fonts & UI)';

function cleanQuery(query) {
  return query.trim().slice(0, 120);
}

export function readRoute(url) {
  const { searchParams } = new URL(url);
  return {
    category: categoryBySlug.get(searchParams.get('category')) || 'all',
    query: cleanQuery(searchParams.get('q') || ''),
  };
}

export function routeUrl(currentUrl, category, query) {
  const url = new URL(currentUrl);
  const slug = category === 'favorites' ? category : categorySlugs[category];
  if (slug) url.searchParams.set('category', slug);
  else url.searchParams.delete('category');

  const term = cleanQuery(query);
  if (term) url.searchParams.set('q', term);
  else url.searchParams.delete('q');

  return url;
}
