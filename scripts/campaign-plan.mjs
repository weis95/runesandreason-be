// Import only tracking labels. Draft text, recipient details and credentials stay local.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { z } from 'zod';

const dir = process.argv[2];
if (!dir) throw new Error('Provide the marketing agent campaigns directory.');
const root = resolve(dir);
const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,60}$/);
const tags = [];
for (const name of readdirSync(root).sort()) {
  const folder = join(root, name);
  const file = join(folder, 'campaign.json');
  if (!existsSync(file)) continue;
  const campaign = slug.parse(name);
  const { items } = JSON.parse(readFileSync(file, 'utf8'));
  for (const [post, item] of Object.entries(items)) {
    const source = slug.parse(item.channel ?? post);
    const content = item.text.includes('{link}')
      ? post === source
        ? 'main'
        : slug.parse(post)
      : null;
    tags.push([campaign, source, slug.parse(post), content]);
  }
  const profiles = join(folder, 'profiles.json');
  if (existsSync(profiles)) {
    for (const channel of Object.keys(JSON.parse(readFileSync(profiles, 'utf8')))) {
      tags.push([campaign, slug.parse(channel), 'bio', 'bio']);
    }
  }
}
if (!tags.length) throw new Error('No campaigns found.');
writeFileSync(
  new URL('../src/course/campaign-plan.json', import.meta.url),
  JSON.stringify(tags, null, 2) + '\n',
);
