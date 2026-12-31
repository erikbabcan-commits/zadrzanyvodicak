import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const sources = readdirSync(join(root, 'src/app'), { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.(ts|html)$/.test(file) && !file.endsWith('.spec.ts'))
  .map((file) => readFileSync(join(root, 'src/app', file), 'utf8'));

describe('icon font', () => {
  // Písmo obsahuje iba tieto ikony. Chýbajúca by sa na webe ukázala ako text.
  it('contains every icon used on the pages', () => {
    const available = new Set(readFileSync(join(root, 'scripts/fonts/icons.txt'), 'utf8').split('\n').filter(Boolean));
    const used = new Set<string>();
    for (const source of sources) {
      for (const [, body] of source.matchAll(/<mat-icon\b(?:"[^"]*"|[^>"])*>([\s\S]*?)<\/mat-icon>/g)) {
        if (body.includes('{{')) for (const [, name] of body.matchAll(/'([a-z_]+)'/g)) used.add(name);
        else used.add(body.trim());
      }
      for (const [, name] of source.matchAll(/\bicon: '([a-z_]+)'/g)) used.add(name);
    }
    expect(used.size).toBeGreaterThan(40);
    expect([...used].filter((name) => !available.has(name))).toEqual([]);
  });

  it('serves every font file that the styles and the page ask for', () => {
    const wanted = ['src/fonts.css', 'src/index.html'].flatMap((file) =>
      [...readFileSync(join(root, file), 'utf8').matchAll(/\/fonts\/[\w-]+\.woff2/g)].map(([path]) => path));
    expect(new Set(wanted).size).toBe(4);
    expect(wanted.filter((path) => !existsSync(join(root, 'public', path)))).toEqual([]);
  });
});
