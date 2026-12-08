// The build runs this repo's own program checks first, so a broken program.json stops a Vercel deploy
// with the problems listed, instead of deploying a blank page.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('build', () => {
  it('checks program.json before every build', () => {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    expect(pkg.scripts.prebuild).toBe('vitest run src/config/thisProgram.test.tsx');
  });
});
