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
