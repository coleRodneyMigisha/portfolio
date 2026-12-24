// Loads and validates everything in content/. Throws with the file name and field on any mistake.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SITE_URL = 'https://migisha.pages.dev';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const DEMOS = ['umeme', 'univenv', 'maktaba', 'semi-colon'];
export const STAGES = ['Idea', 'Building', 'Demo ready', 'Shipped'];

function fail(file, field, why) {
  throw new Error(`[content] ${file}: field "${field}" ${why}`);
}
const str = (v, f, k, { empty = false } = {}) => {
  if (typeof v !== 'string' || (!empty && !v.trim())) fail(f, k, 'must be a non-empty string');
  return v.trim();
};

/** "2026-12" -> "Dec 2026" */
export function dateLabel(date) {
  const m = /^(\d{4})(?:-(\d{2}))?$/.exec(date);
  if (!m) return date;
  return m[2] ? `${MONTHS[+m[2] - 1]} ${m[1]}` : m[1];
}

/** Age rule from the old site: born 27 May 2004, Uganda is UTC+3 all year. */
export function getAge(now = new Date()) {
  const u = new Date(now.getTime() + 3 * 3600 * 1000);
  const had = u.getUTCMonth() > 4 || (u.getUTCMonth() === 4 && u.getUTCDate() >= 27);
  return u.getUTCFullYear() - 2004 - (had ? 0 : 1);
}

/** Width and height of a JPEG or PNG, read from the file header. */
export function imageSize(file) {
  const b = fs.readFileSync(file);
  if (b[0] === 0x89 && b[1] === 0x50) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) { i++; continue; }
    const marker = b[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    }
    i += 2 + b.readUInt16BE(i + 2);
  }
  throw new Error(`cannot read image size: ${file}`);
}

function readWork(dir, kind) {
  const full = path.join(ROOT, 'content', dir);
  const out = [];
  for (const name of fs.readdirSync(full).sort()) {
    if (!name.endsWith('.md') || name.startsWith('_')) continue;
    const rel = `content/${dir}/${name}`;
    const { data: d, content } = matter(fs.readFileSync(path.join(full, name), 'utf8'));
    const slug = str(d.slug, rel, 'slug');
    if (!/^[a-z0-9-]+$/.test(slug)) fail(rel, 'slug', 'must be lowercase letters, numbers and hyphens');
    if (slug + '.md' !== name) fail(rel, 'slug', `must match the file name (${name})`);
    if (d.kind !== kind) fail(rel, 'kind', `must be "${kind}"`);
    if (typeof d.visible !== 'boolean') fail(rel, 'visible', 'must be true or false');
    const links = d.links ?? [];
    if (!Array.isArray(links)) fail(rel, 'links', 'must be a list');
    const item = {
      slug,
      kind,
      title: str(d.title, rel, 'title'),
      summary: str(d.summary, rel, 'summary'),
      status: str(d.status, rel, 'status'),
      tags: (d.tags ?? []).map((t, i) => str(t, rel, `tags[${i}]`)),
      group: str(d.group, rel, 'group'),
      date: str(String(d.date), rel, 'date'),
      level: d.level === 'full' ? 'full' : 'short',
      team: d.team === true,
      image: str(d.image ?? '', rel, 'image', { empty: true }),
      links: links.map((l, i) => ({ label: str(l.label, rel, `links[${i}].label`), url: str(l.url, rel, `links[${i}].url`) })),
      order: Number(d.order),
      visible: d.visible,
      outcome: str(d.outcome ?? '', rel, 'outcome', { empty: true }),
      lab: d.lab === true,
      stage: d.stage == null ? 0 : Number(d.stage),
      demo: str(d.demo ?? '', rel, 'demo', { empty: true }),
      body: content.trim(),
    };
    item.links.forEach((l, i) => { if (!/^(https?:\/\/|\/(?!\/))/.test(l.url)) fail(rel, `links[${i}].url`, 'must start with https:// or /'); });
    if (Number.isNaN(item.order)) fail(rel, 'order', 'must be a number');
    if (item.lab && ![1, 2, 3, 4].includes(item.stage)) fail(rel, 'stage', 'must be 1 to 4 when lab is true');
    if (item.demo && !DEMOS.includes(item.demo)) fail(rel, 'demo', `must be one of ${DEMOS.join(', ')}`);
    if (item.demo && item.demo !== slug) fail(rel, 'demo', 'must equal the slug');
    if (!item.visible) continue;
    item.dateLabel = dateLabel(item.date);
    if (item.image) {
      const file = path.join(ROOT, 'public', item.image);
      if (!fs.existsSync(file)) fail(rel, 'image', `file not found: public${item.image}`);
      Object.assign(item, { imgW: imageSize(file).w, imgH: imageSize(file).h });
    }
    out.push(item);
  }
  return out.sort((a, b) => a.order - b.order);
}

export function loadContent() {
  const readJson = (n) => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', n), 'utf8'));
  const site = readJson('site.json');
  const profile = readJson('profile.json');
  const about = matter(fs.readFileSync(path.join(ROOT, 'content', 'about.md'), 'utf8')).content.trim()
    .replaceAll('{age}', String(getAge()));
  const projects = readWork('projects', 'project');
  const research = readWork('research', 'research');
  const slugs = new Set();
  for (const it of [...projects, ...research]) {
    if (slugs.has(it.slug)) throw new Error(`[content] duplicate slug: ${it.slug}`);
    slugs.add(it.slug);
  }
  for (const k of ['name', 'email', 'github', 'linkedin', 'cv']) str(site[k], 'content/site.json', k);
  const edu = profile.education?.[0];
  if (!edu?.cgpa || !edu?.cgpaAsOf) throw new Error('[content] content/profile.json: education[0] needs cgpa and cgpaAsOf');
  return { site, profile, about, projects, research };
}
