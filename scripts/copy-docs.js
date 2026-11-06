const fs = require('fs');
const path = require('path');

// `public/docs` is the authoritative docs corpus in this repo and the source of
// the support bot's retrieval knowledge. The old sibling copies
// (`../documentations`, `../../documentations`, `../rayu/documentations`) are
// stale and use a different numbering, so copying them back would silently
// overwrite the live docs. Never do that again.

const docsDir = path.join(__dirname, '../public/docs');

if (!fs.existsSync(docsDir)) {
  fs.mkdirSync(docsDir, { recursive: true });
}

// Optional local convenience only. CI updates the committed changelog through
// .github/workflows/changelog-sync.yml, which commits directly to main.
const cliChangelog = path.join(__dirname, '../../rayu-cli/rayu/CHANGELOG.md');
if (process.env.SYNC_CHANGELOG === '1' && fs.existsSync(cliChangelog)) {
  fs.copyFileSync(cliChangelog, path.join(docsDir, 'CHANGELOG.md'));
  console.log('Refreshed public/docs/CHANGELOG.md from rayu-cli.');
} else {
  console.log('public/docs is authoritative; nothing copied.');
}

console.log('Docs copy task complete.');
