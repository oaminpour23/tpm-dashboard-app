// Keeps node_modules out of iCloud Drive sync (the Desktop is synced).
// npm replaces a symlinked node_modules with a real folder on every install, so after
// each install this moves the real folder to node_modules.nosync (iCloud skips *.nosync)
// and puts a node_modules symlink in its place.
import { lstatSync, renameSync, rmSync, symlinkSync } from 'node:fs';

const isRealDir = (p) => { try { const s = lstatSync(p); return s.isDirectory() && !s.isSymbolicLink(); } catch { return false; } };

// Only on a Mac outside CI; Vercel's build machines keep the normal layout.
if (process.platform === 'darwin' && !process.env.CI && !process.env.VERCEL && isRealDir('node_modules')) {
  rmSync('node_modules.nosync', { recursive: true, force: true }); // stale copy from the previous install
  renameSync('node_modules', 'node_modules.nosync');
  symlinkSync('node_modules.nosync', 'node_modules');
  console.log('node_modules moved to node_modules.nosync (kept out of iCloud sync)');
}
