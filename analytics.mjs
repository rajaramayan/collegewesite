// Every number on the Insights page and in the assistant's data comes from here.
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const count = (list, key) => list.reduce((m, x) => (m[key(x)] = (m[key(x)] || 0) + 1, m), {});
const sorted = o => Object.entries(o).sort((a, b) => b[1] - a[1]);

export function analyse(programs, notices) {
  const levels = {};
  for (const p of programs) levels[p.level] = (levels[p.level] || 0) + p.seats;
  const month = count(notices, n => MONTHS[+n.date.slice(5, 7) - 1]);
  return {
    totalSeats: programs.reduce((s, p) => s + p.seats, 0),
    seats_by_program: programs.map(p => [p.code, p.seats]).sort((a, b) => b[1] - a[1]),
    seats_by_level: sorted(levels),
    totalNotices: notices.length,
    notices_by_year: Object.entries(count(notices, n => n.date.slice(0, 4))).sort(),
    notices_by_month: MONTHS.map(m => [m, month[m] || 0]),
    notices_by_type: sorted(count(notices, n => n.type)),
    notices_by_year_and_type: Object.entries(count(notices, n => n.date.slice(0, 4) + ' ' + n.type)).sort(),
  };
}

/* When entrance notices and results came out, by level. Only notices whose title names a program count. */
const LEVEL = [['Master', /\bm\.?\s?c\.?\s?a\b|\bm\.?\s?i\.?\s?t\b|\bmaster/i], ['First', /\bb\.?\s?c\.?\s?a\b|\bb\.?\s?i\.?\s?t\b|\bb\.?\s?tech|\bbachelor|\bp\.?\s?g\.?\s?d|diploma/i]];
export function calendar(notices) {
  const levels = { First: {}, Master: {} };
  let unnamed = 0;
  for (const n of notices) {
    const kind = n.type === 'Admission' || n.type === 'Entrance' ? 'call' : n.type === 'Result' && /entrance|scholarship/i.test(n.title) ? 'result' : null;
    if (!kind) continue;
    const of = LEVEL.filter(([, r]) => r.test(n.title)).map(([l]) => l);
    if (!of.length) unnamed++;
    for (const l of of) ((levels[l][n.date.slice(0, 4)] ??= {})[+n.date.slice(5, 7) - 1] ??= { call: [], result: [] })[kind].push(n);
  }
  // Months with a mark of this kind in two years or more, with those years.
  const repeats = (l, kind) => MONTHS.map((m, i) => [m, Object.keys(levels[l]).filter(y => levels[l][y][i]?.[kind].length).sort()]).filter(([, y]) => y.length > 1);
  return { levels, unnamed, repeats };
}
