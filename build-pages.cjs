const { copyFileSync, cpSync, mkdirSync, rmSync, writeFileSync } = require('node:fs');
const { basename, join } = require('node:path');

const output = join(__dirname, 'dist');
const files = [
  'index.html',
  'styles.css',
  'app.js',
  'scene-content.js',
  'scene-layout.js',
  'portfolio-content.js',
  'record-content.js',
  'birthday-letter.js',
  'assets-embedded.js',
  'exterior.bundle.js',
  'interior-assets.js',
  'interior.bundle.js',
  'portfolio.bundle.css',
  'portfolio.bundle.js',
  'ASSETS.md',
  'BENCHO-LICENSE.txt',
  'MOTION-LICENSES.txt',
  'NOTO-MONGOLIAN-OFL.txt',
  'REACT-BITS-LICENSE.md',
  'REACT-LICENSE.txt',
  'THIRD-PARTY-R9.md',
  'THREE-LICENSE.txt',
];

rmSync(output, { recursive: true, force: true });
mkdirSync(output);
for (const file of files) {
  copyFileSync(join(__dirname, file), join(output, file));
}
cpSync(join(__dirname, 'assets'), join(output, 'assets'), {
  recursive: true,
  filter: (source) => !basename(source).startsWith('.'),
});
writeFileSync(join(output, '.nojekyll'), '');
console.log('GitHub Pages package ready in dist/');
