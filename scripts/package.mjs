// Inline the Vite output so the offline edition can also run from file://.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const read = (path) => readFileSync('dist/' + path, 'utf8');
const asset = (path) =>
  'data:image/' +
  path.split('.').pop() +
  ';base64,' +
  readFileSync('dist/' + path).toString('base64');
let html = read('dev.html').replace(
  /<link[^>]*stylesheet[^>]*href="\/?([^"]+)"[^>]*>/,
  (_, path) => '<style>' + read(path) + '</style>',
);
const js = html.match(/<script[^>]*src="\/?([^"]+)"[^>]*><\/script>/);
if (!js) throw Error('No entry point');
html = html.replace(js[0], '');
const files = readdirSync('dist/assets').filter((f) => /\.(png|webp)$/.test(f));
const sources = Object.fromEntries(
  files.map((f) => ['/assets/' + f, asset('assets/' + f)]),
);
let code = read(js[1]).replaceAll('</script', '<\\/script');
for (const [path, data] of Object.entries(sources)) {
  html = html.replaceAll(path, () => data);
  code = code.replaceAll(path, () => data);
}
// 一覧(sexy_animal の server.py)は先頭 8KB から <title> を読むので、インライン化した style より前に出す
const title = html.match(/<title>[\s\S]*?<\/title>/);
if (title)
  html = html
    .replace(title[0], '')
    .replace('<html lang="ja">', '<html lang="ja">\n' + title[0]);
writeFileSync(
  'index.html',
  html + '<script type="module">' + code + '</script>',
);
