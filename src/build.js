// Joins the files in this folder into the finished page.
//   node src/build.js            writes index.html (the live game)
//   node src/build.js --offline  also writes heavyweight-checkmate-offline.html (one file, no internet needed)
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const code = ['engine.js', 'manifest.js', 'rig.js', 'director.js', 'game.js']
  .map(f => read(f).replace(/^if\s*\(typeof module.*$/gm, '')).join('\n');
const page = three => read('template.html').replace('<!--THREE-->', () => three).replace('/*CODE*/', () => code);
fs.writeFileSync(path.join(root, 'index.html'),
  page('<script src="three.min.js"></script>').replace('</body>', '<script src="/visits.js" async></script>\n</body>'));
if (process.argv.includes('--offline'))
  fs.writeFileSync(path.join(root, 'heavyweight-checkmate-offline.html'),
    page('<script>' + fs.readFileSync(path.join(root, 'three.min.js'), 'utf8') + '</script>'));
