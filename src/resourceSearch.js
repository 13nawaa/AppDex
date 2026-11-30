import { normalize, resources, searchIndex } from './catalogue';

export const stackOptions = [['all', 'All stacks'], ['SVG', 'SVG'], ['React', 'React'], ['Tailwind', 'Tailwind'], ['AI', 'AI']];
export const licenseOptions = [['all', 'All'], ['Free', '100% Free'], ['Open-Source', 'Open-Source']];

const searchableResources = resources.map(resource => {
  const text = searchIndex.get(resource.id);
  const tags = [];
  if (/\bsvg\b/.test(text) || resource.snippet?.endsWith('.svg')) tags.push('SVG');
  if (/\breact\b/.test(text) || ['r92', 'r94'].includes(resource.id)) tags.push('React');
  if (/\btailwind(?:css)?\b/.test(text) || resource.id === 'r94') tags.push('Tailwind');
  if (/\b(?:ai|ia|llm)\b/.test(normalize([resource.category, resource.description, resource.name].join(' ')))) tags.push('AI');
  if (resource.font) tags.push('Font');
  if (/\bgodot\b/.test(text)) tags.push('Godot');
  if (resource.snippet?.startsWith('npm ')) tags.push('npm');
  return { resource, tags, name: normalize(resource.name), text: `${text} ${normalize(tags.join(' '))}` };
});

const byId = new Map(searchableResources.map(entry => [entry.resource.id, entry]));
export const resourceTags = id => byId.get(id)?.tags || [];

function editDistance(left, right) {
  let row = Array.from({ length: right.length + 1 }, (_, index) => index);
  let previousRow;
  for (let i = 0; i < left.length; i++) {
    const next = [i + 1];
    for (let j = 0; j < right.length; j++) {
      const adjacentSwap = i > 0 && j > 0 && left[i] === right[j - 1] && left[i - 1] === right[j];
      next.push(Math.min(next[j] + 1, row[j + 1] + 1, row[j] + Number(left[i] !== right[j]),
        adjacentSwap ? previousRow[j - 1] + 1 : Infinity));
    }
    previousRow = row;
    row = next;
  }
  return row[right.length];
}

function wordScore(word, { name, text }) {
  if (name === word) return 0;
  if (name.startsWith(word)) return 1;
  if (name.includes(word)) return 2;
  if (text.includes(word)) return 4;
  if (word.length < 3) return Infinity;
  const nameWords = name.split(/[^\p{L}\p{N}]+/u);
  if (nameWords.some(candidate => Math.abs(candidate.length - word.length) <= 1 && editDistance(word, candidate) <= 1)) return 5;
  let offset = 0;
  for (const character of name) {
    if (character === word[offset]) offset++;
    if (offset === word.length) return 8;
  }
  return Infinity;
}

export function findResources(query) {
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return resources;
  return searchableResources
    .map(entry => ({ resource: entry.resource, rank: terms.reduce((score, word) => score + wordScore(word, entry), 0) }))
    .filter(match => Number.isFinite(match.rank))
    .sort((a, b) => a.rank - b.rank)
    .map(match => match.resource);
}

export function similarResources(resource) {
  const tags = resourceTags(resource.id);
  return resources
    .filter(item => item.id !== resource.id && item.category === resource.category)
    .map(item => ({ item, score: resourceTags(item.id).filter(tag => tags.includes(tag)).length }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(entry => entry.item);
}

const knownIds = new Set(resources.map(resource => resource.id));
export function readPreference(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback; }
  catch { return fallback; }
}

export function storePreference(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch { return false; }
}

export function readResourceSet(key) {
  const value = readPreference(key, []);
  return new Set(Array.isArray(value) ? value.filter(id => knownIds.has(id)) : []);
}

export function toggleResource(previous, id) {
  const next = new Set(previous);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}
