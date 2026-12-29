const $ = id => document.getElementById(id), mode = document.body.dataset.mode;
const say = (text, good) => { $('msg').textContent = text; $('msg').className = good ? 'good' : ''; };
async function call(path, body) {
  const json = !(body instanceof FormData);
  const r = await fetch('/admin/' + path, body === undefined ? {} : { method: 'POST', body: json ? JSON.stringify(body) : body, headers: json ? { 'content-type': 'application/json' } : {} });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error);
  return d;
}
if (mode === 'login') $('login').onsubmit = async e => {
  e.preventDefault(); say('');
  try { await call('login', { password: $('password').value }); location.reload(); } catch (x) { say(x.message); }
};
if (mode === 'app') {
  const form = $('notice'); let all = [], editing = null;
  const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const make = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
  function reset() {
    editing = null; form.reset(); $('date').value = today();
    $('heading').textContent = 'Add a notice'; $('save').textContent = 'Publish notice';
    $('cancel').hidden = $('kept').hidden = $('okrow').hidden = true; $('ok').required = false; $('kept').lastElementChild.replaceChildren();
  }
  function edit(n) {
    reset(); say(''); editing = n.id;
    $('title').value = n.title; $('date').value = n.date; $('type').value = n.type;
    $('heading').textContent = 'Edit notice'; $('save').textContent = 'Save changes'; $('cancel').hidden = false; $('kept').hidden = !n.files.length;
    for (const f of n.files) {
      const l = make('label', '', 'check'), c = document.createElement('input');
      c.type = 'checkbox'; c.name = 'keep'; c.value = f; c.checked = true;
      l.append(c, ' ' + f.split('/').pop()); $('kept').lastElementChild.append(l);
    }
    scrollTo(0, 0); $('title').focus();
  }
  async function remove(n) {
    if (!confirm(`Remove "${n.title}" from the website?`)) return;
    say('Removing the notice…', true);
    try { await call('delete', { id: n.id }); if (editing === n.id) reset(); await refresh(); say('Notice removed.', true); } catch (x) { say(x.message); }
  }
  function list() {
    const words = $('find').value.toLowerCase().split(/\s+/).filter(Boolean);
    const rows = all.filter(n => words.every(w => `${n.title} ${n.type} ${n.date}`.toLowerCase().includes(w)));
    $('list').replaceChildren(...rows.map(n => {
      const li = document.createElement('li'), a = make('button', 'Edit', 'plain'), b = make('button', 'Remove', 'plain');
      a.onclick = () => edit(n); b.onclick = () => remove(n);
      a.setAttribute('aria-label', `Edit ${n.title}`); b.setAttribute('aria-label', `Remove ${n.title}`);
      const files = n.files.length ? `${n.files.length} file${n.files.length > 1 ? 's' : ''}` : 'no file';
      const box = document.createElement('div'); box.append(make('strong', n.title), make('small', `${n.date}, ${n.type}, ${files}`));
      li.append(box, a, b); return li;
    }));
  }
  const refresh = async () => { all = await call('notices'); list(); };
  $('find').oninput = list; $('cancel').onclick = () => { reset(); say(''); };
  $('files').onchange = () => { const any = $('files').files.length > 0; $('okrow').hidden = !any; $('ok').required = any; if (!any) $('ok').checked = false; };
  $('out').onclick = async () => { try { await call('logout', {}); } finally { location.reload(); } };
  form.onsubmit = async e => {
    e.preventDefault(); $('save').disabled = true; say('Publishing…', true);
    const d = new FormData(form); if (editing) d.set('id', editing);
    try { const was = editing; await call('notices', d); reset(); await refresh(); say(was ? 'Changes saved.' : 'Notice published.', true); }
    catch (x) { say(x.message); } finally { $('save').disabled = false; }
  };
  reset(); refresh().catch(x => say(x.message));
}
