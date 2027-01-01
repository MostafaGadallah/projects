import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// A label with no htmlFor points at nothing: clicking it does not focus the
// field and a screen reader reads it as text sitting beside the input. This
// client's forms all had that, so the rule is checked over the source.

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) return walk(full);
    return full.endsWith('.tsx') ? [full] : [];
  });

const files = walk(join(process.cwd(), 'src'));

describe('form labels', () => {
  it('finds the pages it is meant to check', () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it('points every label at a field, or wraps it', () => {
    const offenders: string[] = [];

    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      for (const label of source.match(/<label[\s\S]*?<\/label>/g) ?? []) {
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
        if (!source.includes(`id="${match[1]}"`)) {
          dangling.push(`${file}: ${match[1]}`);
        }
      }
    }

    expect(dangling).toEqual([]);
  });
});
