// Staff page at /admin/ for adding, editing and removing notices.
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { clientIp, readBody, sameOrigin } from './request.mjs';
import { reload } from './ask.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const LIST = join(root, 'content', 'notices.json'), DOCS = join(root, 'static', 'docs');
const TYPES = ['Result', 'Entrance', 'Admission', 'Exam routine', 'News'];
const MAX_UPLOAD = 20 * 1024 * 1024, HOURS_8 = 8 * 3600_000, LOCK = 15 * 60_000;
const run = promisify(execFile);

class Problem extends Error {}
const load = () => JSON.parse(readFileSync(LIST, 'utf8'));
const idOf = n => createHash('sha256').update(JSON.stringify(n)).digest('hex').slice(0, 20);

/* Sign-in */
const sessions = new Map(), fails = new Map();
const digest = t => createHash('sha256').update(t).digest('hex');
const token = req => /(?:^|;\s*)pusat_staff=([\w-]+)/.exec(req.headers.cookie || '')?.[1];
function signedIn(req) {
  const t = token(req), until = t && sessions.get(digest(t));
  return Boolean(until && until > Date.now());
}
const cookie = (req, value, age) => {
  const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(req.headers.host || '');
  return `pusat_staff=${value}; Path=/admin; HttpOnly; SameSite=Strict; Max-Age=${age}${local ? '' : '; Secure'}`;
};
function checkPassword(password) {
  const [salt, hash] = (process.env.ADMIN_PASSWORD_HASH || '').split('.');
  if (!hash || typeof password !== 'string' || password.length > 200) return false;
  const want = Buffer.from(hash, 'hex'), got = scryptSync(password, Buffer.from(salt, 'hex'), 32);
  return want.length === got.length && timingSafeEqual(want, got);
}

/* Files: the type comes from the file's own first bytes, and the server picks the name */
function kind(b) {
  if (b.subarray(0, 5).toString('latin1') === '%PDF-') return 'pdf';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  return null;
}
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50).replace(/-+$/, '') || 'notice';
// A file still named by another notice or page stays public; otherwise it moves to removed/, which is never served.
function retire(files, list) {
  const pages = ['content/site.json', 'content/programs.json', 'build.mjs'].map(f => readFileSync(join(root, f), 'utf8')).join('') + JSON.stringify(list);
  for (const f of files) {
    const name = /^\/docs\/([\w.-]+)$/.exec(f)?.[1];
    if (!name || pages.includes(f) || !existsSync(join(DOCS, name))) continue;
    mkdirSync(join(root, 'removed'), { recursive: true });
    renameSync(join(DOCS, name), join(root, 'removed', `${Date.now()}-${name}`));
  }
}
const store = list => {
  writeFileSync(LIST + '.tmp', JSON.stringify(list, null, 1));
  renameSync(LIST + '.tmp', LIST);
};
async function publish(list) {
  const before = readFileSync(LIST);
  store(list);
  try { await run(process.execPath, ['build.mjs'], { cwd: root, timeout: 60_000 }); }
  catch (e) {
    writeFileSync(LIST, before);
    await run(process.execPath, ['build.mjs'], { cwd: root, timeout: 60_000 }).catch(() => {});
    console.error('admin: build failed:', e.message);
    throw new Problem('The site could not be rebuilt, so nothing was changed.');
  }
  reload();
}

async function save(req) {
  const raw = await readBody(req, MAX_UPLOAD);
  let form;
  try { form = await new Request('http://x/', { method: 'POST', headers: { 'content-type': req.headers['content-type'] }, body: raw }).formData(); }
  catch { throw new Problem('The form could not be read.'); }
  const text = k => String(form.get(k) ?? '').trim();
  const title = text('title').replace(/\s+/g, ' '), date = text('date'), type = text('type'), id = text('id');
  if (!title || title.length > 200) throw new Problem('Enter a title of up to 200 characters.');
  const d = new Date(date + 'T00:00:00Z');
  if (!/^20\d\d-\d\d-\d\d$/.test(date) || Number.isNaN(+d) || d.toISOString().slice(0, 10) !== date) throw new Problem('Enter a valid date.');
  if (!TYPES.includes(type)) throw new Problem('Choose a type.');

  const list = load(), at = id ? list.findIndex(n => idOf(n) === id) : -1;
  if (id && at < 0) throw new Problem('Someone else changed that notice. Reload the page and try again.');
  const old = at < 0 ? [] : list[at].files, keep = form.getAll('keep').filter(f => old.includes(f));

  const added = [];
  for (const f of form.getAll('files')) {
    if (typeof f === 'string' || !f.size) continue;
    const bytes = Buffer.from(await f.arrayBuffer()), ext = kind(bytes);
    if (!ext) throw new Problem(`"${f.name.slice(0, 80)}" is not a PDF, JPG or PNG file.`);
    added.push({ name: `${date}-${slug(title)}-${randomBytes(3).toString('hex')}.${ext}`, bytes });
  }
  if (keep.length + added.length > 10) throw new Problem('A notice can have up to 10 files.');
  const notice = { date, type, title, files: [...keep, ...added.map(a => '/docs/' + a.name)] };
  if (at < 0) list.unshift(notice); else list[at] = notice;
  mkdirSync(DOCS, { recursive: true });
  for (const a of added) writeFileSync(join(DOCS, a.name), a.bytes, { flag: 'wx' });
  try {
    await publish(list);
  } catch (e) { for (const a of added) unlinkSync(join(DOCS, a.name)); throw e; }
  await dropFiles(old.filter(f => !keep.includes(f)), list);
}
async function remove(req) {
  const { id } = JSON.parse(await readBody(req, 4096)), list = load(), at = list.findIndex(n => idOf(n) === id);
  if (at < 0) throw new Problem('That notice has already changed. Reload the page and try again.');
  const [gone] = list.splice(at, 1);
  await publish(list);
  await dropFiles(gone.files, list);
}
async function dropFiles(files, list) {
  if (!files.length) return;
  retire(files, list);
  await publish(list); // rebuild so removed files leave dist/ too
}

let queue = Promise.resolve(); // one change at a time
const inTurn = job => { const p = queue.then(job); queue = p.catch(() => {}); return p; };

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const shell = (title, main, mode) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} | PUSAT staff</title><link rel="icon" href="/img/seal.png"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Mukta:wght@400;600;800&display=swap"><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/staff.css"></head><body data-mode="${mode}"><header><div class="wrap"><a class="brand" href="/"><img src="/img/seal.png" width="48" height="48" alt=""><span><strong>PUSAT</strong><small>Staff</small></span></a>${mode === 'app' ? '<button id="out" class="plain">Sign out</button>' : ''}</div></header><main class="band"><div class="wrap">${main}</div></main><script type="module" src="/staff.js"></script></body></html>`;
const setup = () => shell('Set up', '<h1>Staff page is not set up</h1><p>On the computer that runs this site, run <code>node set-password.mjs</code>, then restart the server.</p>', 'setup');
const login = () => shell('Sign in', '<form id="login" class="narrow"><h1>Staff sign in</h1><label for="password">Password</label><input id="password" type="password" autocomplete="current-password" required><p id="msg" role="alert"></p><button class="btn">Sign in</button></form>', 'login');
const app = () => shell('Notices', `<div class="split"><form id="notice"><h1 id="heading">Add a notice</h1>
<label for="title">Title</label><input id="title" name="title" maxlength="200" required>
<div class="pair"><div><label for="date">Date (A.D.)</label><input id="date" name="date" type="date" required></div><div><label for="type">Type</label><select id="type" name="type" required><option value="">Choose</option>${TYPES.map(t => `<option>${esc(t)}</option>`).join('')}</select></div></div>
<fieldset id="kept" hidden><legend>Files already attached. Untick to remove.</legend><div></div></fieldset>
<label for="files">Attach files (PDF, JPG or PNG, 20 MB in total)</label><input id="files" name="files" type="file" multiple accept=".pdf,.jpg,.jpeg,.png">
<label class="check" id="okrow" hidden><input id="ok" type="checkbox"> The school has approved making these files public, including any student names</label>
<p id="msg" role="alert"></p><p class="acts"><button class="btn" id="save">Publish notice</button><button type="button" class="plain" id="cancel" hidden>Cancel editing</button></p></form>
<section><h2>Published notices</h2><label for="find">Search</label><input id="find" type="search" autocomplete="off"><ul id="list" class="staff"></ul></section></div>`, 'app');

export async function handleAdmin(req, res, path) {
  const head = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'x-frame-options': 'DENY', 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin' };
  const html = s => res.writeHead(200, { ...head, 'content-type': 'text/html; charset=utf-8' }).end(s);
  const send = (code, data, extra = {}) => res.writeHead(code, { ...head, ...extra, 'content-type': 'application/json' }).end(JSON.stringify(data));
  const ready = Boolean(process.env.ADMIN_PASSWORD_HASH), route = `${req.method} ${path}`;

  if (route === 'GET /admin') return res.writeHead(302, { ...head, location: '/admin/' }).end();
  if (route === 'GET /admin/') return html(!ready ? setup() : signedIn(req) ? app() : login());
  if (!ready) return send(503, { error: 'The staff page is not set up.' });
  if (req.method === 'POST' && !sameOrigin(req)) return send(403, { error: 'Please use the PUSAT staff page.' });

  try {
    if (route === 'POST /admin/login') {
      const ip = clientIp(req), now = Date.now();
      for (const [k, v] of fails) if (now - v.at > LOCK) fails.delete(k);
      const f = fails.get(ip) || { n: 0 };
      if (f.n >= 5) return send(429, { error: 'Too many wrong passwords. Try again in 15 minutes.' });
      fails.set(ip, { n: f.n + 1, at: now }); // counted first, so parallel guesses do not slip through
      const { password } = JSON.parse(await readBody(req, 4096));
      if (!checkPassword(password)) return send(401, { error: 'That password is not right.' });
      fails.delete(ip);
      for (const [k, until] of sessions) if (until < now) sessions.delete(k);
      const t = randomBytes(32).toString('base64url');
      sessions.set(digest(t), now + HOURS_8);
      return send(200, { ok: true }, { 'set-cookie': cookie(req, t, HOURS_8 / 1000) });
    }
    if (!signedIn(req)) return send(401, { error: 'You have been signed out. Reload the page and sign in.' });
    if (route === 'POST /admin/logout') {
      sessions.delete(digest(token(req)));
      return send(200, { ok: true }, { 'set-cookie': cookie(req, '', 0) });
    }
    if (route === 'GET /admin/notices') return send(200, load().sort((a, b) => b.date.localeCompare(a.date)).map(n => ({ ...n, id: idOf(n) })));
    if (route === 'POST /admin/notices') { await inTurn(() => save(req)); return send(200, { ok: true }); }
    if (route === 'POST /admin/delete') { await inTurn(() => remove(req)); return send(200, { ok: true }); }
    return send(404, { error: 'Not found.' });
  } catch (e) {
    if (e instanceof RangeError) return send(413, { error: 'Those files are too large. The limit is 20 MB in total.' });
    if (e instanceof Problem) return send(400, { error: e.message });
    if (e instanceof SyntaxError) return send(400, { error: 'That request could not be read.' });
    console.error('admin:', e);
    return send(500, { error: 'Something went wrong. Check the notice list before trying again.' });
  }
}
