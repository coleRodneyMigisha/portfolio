// GitHub star counts for the "*" marker. Fetched at build time (one request per repo, 6 s timeout);
// on any failure the last good numbers in content/stars.json are used, so the build never depends on the network.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './content.mjs';

const CACHE = path.join(ROOT, 'content', 'stars.json');
const repoOf = (links) => {
  for (const l of links || []) {
    const m = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+?)\/?$/.exec(l.url || '');
    if (m) return m[1];
  }
  return '';
};

export async function loadStars(items) {
  let cache = {};
  try { cache = JSON.parse(fs.readFileSync(CACHE, 'utf8')); } catch { /* first run */ }
  const fresh = { ...cache };
  const repos = [...new Set(items.map((i) => repoOf(i.links)).filter(Boolean))];
  await Promise.all(repos.map(async (r) => {
    try {
      const res = await fetch(`https://api.github.com/repos/${r}`, {
        headers: { accept: 'application/vnd.github+json', 'user-agent': 'portfolio-build' }, signal: AbortSignal.timeout(6000),
      });
      if (res.ok) fresh[r] = (await res.json()).stargazers_count | 0;
    } catch { /* keep the cached number */ }
  }));
  if (JSON.stringify(fresh) !== JSON.stringify(cache)) fs.writeFileSync(CACHE, JSON.stringify(fresh, null, 2) + '\n');
  return Object.fromEntries(items.map((i) => [i.slug, fresh[repoOf(i.links)] | 0]));
}
