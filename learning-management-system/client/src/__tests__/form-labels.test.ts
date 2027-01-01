import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// A label with no htmlFor points at nothing: clicking it does not focus the
// field and a screen reader reads it as text sitting beside the input. Every
// form in this client had that, so the rule is checked over the source.

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) return walk(full);
    return full.endsWith('.tsx') ? [full] : [];
  });

const files = walk(join(process.cwd(), 'src'));

describe('form labels', () => {
  it('finds the pages it is meant to check', () => {
    expect(files.length).toBeGreaterThan(10);
  });

  it('points every label at a field, or wraps it', () => {
    const offenders: string[] = [];

    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      const labels = source.match(/<label[\s\S]*?<\/label>/g) ?? [];

      for (const label of labels) {
        const wrapsItsOwnInput = /<input|<select|<textarea/.test(label);
        if (!wrapsItsOwnInput && !/htmlFor=/.test(label)) {
          offenders.push(`${file}: ${label.slice(0, 60).replace(/\s+/g, ' ')}`);
        }
      }
    }

    expect(offenders).toEqual([]);
  });

  it('only names ids that exist in the same file', () => {
    const dangling: string[] = [];

    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      for (const match of source.matchAll(/htmlFor="([^"]+)"/g)) {
        const id = match[1];
        if (!source.includes(`id="${id}"`)) {
          dangling.push(`${file}: ${id}`);
        }
      }
    }

    expect(dangling).toEqual([]);
  });
});

describe('icon buttons', () => {
  it('gives every button that is only an icon a name', () => {
    // A button whose whole body is an icon is announced as "button": the icon
    // carries no text a screen reader can read.
    const offenders: string[] = [];

    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      for (const match of source.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)) {
        const block = match[0];
        const inner = match[1];
        if (/aria-label|title=/.test(block)) continue;
        const withoutIcons = inner
          .replace(/<[A-Z][^>]*\/>/g, '')
          .replace(/<[A-Z][^>]*>[\s\S]*?<\/[A-Z][^>]*>/g, '')
          .trim();
        if (withoutIcons === '' && inner.includes('<')) {
          offenders.push(`${file}: ${block.slice(0, 60).replace(/\s+/g, ' ')}`);
        }
      }
    }

    expect(offenders).toEqual([]);
  });
});
