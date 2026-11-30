import {
  AudioLines, Blocks, BookOpen, Box, Braces, Clock3, FileImage,
  Gamepad2, Globe, Layers3, LayoutGrid, Palette, Scan, Shapes, Sparkles, SwatchBook,
  Type, WandSparkles,
} from 'lucide-react';
import sourceResources from './resources.json';

// Keep the source workbook intact while curating the resources shown in AppDex.
const excludedResources = new Set([
  'Arc · logo', 'Chrome · logo', 'Edge · logo', 'Firefox · logo', 'Safari · logo',
  'Endel', 'JustWatch', 'myNoise', 'Radio Garden',
  '10 Minute Mail', 'AlternativeTo', 'Have I Been Pwned', 'Privnote', 'Temp Mail',
  'AnkiWeb', 'Keybr', 'Monkeytype', 'Sci-Hub',
  'OpenAI Codex', 'Claude Code', 'Cursor', 'GitHub Copilot', 'Windsurf', 'Bolt', 'v0',
]);
const aiCategory = 'Assistants de code IA';
const featuredResources = sourceResources.filter(resource => !excludedResources.has(resource.originalName));

export const resources = [
  ...featuredResources.filter(resource => resource.category === aiCategory),
  ...featuredResources.filter(resource => resource.category !== aiCategory),
];

export const categories = [
  { id: 'all', label: 'All Resources', icon: LayoutGrid },
  { id: aiCategory, label: 'AI Assistants', short: 'AI Coding', icon: Sparkles },
  { id: 'Icônes & symboles', label: 'Icons & Symbols', short: 'Icons', icon: Shapes },
  { id: 'Logos & marques', label: 'Logos & Brands', short: 'Logos', icon: Scan },
  { id: 'Typographie & polices', label: 'Typography & Fonts', short: 'Typography', icon: Type },
  { id: 'Composants UI', label: 'UI & Components', short: 'Components', icon: Blocks },
  { id: 'Couleurs & dégradés', label: 'Colors & Palettes', short: 'Colors', icon: Palette },
  { id: 'Animations', label: 'Animation & Motion', short: 'Motion', icon: WandSparkles },
  { id: 'Design & inspiration', label: 'Design & Inspiration', short: 'Inspiration', icon: SwatchBook },
  { id: '3D & shaders', label: '3D & Shaders', short: '3D & Shaders', icon: Box },
  { id: 'ASCII & textures', label: 'ASCII & Textures', short: 'Textures', icon: Layers3 },
  { id: 'Audio & vidéo', label: 'Audio & Video', short: 'Audio & Video', icon: AudioLines },
  { id: 'Code & tokens', label: 'Code & Tokens', short: 'Code', icon: Braces },
  { id: 'Illustrations', label: 'Illustrations', short: 'Illustration', icon: FileImage },
  { id: 'Images & fichiers', label: 'Images & Files', short: 'Images & Files', icon: FileImage },
  { id: 'Outils web & sécurité', label: 'Web & Security', short: 'Web Tools', icon: Globe },
  { id: 'Productivité', label: 'Productivity', short: 'Productivity', icon: Clock3 },
  { id: 'Recherche & études', label: 'Research & Learning', short: 'Research', icon: BookOpen },
  { id: 'Roguelite 2D · Godot', label: '2D Roguelite & Godot', short: 'Game Dev', icon: Gamepad2 },
];

export const categoryById = Object.fromEntries(categories.map(category => [category.id, category]));

export function normalize(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

export function resourceBadge(resource) {
  return resource.badge || resource.access || (resource.brand ? 'Brand asset' : resource.kind || 'Resource');
}

export const searchIndex = new Map(resources.map(resource => [
  resource.id,
  normalize([
    resource.originalName, resource.category, categoryById[resource.category].label,
    resource.description, resource.url, resource.source, resourceBadge(resource), resource.access, resource.license, resource.snippet,
  ].join(' ')),
]));

export const promptTargets = ['Universal', 'Cursor', 'Claude', 'v0'];

export function buildPrompt(items, target = 'Universal') {
  const directions = {
    Universal: 'Use these resources where they fit the project. Follow their official documentation and respect each resource’s license.',
    Cursor: 'Inspect the existing project before editing. Integrate these resources where they fit, follow the project conventions, and check the affected behavior.',
    Claude: 'Review the project requirements and available files. Use the resources below where appropriate, and explain the implementation choices and any constraints.',
    v0: 'Use these resources to build the requested interface. Keep the layout responsive and accessible, and follow each library’s documented component APIs.',
  };

  const entries = items.map(resource => [
    `## ${resource.name}`,
    `- Category: ${categoryById[resource.category].label}`,
    `- About: ${resource.description}`,
    `- Reference: ${resource.url}`,
    `- License or access: ${resource.license || resource.access || 'Check the official resource'}`,
    resource.snippet && `\n\`\`\`${resource.snippet.startsWith('https:') ? 'text' : 'sh'}\n${resource.snippet}\n\`\`\``,
  ].filter(Boolean).join('\n'));

  return ['# AppDex · Resource context', directions[target], ...entries].join('\n\n') + '\n';
}
