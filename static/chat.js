// The chat button on every page. It matches words against the site's own data (chat-data.js, written by
// build.mjs) and shows what it finds. There is no AI and no key, and typed questions are not sent anywhere.
// Spoken questions use the browser's own speech service, which sends the sound to the browser's maker.

/* Understanding the question */
const PROGRAMS = [
  ['pgdca-it', /\bpgdca\b|पिजिडिसिए|पीजीडीसीए/], ['pgd-ai', /\bpgd ?ai\b|diploma.*(\bai\b|artificial)|(\bai\b|artificial).*diploma/], ['pgd-cs', /\bpgd ?cs\b|cyber/],
  ['btech-ai', /\bb ?tech\b|बिटेक|बीटेक|bachelor.*(\bai\b|artificial)|(\bai\b|artificial).*bachelor/],
  ['bca-it', /\bbca\b|बिसिए|बीसीए|बिसीए/], ['bit', /\bbit\b|बिआईटी|बीआईटी|बिआइटी/], ['mca-it', /\bmca\b|एमसिए|एमसीए/], ['mit', /\bmit\b|एमआईटी|एमआइटी/],
];
const LEVELS = [['Postgraduate diploma', /\bpgd\b|post ?graduate|diplomas?\b/], ['Bachelor', /\bbachelors?\b|\bundergraduate\b|स्नातक(?!ोत्तर)/], ['Master', /\bmasters?\b|स्नातकोत्तर/]];
const ORDINALS = [/\b(1|1st|first|i|one)\b|पहिलो|पहला|पहले|प्रथम|फर्स्ट/, /\b(2|2nd|second|ii|two)\b|दोस्रो|दूसरा|दूसरे|द्वितीय|सेकंड/, /\b(3|3rd|third|iii|three)\b|तेस्रो|तीसरा|तीसरे|तृतीय|थर्ड/, /\b(4|4th|fourth|iv|four)\b|चौथो|चौथा|चौथे|चतुर्थ/, /\b(5|5th|fifth|v|five)\b|पाँचौ|पाँचवें|पांचवें|पांचवा|पञ्चम/, /\b(6|6th|sixth|vi|six)\b|छैटौ|छठौ|छठा|छठे/, /\b(7|7th|seventh|vii|seven)\b|सातौ|सातव/, /\b(8|8th|eighth|viii|eight)\b|आठौ|आठव/];
const ASK = {
  seats: /\b(seats?|quota|capacity|intake size)\b|सिट|सीट/,
  eligibility: /\b(eligib\w*|qualif\w*|require\w*|criteria|minimum|gpa|cgpa|percent\w*|who can|can i (apply|join|study)|yogyata)\b|योग्यता|एलिजिबिलिटी|कौन .*सकत/,
  length: /\b(how long|duration|length|how many (years|semesters)|barsa)\b|अवधि|कति वर्ष|कितने (साल|वर्ष)/,
  careers: /\b(careers?|jobs?|scope|future|salary)\b|रोजगार|जागिर|नौकरी|करियर/,
  fee: /\b(fees?|cost|price|tuition|shulka|sulka)\b|शुल्क|(^| )(फि|फी|फीस)( |$)/,
  syllabus: /\b(syllabus|syllabi|courses?|subjects?|semesters?|sem|curriculum|credits?|pathyakram)\b|पाठ्यक्रम|विषय|सेमेस्टर|सिलेबस|सब्जेक्ट/,
  routine: /\b(routines?|exam (dates?|schedules?|timetable)|timetable)\b|रुटिन|रूटीन|तालिका/,
  result: /\b(results?|merit list|natija)\b|नतिजा|नतीजा|रिजल्ट|परिणाम/,
  notice: /\b(notices?|news|announcements?|holidays?|suchana|latest)\b|सूचना|बिदा|छुट्टी|नोटिस/,
  entrance: /\b(entrance|exam)\b|परीक्षा|एंट्रेंस|इन्ट्रान्स/,
  apply: /\b(apply|application|admissions?|enrol\w*|join|form|deadline|last date|bharna)\b|भर्ना|आवेदन|फारम|फाराम|फॉर्म|एडमिशन|एड्मिसन|दाखिला|प्रवेश/,
  phone: /\b(phones?|call|mobile|telephone|numbers?|contact)\b|फोन|सम्पर्क|संपर्क/,
  email: /\b(e ?mail|mail)\b|इमेल|ईमेल/,
  address: /\b(address|where|location|located|map|kaha|directions?)\b|ठेगाना|कहाँ|कहां|(^| )पता( |$)/,
  hours: /\b(hours|timing|open(ing)?|close[sd]?|office time)\b|समय/,
  director: /\b(director|principal|head of|campus chief)\b|निर्देशक|निदेशक|डायरेक्टर|प्रमुख/,
  chart: /\b(charts?|graphs?(?! theory)|plot|diagram|visually|visual|visuali[sz]e|(?<!data )visuali[sz]ations?|(?:chat|chats|cart|carts|graft) (?:by|of|for)|(?:show|draw|see|display)(?: me)?(?: the| a)? (?:chat|cart|graft)|(?<!data )analytics|compare|comparison)\b|चार्ट|ग्राफ/,
  programs: /\b(programs?|programmes?|degrees?|faculties|what can i study|courses? (do you )?offer\w*|offer\w*)\b|कार्यक्रम|प्रोग्राम|कोर्स/,
};
const STOP = new Set('a an the of in on for to is are was do does did i my me we you your it its this that and or at from with by about please tell show give list what which who when where how many much can could have has there any all pusat college school want know need find get see be will if not no yes ma ko ka ki cha chha kati'.split(' '));
const LETTERS = [[/\bb c a\b|बी ?सी ?ए(?!\p{L})|बि ?सि ?ए(?!\p{L})/gu, ' bca '], [/\bb i ?t\b|बी ?आ[ईइ] ?टी|बि ?आ[ईइ] ?टी/g, ' bit '], [/\bm c a\b|एम ?सी ?ए(?!\p{L})|एम ?सि ?ए(?!\p{L})/gu, ' mca '], [/\bm i ?t\b|एम ?आ[ईइ] ?टी/g, ' mit '], [/\bp ?g ?d ?c ?a\b|पी ?जी ?डी ?सी ?ए/g, ' pgdca '], [/\bb tech\b|बी ?टेक|बि ?टेक/g, ' btech '], [/साइबर/g, ' cyber '], [/आर्टिफिशियल|एआई/g, ' ai ']];
const clean = s => LETTERS.reduce((t, [a, b]) => t.replace(a, b), plain(s)).replace(/\s+/g, ' ').trim();
const plain = s => s.normalize('NFC').replace(/\u095e|\u092b\u093c/g, 'फ').toLowerCase().replace(/[०-९]/g, d => '०१२३४५६७८९'.indexOf(d)).replace(/b\.\s?tech/g, 'btech').replace(/(?<=\b[a-z])\.(?=[a-z]\b)/g, '').replace(/[-–/]/g, ' ').replace(/[^\p{L}\p{M}\p{N}+ ]/gu, ' ').replace(/\s+/g, ' ').trim();
const words = s => clean(s).split(' ').filter(w => (w.length > 1 || w === 'c') && !STOP.has(w));
const same = (a, b) => a === b || (a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a)));

const DAY = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SEM = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];

// Hindi and Nepali share an alphabet. The short Nepali answers are only for questions that are not clearly Hindi.
const HINDI = /(^| )(है|हैं|क्या|कितन\p{M}*|कैसे|कब|की|के|में|कौन|बताइए|बताओ|चाहिए)( |$)/u;

/** Answers from `data` only. `seen` remembers the last program, so "and the fee?" works. */
export function reply(question, data, seen = {}) {
  const q = clean(question), ne = /[\u0900-\u097f]/.test(question) && !HINDI.test(q), site = data.site;
  const is = Object.fromEntries(Object.entries(ASK).map(([k, r]) => [k, r.test(q)]));
  const w = words(question);
  const office = { t: `Call ${site.phones[0]}`, h: site.tel }, write = { t: site.email, h: 'mailto:' + site.email };
  const say = (text, more = {}) => ({ text, ...more });
  if (!w.length && !/\d/.test(q) && !Object.values(is).some(Boolean)) return say('Please type a question about PUSAT, such as "How many seats are in BIT?"', { chips: data.examples });

  let found = PROGRAMS.filter(([, r]) => r.test(q)).map(([s]) => s);
  if (found.includes('pgd-ai') && !/bachelor|btech/.test(q)) found = found.filter(s => s !== 'btech-ai');
  const level = !found.length && LEVELS.find(([, r]) => r.test(q))?.[0];
  if (!found.length && !level && /\b(ai|artificial intelligence)\b/.test(q)) found = ['btech-ai', 'pgd-ai'];
  const about = is.seats || is.eligibility || is.length || is.careers || is.fee || is.syllabus;
  if (!found.length && !level && about && seen.program && (w.length <= 3 || /\b(it|its|that|this)\b/.test(q))) found = [seen.program];
  if (found.length === 1) seen.program = found[0];
  const list = data.programs.filter(p => found.length ? found.includes(p.slug) : !level || p.level === level);
  const one = list.length === 1 && list[0], named = found.length > 0 || Boolean(level);
  const pages = ps => ps.map(p => ({ t: p.code, h: `/programs/${p.slug}/` }));

  /* Small talk */
  if (/^(hi|hello|hey|namaste|namaskar|good (morning|afternoon|evening)|नमस्ते|नमस्कार)\b/.test(q) || /^(नमस्ते|नमस्कार)/.test(q)) if (w.length <= 3 && !about) return say(ne ? 'नमस्ते! PUSAT का कार्यक्रम, सिट, भर्ना वा सूचनाबारे सोध्नुहोस्।' : 'Hello! Ask me about programs, seats, syllabus, admissions or notices.', { chips: data.examples });
  if (/\b(thanks?|thank you|dhanyabad)\b|धन्यवाद/.test(q) && w.length <= 3) return say(ne ? 'स्वागत छ!' : 'You are welcome!');
  if (/\b(who|what) are you\b|\b(robot|chat ?bot|human)\b.*\byou\b|\bare you\b/.test(q)) return say('I am an automatic helper, not a person. I find answers in the information published on this website.', { chips: data.examples });

  /* Charts. The numbers are counted here from the same data as the pages. */
  const tally = f => [...data.notices.reduce((m, n) => m.set(f(n), (m.get(f(n)) || 0) + 1), new Map())];
  const seatRows = ps => ps.map(p => [p.code, p.seats]).sort((a, b) => b[1] - a[1]);
  const seatChart = ps => ({ title: 'Seats a year', label: 'Program', rows: seatRows(ps) });
  const insights = { t: 'More charts', h: '/insights/' };
  if (is.chart && !is.syllabus) {
    if (is.notice || is.result) {
      const [rows, by] = /\bmonth/.test(q) ? [MONTHS.map((m, i) => [m, data.notices.filter(n => +n.date.slice(5, 7) === i + 1).length]), 'month'] : /\byear/.test(q) ? [tally(n => n.date.slice(0, 4)).sort(), 'year'] : [tally(n => n.type).sort((a, b) => b[1] - a[1]), 'type'];
      const top = [...rows].sort((a, b) => b[1] - a[1])[0];
      return say(`${data.notices.length} notices by ${by}. The most, ${top[1]}, are ${by === 'month' ? 'in' : by === 'year' ? 'from' : 'of type'} ${top[0]}.`, { chart: { title: `Notices by ${by}`, label: by, rows }, links: [insights] });
    }
    if (/\blevels?\b/.test(q)) {
      const rows = LEVELS.map(([l]) => [l, data.programs.filter(p => p.level === l).reduce((n, p) => n + p.seats, 0)]).sort((a, b) => b[1] - a[1]);
      return say(`Of ${rows.reduce((n, r) => n + r[1], 0)} seats a year, ${rows[0][1]} are at ${rows[0][0].toLowerCase()} level.`, { chart: { title: 'Seats by level', label: 'Level', rows }, links: [insights] });
    }
    const rows = seatRows(list), most = rows.filter(r => r[1] === rows[0][1]).map(r => r[0]).join(' and ');
    if (rows.length > 1) return say(`${named ? 'These' : 'PUSAT offers'} ${rows.length} programs${named ? ' have' : ', with'} ${rows.reduce((n, r) => n + r[1], 0)} seats a year. ${rows.every(r => r[1] === rows[0][1]) ? 'Each has the same number.' : `${most} ${most.includes(' and ') ? 'have' : 'has'} the most, ${rows[0][1]}${most.includes(' and ') ? ' each' : ''}.`}`, { chart: seatChart(list), links: [{ t: 'Programs', h: '/programs/' }, insights] });
  }

  /* Notices. Results are only ever linked, never read out. */
  const noticeList = (type, extra = []) => {
    const skip = new Set(['result', 'results', 'routine', 'routines', 'notice', 'notices', 'news', 'latest', 'new', 'recent', 'last', 'today', 'exam', 'schedule', 'announcement', 'suchana', 'natija', 'date', 'dates', 'published', 'come', 'out', 'सूचना', 'नतिजा', ...extra]);
    let rows = data.notices.filter(n => !type || n.type === type || (type === 'Result' && /result/i.test(n.title)) || (type === 'Exam routine' && /routine|schedule/i.test(n.title)));
    const want = w.filter(x => !skip.has(x) && !/^(semesters?|sem)$/.test(x)).concat(/छुट्टी|बिदा/.test(q) ? 'holiday' : []);
    const hit = n => { const t = clean(n.title + ' ' + DAY(n.date)).split(' '); return want.filter(x => t.some(y => same(x, y))).length; };
    const best = Math.max(0, ...rows.map(hit));
    if (want.length && best) rows = rows.filter(n => hit(n) === best);
    const missed = !best && want.some(x => /[a-z0-9]/.test(x)); // titles are in English, so Nepali and Hindi words rarely match
    return { missed, rows: rows.slice(0, 5).map(n => ({ t: `${DAY(n.date)}: ${n.title}`, h: n.files[0], note: n.files.length ? '' : 'No file attached. Ask the office.' })), total: rows.length };
  };
  const showNotices = (type, label) => {
    const r = noticeList(type), all = { t: 'All notices', h: '/notices/' };
    if (!r.rows.length) return say(`I found no ${label} on the notices page.`, { links: [all, office] });
    return say(r.missed ? `I found no ${label} matching those words. These are the latest:` : ne ? 'यी सूचना भेटिए:' : r.rows.length === 1 ? `I found this ${label === 'notices' ? 'notice' : 'one'}:` : `Newest first, ${r.total > 5 ? `5 of ${r.total}` : r.total} ${label}:`, { items: r.rows, links: [all] });
  };
  if (is.result) return showNotices('Result', 'results');
  if (is.routine) return showNotices('Exam routine', 'exam routines');
  if (is.notice) return showNotices('', 'notices');

  /* Facts about the college */
  if (is.director) return say(`The Director is ${site.director}. To reach the office, call ${site.phones[0]}.`, { links: [office, write] });
  // Things people ask about that the site does not cover: "hostel facility" must not answer with the labs.
  const absent = /\b(hostels?|bus|transport\w*|canteens?|food|sports?|parking|gym|loans?)\b|छात्रावास|होस्टल|हॉस्टल/.test(q);
  const faq = !absent && data.faq.find(f => f.words.split(' ').some(k => w.includes(k)) || (/scholarship/.test(f.words) && /छात्रवृत्ति|स्कॉलरशिप|chhatrabritti/.test(q)));
  if (faq && !(named && about && !/scholarship/.test(faq.words))) return say(ne && faq.ne || faq.text, { links: (faq.links || [faq.link]).map(([t, h]) => ({ t, h })) });

  /* Facts about programs */
  const lines = f => ({ items: list.map(p => ({ t: `${p.code}: ${f(p)}`, h: `/programs/${p.slug}/` })) });
  if (is.seats) {
    const sum = list.reduce((n, p) => n + p.seats, 0);
    if (one) return say(ne ? `${one.code} मा ${one.seats} सिट छन्। भर्ना अघि कार्यालयमा पक्का गर्नुहोस्।` : `${one.code} has ${one.seats} seats a year. Confirm with the office before applying.`, { links: pages(list) });
    return say(ne ? `जम्मा ${sum} सिट छन्:` : `There are ${sum} seats a year${level ? ` at ${level.toLowerCase()} level` : found.length ? ' in these programs' : ' in all'}:`, { chart: seatChart(list), links: [{ t: 'Programs', h: '/programs/' }] });
  }
  if (is.fee) {
    const paid = list.filter(p => p.fee), form = data.formFee;
    const bits = named && paid.length ? paid.map(p => `The first-semester fee for ${p.code} was ${p.fee} in 2081/082.`) : named ? [`The website does not list a semester fee for ${list.map(p => p.code).join(', ')}.`] : ['The website lists a first-semester fee only for MCA-IT and MIT.'];
    return say(`${bits.join(' ')} ${form} Ask the office for current fees.`, { links: [{ t: 'Admissions', h: '/admissions/' }, office] });
  }
  if (is.length) return one ? say(ne ? `${one.code} ${one.length.replace(' years', '').replace(' year', '')} वर्षको हो (${one.terms.replace(' semesters', '')} सेमेस्टर)।` : `${one.code} takes ${one.length}, in ${one.terms}.`, { links: pages(list) }) : say('How long each program takes:', lines(p => `${p.length}, ${p.terms}`));
  if (is.careers && named) return one ? say(one.careers ? `${one.code} can lead to jobs such as:` : `The website does not list careers for ${one.code}.`, { items: (one.careers || []).map(t => ({ t })), links: pages(list) }) : say('Open a program to see where it can lead.', { links: pages(list) });
  const eligible = is.eligibility || (is.apply && named && /\bcan i\b|\bwho\b/.test(q));
  if (eligible) return one ? say(`To apply for ${one.code} you need:`, { items: one.eligibility.map(t => ({ t })), links: pages(list) }) : say('Each program has its own rules. Which one do you mean?', { chips: list.map(p => `Eligibility for ${p.code}`) });

  /* Courses */
  const sems = /\b(sem|semesters?|years?)\b|सेमेस्टर|वर्ष/.test(q) ? ORDINALS.flatMap((r, i) => r.test(q) ? [i + 1] : []) : [];
  const byYear = sems.length && /\byears?\b|वर्ष/.test(q) && !/\bsem/.test(q) && !/सेमेस्टर/.test(q);
  const want = byYear ? sems.flatMap(y => [y * 2 - 1, y * 2]) : sems;
  if (want.length && one) {
    const rows = one.semesters.filter(s => want.includes(s.n)).flatMap(s => s.courses.map(c => ({ ...c, n: s.n })));
    const label = want.map(n => SEM[n]).filter(Boolean).join(' and ');
    return rows.length ? say(`${one.code}, ${label} semester:`, { items: rows.map(c => ({ t: c.title + (c.credits ? ` (${c.credits} credits)` : ''), h: c.file })), links: [{ t: `${one.code} syllabus`, h: `/programs/${one.slug}/#syllabus` }] })
      : say(`${one.code} has ${one.terms}, so I found no courses for that.`, { links: [{ t: `${one.code} syllabus`, h: `/programs/${one.slug}/#syllabus` }] });
  }
  if (want.length && !one) return say('Which program do you mean?', { chips: list.map(p => `${p.code} ${byYear ? `year ${sems[0]}` : `semester ${want[0]}`}`) });

  const generic = /^(syllabus|syllabi|courses?|subjects?|semesters?|sem|curriculum|credits?|programs?|programmes?|bca|bit|btech|pgdca|pgd|mca|mit|cs|ai|teach|taught|study|learn|offer\w*|degrees?|bachelors?|masters?|diplomas?|class|classes|first|second|third|download|file|files|open)$/;
  const topic = w.filter(x => !generic.test(x) && !(found.length && /^(artificial|intelligence|cyber|security)$/.test(x)));
  const courses = topic.length ? list.flatMap(p => p.semesters.flatMap(s => s.courses.map(c => ({ ...c, n: s.n, p })))) : [];
  const score = c => { const t = clean(`${c.title} ${c.code || ''}`).split(' '); return topic.filter(x => t.some(y => same(x, y))).length; };
  const top = Math.max(0, ...courses.map(score));
  if (top && (top === topic.length || (top >= 2 && top * 2 > topic.length) || (is.syllabus && top * 2 >= topic.length))) {
    const rows = courses.filter(c => score(c) === top);
    return say(rows.length > 8 ? `I found ${rows.length} courses. The first 8:` : rows.length === 1 ? 'I found this course:' : `I found ${rows.length} courses:`, { items: rows.slice(0, 8).map(c => ({ t: `${c.title}, ${c.p.code} semester ${c.n}${c.credits ? `, ${c.credits} credits` : ''}`, h: c.file || `/programs/${c.p.slug}/#syllabus` })), links: [{ t: 'Search the syllabus', h: '/syllabus/' }] });
  }
  if (is.syllabus && one && !topic.length) return say(`${one.code} has ${one.terms}. Choose one:`, { chips: one.semesters.map(s => `${one.code} semester ${s.n}`), links: [{ t: `${one.code} syllabus`, h: `/programs/${one.slug}/#syllabus` }] });
  if (is.syllabus && !topic.length && !is.programs) return say('Which program do you mean?', { chips: list.map(p => `${p.code} syllabus`), links: [{ t: 'Syllabus', h: '/syllabus/' }] });

  /* Applying, then contact details */
  if (is.apply || (is.entrance && !is.phone)) return say(`${site.intake.text} Entry to every program is by the Purbanchal University entrance exam, then the merit list.`, { links: [{ t: 'How to apply', h: '/admissions/' }, { t: 'Entrance form', h: site.apply }] });
  if (is.hours) return say(`Office hours: ${site.hours}`, { links: [office] });
  if (is.email) return say(ne ? `इमेल: ${site.email}` : `Email: ${site.email}`, { links: [write] });
  if (is.address) return say(ne ? `ठेगाना: ${site.address}` : `PUSAT is at ${site.address}.`, { links: [{ t: 'Contact page', h: '/contact/' }] });
  if (is.phone) return say(ne ? `फोन: ${site.phones.join(', ')}` : `Phone: ${site.phones.join(', ')}. Email: ${site.email}.`, { links: [office, { t: 'Contact page', h: '/contact/' }] });
  if (one && w.length <= 4) return say(`${one.name} (${one.code}). ${one.about} It has ${one.seats} seats.`, { links: pages(list), chips: [`Eligibility for ${one.code}`, `${one.code} syllabus`] });
  if (is.programs || named) return say(level ? `${level} programs at PUSAT:` : found.length ? 'These programs match:' : `PUSAT offers ${list.length} programs:`, { ...lines(p => p.name), chart: list.length > 1 ? seatChart(list) : undefined });

  /* Last try: words in notice titles */
  if (topic.length) {
    const r = data.notices.map(n => [topic.filter(x => clean(n.title).split(' ').some(y => same(x, y))).length, n]).filter(([k]) => k === topic.length);
    if (r.length) return say('I found this on the notices page:', { items: r.slice(0, 5).map(([, n]) => ({ t: `${DAY(n.date)}: ${n.title}`, h: n.files[0] })), links: [{ t: 'All notices', h: '/notices/' }] });
  }
  return say(ne ? `यो वेबसाइटमा यसको जवाफ भेटिएन। कृपया कार्यालयमा सोध्नुहोस्: ${site.phones[0]}।` : `I could not find that on this website. Try other words, or ask the office on ${site.phones[0]}.`, { links: [office, write], chips: data.examples });
}

/* The chat window */
if (typeof document !== 'undefined') {
  const base = new URL('.', import.meta.url), KEY = 'pusat-chat';
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const anchor = ({ t, h }) => {
    const local = h.startsWith('/'), a = make('a', { textContent: t, href: local ? new URL(h.slice(1).replace(/\/(?=#|$)/, '/index.html'), base).href : h });
    if (h.startsWith('/docs/') || h.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  };
  const log = make('div', { id: 'chat-log', tabIndex: 0 }), input = make('input', { id: 'chat-q', maxLength: 200, autocomplete: 'off', placeholder: 'Type your question' });
  log.setAttribute('role', 'log'); log.setAttribute('aria-label', 'Conversation');
  const close = make('button', { type: 'button', textContent: 'Close' });
  const mic = make('button', { type: 'button', id: 'chat-mic', textContent: 'Speak', title: 'Ask by voice. Your browser turns speech into text and may send the sound to its maker.' });
  const lang = make('select', { id: 'chat-lang' }, ...[['en-IN', 'English'], ['ne-NP', 'नेपाली'], ['hi-IN', 'हिन्दी']].map(([value, textContent]) => make('option', { value, textContent })));
  const voice = make('div', { className: 'chat-voice' }, mic, make('label', { htmlFor: 'chat-lang', textContent: 'in' }), lang), heard = make('span', { id: 'chat-heard' });
  heard.setAttribute('role', 'status'); voice.append(heard);
  const form = make('form', {}, make('label', { htmlFor: 'chat-q', className: 'sr', textContent: 'Your question' }), input, make('button', { textContent: 'Send' }));
  const box = make('section', { id: 'chat', hidden: true }, make('div', { className: 'chat-top' }, make('h2', { textContent: 'Ask PUSAT' }), close), log, form, voice,
    make('p', { className: 'chat-note', textContent: 'Automatic answers from this website. Confirm dates and fees with the office.' }));
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Ask PUSAT');
  const open = make('button', { id: 'chat-open', type: 'button', textContent: 'Ask PUSAT' });
  open.setAttribute('aria-expanded', 'false'); open.setAttribute('aria-controls', 'chat');
  document.body.append(open, box);

  let past = [], data; const seen = {};
  try { past = JSON.parse(sessionStorage.getItem(KEY)) || []; } catch {}
  const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify(past.slice(-12))); } catch {} };
  const mine = text => log.append(make('p', { className: 'chat-me', textContent: text }));
  // A real table with a bar in each row, as on the Insights page.
  function bars({ title, label, rows }) {
    const most = Math.max(1, ...rows.map(r => r[1])), head = (t, scope) => { const h = make('th', { textContent: t }); h.scope = scope; return h; };
    return make('table', { className: 'bars' }, make('caption', { textContent: title }), make('tr', { className: 'sr' }, head(label, 'col'), head('Number', 'col')), ...rows.map(([t, n]) => {
      const bar = make('i'); bar.style.width = `${n / most * 100}%`;
      return make('tr', {}, head(t, 'row'), make('td', {}, make('span', { className: 'track' }, bar), make('b', { textContent: n })));
    }));
  }
  function theirs(a) {
    const d = make('div', { className: 'chat-it' }, make('p', { textContent: a.text }));
    if (a.items?.length) d.append(make('ul', {}, ...a.items.map(i => make('li', {}, i.h ? anchor(i) : i.t, ...(i.note ? [make('small', { textContent: i.note })] : [])))));
    if (a.chart) d.append(bars(a.chart));
    if (a.links?.length) d.append(make('p', { className: 'chat-links' }, ...a.links.map(anchor)));
    if (a.chips?.length) d.append(make('p', { className: 'chat-chips' }, ...a.chips.map(c => make('button', { type: 'button', textContent: c, onclick: () => ask(c) }))));
    log.append(d);
    return d;
  }
  async function ask(text, aloud) {
    text = text.trim();
    if (!text) return;
    hush();
    mine(text);
    let a;
    try { data ??= (await import('./chat-data.js' + new URL(import.meta.url).search)).default; a = reply(text, data, seen); past.push([text, a]); keep(); }
    catch (e) { console.error(e); a = { text: 'The answers could not be loaded. Check your connection and try again.' }; }
    log.scrollTop += theirs(a).previousSibling.getBoundingClientRect().top - log.getBoundingClientRect().top - 8;
    if (aloud) speak(a);
  }

  /* Voice. Hidden where the browser has no speech recognition, such as Firefox. */
  const Hear = window.SpeechRecognition || window.webkitSpeechRecognition, say = window.speechSynthesis;
  let ear;
  const idle = () => { mic.textContent = say?.speaking || say?.pending ? 'Stop' : 'Speak'; mic.classList.toggle('on', Boolean(ear)); };
  function hush() { say?.cancel(); const e = ear; ear = null; e?.abort(); idle(); }
  function speak(a) {
    if (!say) return;
    const items = (a.items || []).slice(0, 4).map(i => i.t), text = [a.text, ...items].join('. ').replace(/https?:\S+/g, '');
    const want = /[\u0900-\u097f]/.test(a.text) ? ['ne', 'hi'] : ['en'], all = say.getVoices();
    const v = want.map(l => all.find(x => x.lang.toLowerCase().startsWith(l))).find(Boolean);
    if (!v && want[0] === 'ne') return; // an English voice cannot read Nepali
    const u = new SpeechSynthesisUtterance(text);
    if (v) u.voice = v;
    u.lang = v?.lang || 'en-US'; u.onend = u.onerror = idle; u.onstart = idle;
    say.speak(u); idle();
  }
  const TROUBLE = { 'not-allowed': 'The microphone is blocked. Allow it from the icon beside the web address, then try again.', 'service-not-allowed': 'This browser does not allow voice here. Please type.', 'audio-capture': 'No microphone was found.', 'no-speech': 'I heard nothing. Please try again.', 'language-not-supported': 'This browser cannot hear that language. Choose another, or type.', network: 'The voice service could not be reached. Please type.' };
  if (!Hear) voice.hidden = true;
  mic.onclick = () => {
    if (ear || say?.speaking || say?.pending) { hush(); heard.textContent = ''; return; }
    const e = ear = new Hear();
    let text = '', problem = '';
    e.lang = lang.value; e.interimResults = true;
    e.onresult = v => { text = [...v.results].map(x => x[0].transcript).join(' '); heard.textContent = text; };
    e.onerror = v => { problem = TROUBLE[v.error] || 'Voice did not work. Please try again or type.'; };
    e.onend = () => {
      if (ear !== e) return; // stopped by the visitor
      ear = null; idle();
      heard.textContent = text ? '' : problem || TROUBLE['no-speech'];
      if (text) ask(text, true);
    };
    try { e.start(); mic.textContent = 'Stop'; mic.classList.add('on'); heard.textContent = 'Listening. Your browser may send the sound to its maker to turn it into text.'; }
    catch { ear = null; idle(); heard.textContent = 'Voice did not work. Please type.'; }
  };
  try { lang.value = localStorage.getItem(KEY + '-lang') || 'en-IN'; } catch {}
  if (!lang.value) lang.value = 'en-IN';
  lang.onchange = () => { try { localStorage.setItem(KEY + '-lang', lang.value); } catch {} };
  say?.getVoices(); // the list loads on first request
  addEventListener('pagehide', hush);
  async function show(on) {
    box.hidden = !on; open.setAttribute('aria-expanded', on);
    try { sessionStorage.setItem(KEY + '-open', on ? 1 : ''); } catch {}
    if (!on) { hush(); heard.textContent = ''; return open.focus(); }
    if (!log.childElementCount) {
      theirs({ text: 'Hello! Ask me about programs, seats, syllabus, admissions or notices. You can type, or press Speak to ask by voice.', chips: ['How many seats are in BIT?', 'Eligibility for BCA-IT', 'Latest notices', 'Show a chart of programs'] });
      for (const [q, a] of past) { mine(q); theirs(a); for (const [s, r] of PROGRAMS) if (r.test(clean(q))) seen.program = s; }
      log.scrollTop = log.scrollHeight;
    }
    input.focus({ preventScroll: true });
  }
  open.onclick = () => show(true); close.onclick = () => show(false);
  box.onkeydown = e => { if (e.key === 'Escape') show(false); };
  form.onsubmit = e => { e.preventDefault(); const t = input.value; input.value = ''; ask(t); };
  // Following a link in the chat keeps it open on the next page, except on phones, where it covers the page.
  try { if (sessionStorage.getItem(KEY + '-open') && innerWidth > 760) show(true); } catch {}
}
