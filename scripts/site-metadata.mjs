import { readFile, writeFile } from 'node:fs/promises';
import { deploymentUrl } from './site-url.mjs';

for (const filename of ['index.html', 'robots.txt', 'sitemap.xml']) {
  const file = new URL(`../dist/${filename}`, import.meta.url);
  const template = await readFile(file, 'utf8');
  await writeFile(file, template.replaceAll('https://appdex.dev/', deploymentUrl.href));
}

const manifestFile = new URL('../dist/site.webmanifest', import.meta.url);
const manifest = JSON.parse(await readFile(manifestFile, 'utf8'));
Object.assign(manifest, {
  id: deploymentUrl.pathname,
  start_url: deploymentUrl.pathname,
  scope: deploymentUrl.pathname,
  icons: manifest.icons.map(icon => ({
    ...icon,
    src: new URL(icon.src.replace(/^\//, ''), deploymentUrl).pathname,
  })),
});
await writeFile(manifestFile, JSON.stringify(manifest, null, 2) + '\n');
