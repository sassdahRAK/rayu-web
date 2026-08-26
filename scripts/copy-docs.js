const fs = require('fs');
const path = require('path');

const possibleDocDirs = [
  path.join(__dirname, '../documentations'),
  path.join(__dirname, '../../documentations'),
  path.join(__dirname, '../public/docs'),
];

const srcDocsDir = possibleDocDirs.find(d => fs.existsSync(d));
const srcChangelog = [
  path.join(__dirname, '../CHANGELOG.md'),
  path.join(__dirname, '../../rayu/CHANGELOG.md'),
].find(f => fs.existsSync(f));

const destDocsDir = path.join(__dirname, '../public/docs');

if (!fs.existsSync(destDocsDir)) {
  fs.mkdirSync(destDocsDir, { recursive: true });
}

if (srcDocsDir && srcDocsDir !== destDocsDir) {
  const files = fs.readdirSync(srcDocsDir);
  let count = 0;
  files.forEach(file => {
    if (file.endsWith('.md')) {
      const srcFile = path.join(srcDocsDir, file);
      const destFile = path.join(destDocsDir, file);
      fs.copyFileSync(srcFile, destFile);
      count++;
    }
  });
  console.log(`Copied ${count} markdown files to public/docs`);
}

if (srcChangelog) {
  const destChangelog = path.join(destDocsDir, 'CHANGELOG.md');
  fs.copyFileSync(srcChangelog, destChangelog);
  console.log('Copied CHANGELOG.md to public/docs');
}

console.log('Docs copy task complete.');
