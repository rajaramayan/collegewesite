const D = JSON.parse(document.getElementById('data').textContent);
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const tally = (list, key) => list.reduce((m, x) => m.set(key(x), (m.get(key(x)) || 0) + 1), new Map());
const desc = m => [...m].sort((a, b) => b[1] - a[1]);

// Each chart is a real table with a bar in it, so the numbers are readable without the bars.
function draw(box, rows, name, unit) {
  const max = Math.max(1, ...rows.map(r => r[1])), total = rows.reduce((s, r) => s + r[1], 0);
  const table = el('table', 'bars'), head = el('tr');
  table.append(el('caption', 'sr', `${unit} by ${name.toLowerCase()}`));
  head.className = 'sr';
  for (const h of [name, unit]) { const th = el('th', '', h); th.scope = 'col'; head.append(th); }
  table.append(head);
  for (const [label, n] of rows) {
    const tr = el('tr'), th = el('th', '', label), td = el('td'), track = el('span', 'track'), bar = el('i');
    th.scope = 'row';
    bar.style.width = `${n / max * 100}%`;
    track.append(bar); td.append(track, el('b', '', n));
    tr.append(th, td);
    if (n) { tr.tabIndex = 0; tr.append(el('td', 'tip', `${Math.round(n / total * 100)}% of ${total} ${unit.toLowerCase()}`)); }
    table.append(tr);
  }
  box.replaceChildren(table);
}
const pick = (year, type) => D.notices.filter(n => (year === 'all' || n.date.startsWith(year)) && (type === 'all' || n.type === type));
const VIEWS = {
  seats_by_program: () => [desc(new Map(D.programs.map(p => [p.code, p.seats]))), 'Program', 'Seats'],
  seats_by_level: () => { const m = new Map(); for (const p of D.programs) m.set(p.level, (m.get(p.level) || 0) + p.seats); return [desc(m), 'Level', 'Seats']; },
  notices_by_year: (y, t) => [[...tally(pick(y, t), n => n.date.slice(0, 4))].sort(), 'Year', 'Notices'],
  notices_by_month: (y, t) => { const m = tally(pick(y, t), n => +n.date.slice(5, 7) - 1); return [MONTHS.map((x, i) => [x, m.get(i) || 0]), 'Month', 'Notices']; },
  notices_by_type: (y, t) => [desc(tally(pick(y, t), n => n.type)), 'Type', 'Notices'],
};
const show = (box, view, year = 'all', type = 'all') => draw(box, ...VIEWS[view](year, type));

show($('c-program'), 'seats_by_program');
show($('c-level'), 'seats_by_level');
const year = $('year'), redraw = () => { show($('c-month'), 'notices_by_month', year.value); show($('c-type'), 'notices_by_type', year.value); $('n-count').textContent = `${pick(year.value, 'all').length} notices`; };
year.onchange = redraw; redraw();

// Two programs side by side.
const list = a => { const u = el('ul'); u.append(...a.map(t => el('li', '', t))); return u; };
const link = p => { const a = el('a', '', p.code); a.href = new URL(`programs/${p.slug}/index.html`, import.meta.url).href; return a; };
const ROWS = [['Full name', p => p.name], ['Level', p => p.level], ['Length', p => p.length], ['Seats a year', p => p.seats], ['Credits', p => p.credits], ['First-semester fee', p => p.fee ? `${p.fee} (2081/082)` : 'Ask the office'], ['Who can apply', p => list(p.eligibility)], ['Jobs it can lead to', p => p.careers ? list(p.careers) : 'Not listed']];
function compare() {
  const two = ['cmp-a', 'cmp-b'].map(id => D.programs.find(p => p.code === $(id).value)), t = el('table', 'cmp'), head = el('tr');
  t.append(el('caption', 'sr', `${two[0].code} and ${two[1].code} compared`));
  head.append(el('td'), ...two.map(p => { const h = el('th'); h.scope = 'col'; h.append(link(p)); return h; })); t.append(head);
  for (const [name, get] of ROWS) { const tr = el('tr'), h = el('th', '', name); h.scope = 'row'; tr.append(h, ...two.map(p => { const d = el('td'); d.append(get(p)); return d; })); t.append(tr); }
  $('cmp').replaceChildren(t);
}
$('cmp-a').onchange = $('cmp-b').onchange = compare; compare();

const form = $('ask'), q = $('question'), btn = $('send'), out = $('reply'), status = $('ask-status');
async function ask() {
  const question = q.value.trim();
  if (!question || btn.disabled) return;
  btn.disabled = true; out.hidden = true; status.textContent = 'Reading the data. This can take a few seconds.';
  try {
    const r = await fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question }) });
    const a = await r.json();
    if (!r.ok) { status.textContent = a.error; return; }
    status.textContent = '';
    $('answer').textContent = a.answer;
    const chart = $('reply-chart'), has = VIEWS[a.view] && VIEWS[a.view](a.year, a.type)[0].some(x => x[1]);
    chart.hidden = !has;
    if (has) {
      show($('c-reply'), a.view, a.year, a.type);
      const f = a.view.startsWith('notices') ? [a.type !== 'all' && a.type, a.year !== 'all' && a.year].filter(Boolean).join(', ') : '';
      $('reply-title').textContent = a.view.replaceAll('_', ' ').replace(/^./, c => c.toUpperCase()) + (f ? ` (${f})` : '');
    }
    out.hidden = false;
  } catch { status.textContent = 'The assistant could not be reached. Please try again.'; }
  finally { btn.disabled = false; }
}
form.onsubmit = e => { e.preventDefault(); ask(); };
for (const b of document.querySelectorAll('#examples button')) b.onclick = () => { q.value = b.textContent; ask(); };
fetch('/api/ask').then(r => r.json()).then(s => s.ready).catch(() => false).then(ready => {
  if (ready) return;
  status.textContent = 'The assistant is not connected yet. The rest of this page works without it.';
  for (const c of form.querySelectorAll('input,button')) c.disabled = true;
});
