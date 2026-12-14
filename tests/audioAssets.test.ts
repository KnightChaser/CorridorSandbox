import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { clips } from '../src/engine/audio/routing';

describe('Task 19 — Local audio asset manifest', () => {
  it('verifies every clip in routing.ts exists as a valid non-empty Ogg Vorbis file', () => {
    const names = Object.values(clips).flat();
    expect(names).toHaveLength(19);

    for (const name of names) {
      const filePath = join(process.cwd(), 'public', 'audio', `${name}.ogg`);
      const stat = statSync(filePath);
      expect(stat.size).toBeGreaterThan(0);

      const header = readFileSync(filePath).subarray(0, 4).toString('ascii');
      expect(header).toBe('OggS');
    }
  });
});
