// Prepares the site for Streamlit: `npm run streamlit` rebuilds dist/, then writes
// streamlit_site/ (same pages, relative links) and streamlit_data.json (the assistant's prompt).
// Commit both: Streamlit Community Cloud runs streamlit_app.py and has no Node.
import './build.mjs';
import { prompt } from './ask.mjs';
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url)), dist = join(root, 'dist'), out = join(root, 'streamlit_site');
const SKIP = ['.htaccess', 'robots.txt', 'sitemap.xml', 'staff.css', 'staff.js'];
rmSync(out, { recursive: true, force: true });
cpSync(dist, out, { recursive: true, filter: f => !SKIP.includes(relative(dist, f)) });
writeFileSync(join(out, 'streamlit.js'), readFileSync(join(root, 'streamlit-bridge.js')));

// Streamlit's frame has scrolling switched off, so the body scrolls instead and shows its own scroll bar.
// The chat button sits above Streamlit's own button in the same corner.
const SCROLL = '<style>@media screen{:root{--chat-gap:64px}html{height:100%;overflow:hidden}body{height:100%;overflow:hidden auto;scroll-padding-top:80px}}</style>';

let pages = 0;
(function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, e.name);
    if (e.isDirectory()) { walk(file); continue; }
    if (!e.name.endsWith('.html')) continue;
    const up = '../'.repeat(relative(out, dir).split(/[\\/]/).filter(Boolean).length) || './';
    // "/about/#gallery" becomes "../about/index.html#gallery"
    const local = u => up + u.slice(1).replace(/(^|\/)(?=#|$)/, '$1index.html');
    const html = readFileSync(file, 'utf8')
      .replace(/srcset="([^"]+)"/g, (_, s) => `srcset="${s.split(', ').map(local).join(', ').replaceAll('index.html', '')}"`)
      .replace(/\b(href|src)="(\/[^"]*)"/g, (_, a, u) => `${a}="${local(u)}"${u.startsWith('/docs/') ? ' target="_blank" rel="noopener"' : ''}`)
      .replace(/<a href="https?:[^"]*"/g, m => `${m} target="_blank" rel="noopener"`)
      .replace('</head>', `${SCROLL}\n<script src="${up}streamlit.js"></script>\n</head>`);
    writeFileSync(file, html);
    pages++;
  }
})(out);
mkdirSync(join(root, '.streamlit'), { recursive: true });
writeFileSync(join(root, 'streamlit_data.json'), JSON.stringify({ ...prompt(), notices: JSON.parse(readFileSync(join(root, 'content', 'notices.json'), 'utf8')) }));
console.log(`Prepared ${pages} pages for Streamlit in streamlit_site/`);
