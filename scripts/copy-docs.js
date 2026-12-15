const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

// `public/docs` holds the committed public documentation corpus synced from
// `https://github.com/Rayu-Code/RayuCode-Docs` (via `scripts/sync-public-docs.mjs`
// and `.github/workflows/docs-sync.yml`). Offline builds (`npm run build` / CI)
// stay deterministic by reading the committed files and regenerating only the
// gitignored search index. Opt into live syncing locally via `SYNC_LOCAL_DOCS=1`
// or `SYNC_REMOTE_DOCS=1`.

const rootDir = path.join(__dirname, '..');
const docsDir = path.join(rootDir, 'public/docs');

if (!fs.existsSync(docsDir)) {
  fs.mkdirSync(docsDir, { recursive: true });
}

if (process.env.SYNC_REMOTE_DOCS === '1' || process.env.SYNC_LOCAL_DOCS === '1') {
  const args = [path.join(__dirname, 'sync-public-docs.mjs'), '--skip-index'];
  if (process.env.SYNC_LOCAL_DOCS === '1') args.push('--local');
  execFileSync(process.execPath, args, {
    cwd: rootDir,
    stdio: 'inherit',
  });
} else {
  const localChangelog = path.join(rootDir, '../RayuCode-Docs/CHANGELOG.md');
  if (process.env.SYNC_CHANGELOG === '1' && fs.existsSync(localChangelog)) {
    fs.copyFileSync(localChangelog, path.join(docsDir, 'CHANGELOG.md'));
    console.log('Refreshed public/docs/CHANGELOG.md from ../RayuCode-Docs.');
  } else {
    console.log('public/docs is authoritative; nothing copied.');
  }
}

console.log('Docs copy task complete.');

// The docs search index is a build artifact, not a source file: it is derived
// from the markdown that was just validated above. Regenerating it here means
// `dev` and `build` can never serve an index older than the corpus.
try {
  const out = execFileSync(process.execPath, [path.join(__dirname, 'build-search-index.mjs')], {
    cwd: rootDir,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  process.stdout.write(out);
} catch (err) {
  // A stale/missing index only disables search, so fail loudly but do not block dev.
  console.error('Could not build the docs search index:', err.message);
}
