// Static site generator for PUSAT. No dependencies: `node build.mjs` writes dist/.
import { readFileSync, writeFileSync as write, mkdirSync, rmSync, cpSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { analyse, calendar, MONTHS } from './analytics.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const json = f => JSON.parse(readFileSync(join(root, 'content', f), 'utf8'));
const site = json('site.json');
const notices = json('notices.json').sort((a, b) => b.date.localeCompare(a.date));
const programs = json('programs.json');
const syllabus = json('syllabus.json');
const dist = join(root, 'dist');
function writeFileSync(file, text) { made.add(relative(dist, file)); write(file, text); }

const MASTER_RULES = [
  "A Bachelor's degree in a computing or IT field, or a related program with at least 40% ICT or computer-related core subjects. BCA, BIT, B.Sc. CSIT, BE Computer, BIM, BBIS, PGDCA, PGD-CS and PGD-AI are among those accepted",
  'A minimum of 2.0 CGPA on a 4.0 scale, or 50% aggregate marks',
  'For a foreign degree, an equivalence certificate and official grading documents for each subject',
];
for (const p of programs) if (p.master) p.eligibility = MASTER_RULES;

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const date = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const tel = p => 'tel:+977' + p.replace(/\D/g, '').replace(/^0/, '');
const ul = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
const levels = ['Bachelor', 'Postgraduate diploma', 'Master'];
const levelTitle = { Bachelor: "Bachelor's degrees", 'Postgraduate diploma': 'Postgraduate diplomas', Master: "Master's degrees" };

const NAV = [['/programs/', 'Programs'], ['/syllabus/', 'Syllabus'], ['/admissions/', 'Admissions'], ['/notices/', 'Notices'], ['/insights/', 'Insights'], ['/about/', 'About'], ['/contact/', 'Contact']];

const noticeRow = n => `<li data-type="${esc(n.type)}"><time datetime="${n.date}">${date(n.date)}</time><div><h3>${esc(n.title)}</h3><p>${
  n.files.length
    ? n.files.map((f, i) => `<a href="${esc(f)}">Open ${n.type === 'Result' ? 'result' : 'document'}${n.files.length > 1 ? ` ${i + 1}` : ''}<span class="sr"> for ${esc(n.title)}</span></a>`).join(' ')
    : 'No file attached. Ask the office for a copy.'
}</p></div><b>${esc(n.type)}</b></li>`;

const programRow = p => `<li><a href="/programs/${p.slug}/"><strong>${p.code}</strong><span>${esc(p.name)}</span><em>${p.length ? p.length + ', ' : ''}${p.seats} seats</em></a></li>`;
const programList = () => levels.map(l => `<section class="level"><h3>${levelTitle[l]}</h3><ul>${programs.filter(p => p.level === l).map(programRow).join('')}</ul></section>`).join('');

// Programs grouped by level, on one scale, so bars can be compared across the three groups.
const seatChart = () => {
  const most = Math.max(...programs.map(p => p.seats)), sum = l => programs.filter(p => p.level === l).reduce((n, p) => n + p.seats, 0);
  return `<div class="seats">${levels.map(l => `<section><h3>${levelTitle[l]}</h3><p>${sum(l)} seats</p><table class="bars"><caption class="sr">Seats a year, ${levelTitle[l]}</caption><tr class="sr"><th scope="col">Program</th><th scope="col">Seats</th></tr>${programs.filter(p => p.level === l).map(p => `<tr><th scope="row"><a href="/programs/${p.slug}/">${p.code}</a></th><td><span class="track"><i style="width:${p.seats / most * 100}%"></i></span><b>${p.seats}</b></td></tr>`).join('')}</table></section>`).join('')}</div>`;
};

const SEM = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth'];
const course = c => `<li>${c.file ? `<a href="${c.file}">${esc(c.title)}</a>` : `<span>${esc(c.title)}</span>`}${c.credits ? `<small>${c.code ? esc(c.code) + ', ' : ''}${c.credits} credits</small>` : ''}</li>`;
const outline = p => { const y = syllabus[p.slug]; return `${y.note ? `<p class="note">${esc(y.note)}</p>` : ''}<div class="terms">${y.semesters.map(m => `<section><h4>${SEM[m.n]} semester</h4><ul>${m.courses.map(course).join('')}</ul>${m.file ? `<p><a href="${m.file}">${p.level === 'Postgraduate diploma' ? 'Full syllabus' : 'Syllabus for this year'} (Word)<span class="sr">, ${p.code} ${SEM[m.n].toLowerCase()} semester</span></a></p>` : ''}</section>`).join('')}</div>${y.electives ? `<h4 class="tracks">Specialisations and electives</h4><div class="terms">${y.electives.map(e => `<section><h5>${esc(e.track)}</h5><ul>${e.courses.map(course).join('')}</ul></section>`).join('')}</div>` : ''}`; };
const allCourses = Object.values(syllabus).flatMap(y => y.semesters.flatMap(m => m.courses)).filter(c => c.code).length;

// What the chat button may answer from. The hash makes browsers fetch it again after a change.
const chatData = `export default ${JSON.stringify({
  site: { phones: site.phones, tel: tel(site.phones[0]), email: site.email, address: site.address, hours: site.hours, director: site.director, apply: site.apply, hoursHi: site.hours_hi, hoursNe: site.hours_ne, intake: { text: site.intake.text, hi: site.intake.text_hi, ne: site.intake.text_ne } },
  formFee: "For the 2083 intake, the entrance form fee was Rs. 1,500, or Rs. 3,000 late, for bachelor's and diploma programs.",
  formFeeHi: 'वर्ष 2083 के दाखिले में स्नातक और डिप्लोमा का प्रवेश फॉर्म शुल्क रु. 1,500 था, देर से भरने पर रु. 3,000।',
  formFeeNe: '२०८३ को भर्नामा स्नातक र डिप्लोमाको प्रवेश फाराम शुल्क रु. १,५०० थियो, ढिलो भर्दा रु. ३,०००।',
  examples: ['How many seats are in BIT?', 'Eligibility for BCA-IT', 'Latest notices', 'Show a chart of programs'],
  faq: json('chat.json'), notices,
  programs: programs.map(({ slug, code, name, level, length, terms, seats, fee, about, careers, eligibility }) => ({ slug, code, name, level, length, terms, seats, fee, about, careers, eligibility, semesters: syllabus[slug].semesters.map(m => ({ n: m.n, courses: [...m.courses] })) })),
})};\n`;
const version = f => createHash('sha256').update(readFileSync(join(root, 'static', f))).digest('hex').slice(0, 10); // new address when the file changes
const chatVersion = createHash('sha256').update(chatData).update(readFileSync(join(root, 'static', 'chat.js'))).digest('hex').slice(0, 10);

const PHOTOS = [
  ['electronics', 532, 292, 'Students testing a circuit in the electronics lab', 'Electronics lab'],
  ['library', 531, 290, 'Shelves of textbooks in the library', 'Library'],
  ['lab', 531, 290, 'Students working at rows of computers', 'Computer lab'],
  ['robot-2', 837, 768, 'A four-wheeled robot carrying a metal drum', 'Student-built robot'],
  ['fair', 320, 345, 'Students and guests behind a small robot at the college stall', 'Education fair stall'],
  ['arduino', 727, 431, 'An Arduino board wired to a circuit', 'Student electronics project'],
  ['class', 531, 291, 'Students seated at computers along the wall of a lab', 'Lab session'],
  ['group', 979, 286, 'Staff and students standing together under a Purbanchal University banner', 'College gathering'],
];
const gallery = `<div class="gallery">${PHOTOS.map(([f, w, h, alt, cap]) => `<figure><img src="/img/${f}.webp" width="${w}" height="${h}" loading="lazy" alt="${alt}"><figcaption>${cap}</figcaption></figure>`).join('')}</div>`;

const intake = `<section class="band intake"><div class="wrap"><div><h2>${esc(site.intake.heading)}</h2><p>${esc(site.intake.text)}</p></div><p class="acts">${
  site.intake.open ? `<a class="btn" href="${site.apply}">Apply online</a>` : '<a class="btn" href="/notices/">See notices</a>'
}<a href="${site.intake.notice}">Read the 2083 notice</a></p></div></section>`;

const finder = `<form class="finder" id="finder"><h2>What can I apply for?</h2><p>Choose what you have completed. This follows the eligibility rules approved on 2082/05/17.</p>
<label for="have">I have completed</label><select id="have">
<option value="any">+2, A Level or a 3-year diploma, any stream</option>
<option value="sci">+2 Science with Physics, Chemistry and English</option>
<option value="grad">A Bachelor's degree, any discipline</option>
<option value="itgrad">A Bachelor's degree in computing or IT</option></select>
<div id="found" aria-live="polite"></div></form>`;

function page(path, { title, desc, body, script = '' }) {
  const full = title ? `${title} | PUSAT` : `PUSAT | ${site.name}`;
  const cur = h => path.startsWith(h) ? ' aria-current="page"' : '';
  const out = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(desc)}">
${site.preview || path === '/404.html' ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${site.url}${path}">`}
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${site.url}/img/share.jpg">
<meta name="theme-color" content="#b3122a">
<link rel="icon" href="/img/seal.png">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Mukta:wght@400;600;800&display=swap">
<link rel="stylesheet" href="/style.css?v=${version('style.css')}">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${site.preview ? '<p class="preview">Preview of a proposed website. Not yet the official PUSAT site.</p>' : ''}
<div class="util"><div class="wrap"><span>${esc(site.hours)}</span><span><a href="${tel(site.phones[0])}">${site.phones[0]}</a><a href="mailto:${site.email}">${site.email}</a></span></div></div>
<header><div class="wrap"><a class="brand" href="/"><img src="/img/seal.png" width="48" height="48" alt=""><span><strong>PUSAT</strong><small>Purbanchal University</small></span></a>
<button id="menu" aria-expanded="false" aria-controls="nav">Menu</button>
<nav id="nav" aria-label="Main">${NAV.map(([h, t]) => `<a href="${h}"${cur(h)}>${t}</a>`).join('')}</nav></div></header>
<main id="main">${body}</main>
<footer class="band"><div class="wrap"><div><h2>${esc(site.name)}</h2><p lang="ne">${site.nepali}</p><address>${esc(site.address)}<br>${site.phones.map(p => `<a href="${tel(p)}">${p}</a>`).join(' ')}<br><a href="mailto:${site.email}">${site.email}</a></address></div>
<div><h3>Programs</h3><ul>${programs.map(p => `<li><a href="/programs/${p.slug}/">${p.code}</a></li>`).join('')}</ul></div>
<div><h3>Students</h3><ul><li><a href="/syllabus/">Syllabus</a></li><li><a href="/notices/">Notices and results</a></li><li><a href="/admissions/">Admissions</a></li><li><a href="/insights/">Insights and AI assistant</a></li><li><a href="/about/#gallery">Photos</a></li></ul></div>
<div><h3>University</h3><ul><li><a href="https://pufost.edu.np">Faculty of Science and Technology</a></li><li><a href="https://purbanchaluniversity.edu.np">Purbanchal University</a></li><li><a href="${site.apply}">Entrance application portal</a></li></ul></div></div></footer>
<script>{const m=document.getElementById('menu'),n=document.getElementById('nav');m.onclick=()=>m.setAttribute('aria-expanded',n.classList.toggle('open'))}</script>
<script type="module" src="/chat.js?v=${chatVersion}"></script>
${script}
</body>
</html>`;
  const file = join(dist, path.endsWith('/') ? path + 'index.html' : path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, out);
}

const director = `<section class="band navy" id="director"><div class="wrap person"><img src="/img/director.webp" width="260" height="334" loading="lazy" alt="Portrait of ${esc(site.director)}"><div><h2>${esc(site.director)}</h2><p>Director</p><p>To reach the Director's office, call <a href="${tel(site.phones[0])}">${site.phones[0]}</a> or write to <a href="mailto:${site.email}">${site.email}</a>.</p></div></div></section>`;

const finderScript = `<script>{
const P=${JSON.stringify(programs.map(p => ({ c: p.code, n: p.name, s: p.slug, f: `${p.length}, ${p.seats} seats` })))};
const M={any:['bca-it','bit'],sci:['bca-it','bit','btech-ai'],grad:['pgdca-it','pgd-ai','pgd-cs'],itgrad:['mca-it','mit','pgdca-it','pgd-ai','pgd-cs']};
const N={any:'You also need GPA 2.0 or 45%. BIT asks for Mathematics or Computer Science at Intermediate level.',sci:'You also need GPA 2.0 or 45%. B.Tech in AI requires Biology, Mathematics or Computer Science too.',grad:'You also need 40% or GPA 2.0. If your degree had at least 40% computing subjects, look at the IT option.',itgrad:'The master\\u2019s degrees need 2.0 CGPA or 50%. The diplomas need 40% or GPA 2.0.'};
const s=document.getElementById('have'),o=document.getElementById('found');
const draw=()=>{o.innerHTML='<ul>'+M[s.value].map(k=>P.find(p=>p.s===k)).map(p=>'<li><a href="/programs/'+p.s+'/"><strong>'+p.c+'</strong> '+p.n+'</a><small>'+p.f+'</small></li>').join('')+'</ul><p>'+N[s.value]+'</p>'};
s.onchange=draw;document.getElementById('finder').onsubmit=e=>e.preventDefault();draw()}</script>`;

// Files are replaced in place, so the site stays up during a rebuild. Leftovers are cleared at the end.
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
mkdirSync(dist, { recursive: true });
const made = new Set(walk(join(root, 'static')).map(f => relative(join(root, 'static'), f)));
cpSync(join(root, 'static'), dist, { recursive: true });
writeFileSync(join(dist, 'chat-data.js'), chatData);

page('/', {
  desc: 'PUSAT is the constituent school of science and technology of Purbanchal University in Biratnagar, Nepal, teaching BCA-IT, BIT, B.Tech in AI, postgraduate diplomas, MCA-IT and MIT.',
  body: `<section class="hero" id="hero" aria-label="Highlights">
<div class="slide on"><img src="/img/building-1600.webp" srcset="/img/building-800.webp 800w, /img/building-1600.webp 1600w" sizes="100vw" width="1600" height="945" alt="The PUSAT building in Biratnagar, a three-storey yellow block with red balustrades behind a garden" fetchpriority="high"><div class="wrap say"><h1>Study computing at Purbanchal University's own school</h1><p>Bachelor's degrees, postgraduate diplomas and master's degrees in IT and artificial intelligence, in Biratnagar since 2056 B.S.</p><p class="acts"><a class="btn" href="/programs/">Browse programs</a><a href="/admissions/">How to apply</a></p></div></div>
<div class="slide" inert><img src="/img/front.webp" width="1632" height="736" loading="lazy" alt="Students outside the front of the PUSAT building"><div class="wrap say"><h2>The syllabus for all eight programs</h2><p>See what you will study in each semester, and open the course files.</p><p class="acts"><a class="btn" href="/syllabus/">Open the syllabus</a></p></div></div>
<div class="slide" inert><img src="/img/robot-1.webp" width="1077" height="767" loading="lazy" alt="A small student-built robot on a workshop floor"><div class="wrap say"><h2>First place at a national robotics competition</h2><p>PUSAT teams came first at Yantra 3.0 in 2071 and second at Yantra 4.0 in 2072.</p><p class="acts"><a class="btn" href="/about/#gallery">See student projects</a></p></div></div>
<div class="ctl" id="ctl" hidden><button type="button" id="prev" aria-label="Previous slide">&#8592;</button><span id="pos">1 / 3</span><button type="button" id="next" aria-label="Next slide">&#8594;</button><button type="button" id="play">Pause</button></div></section>
<nav class="quick wrap" aria-label="Quick links"><a href="/syllabus/"><strong>Syllabus</strong><span>${allCourses} courses, by semester</span></a><a href="/notices/"><strong>Notices</strong><span>Latest: ${date(notices[0].date)}</span></a><a href="/admissions/"><strong>Admissions</strong><span>Forms, fees and scholarships</span></a><a href="/insights/"><strong>AI assistant</strong><span>Ask about seats, courses and notices</span></a></nav>
${intake}
<section class="band"><div class="wrap"><div class="head"><h2>Eight programs, three levels</h2><a href="/programs/">Compare programs</a></div><ul class="cards">${programs.map(p => `<li><a href="/programs/${p.slug}/"><strong>${p.code}</strong><span>${esc(p.name)}</span><em>${p.length}, ${p.seats} seats</em></a></li>`).join('')}</ul></div></section>
<section class="figures band"><dl class="wrap"><div><dt>Year established</dt><dd>1999</dd></div><div><dt>Seats a year</dt><dd>${programs.reduce((n, p) => n + p.seats, 0)}</dd></div><div><dt>Courses in the syllabus</dt><dd>${allCourses}</dd></div><div><dt>Places with scholarships</dt><dd>10%</dd></div></dl></section>
<section class="band navy"><div class="wrap"><div class="head"><h2>Latest notices</h2><a href="/notices/">All ${notices.length} notices</a></div><ul class="notices">${notices.slice(0, 6).map(noticeRow).join('')}</ul></div></section>
<section class="band"><div class="wrap"><div class="head"><h2>Labs, library and student projects</h2><a href="/about/">About the college</a></div>${gallery}</div></section>
<section class="band tint"><div class="wrap split">${finder}<div class="faq"><h2>Common questions</h2>
<details open><summary>Is there an entrance exam?</summary><p>Yes. Entry to every program is by the Purbanchal University entrance exam, then the merit list.</p></details>
<details><summary>When can I apply?</summary><p>${esc(site.intake.text)}</p></details>
<details><summary>Are there scholarships?</summary><p>10% of places carry scholarships: 5% on merit and 5% for reserved groups. See <a href="/admissions/">Admissions</a>.</p></details>
<details><summary>Where do I find my result?</summary><p>Search the <a href="/notices/">notices page</a> by program and year. If a notice has no file, ask the office for a copy.</p></details></div></div></section>
${director}
<section class="band"><div class="wrap"><h2>From our graduates</h2><div class="split even"><figure class="quote"><blockquote>The school administration has always supported us and did their best to avail us the best learning resources, opportunities and experiences.</blockquote><figcaption><strong>Dr Janak Adhikari</strong>BIT, 2004 to 2008. Assistant Professor, Queen's University Belfast (2022)</figcaption></figure>
<figure class="quote"><blockquote>The 4 years at PUSET (Now PUSAT) shaped my professional life and where I am right now in my career.</blockquote><figcaption><strong>Saroj Agrawal</strong>BIT graduate. Assistant Director, Ernst and Young LLP, Boston</figcaption></figure></div><p class="note">Quoted from the PUSAT prospectus, 2025.</p></div></section>`,
  script: finderScript + `<script>{const S=[...document.querySelectorAll('.slide')],g=i=>document.getElementById(i),h=g('hero'),p=g('play');let i=0,on=!matchMedia('(prefers-reduced-motion:reduce)').matches,over=false;
const show=n=>{i=(n+S.length)%S.length;S.forEach((s,k)=>{s.classList.toggle('on',k===i);s.inert=k!==i});g('pos').textContent=(i+1)+' / '+S.length};const lab=()=>p.textContent=on?'Pause':'Play';
g('prev').onclick=()=>{on=false;lab();show(i-1)};g('next').onclick=()=>{on=false;lab();show(i+1)};p.onclick=()=>{on=!on;lab()};
h.onmouseenter=()=>over=true;h.onmouseleave=()=>over=false;h.addEventListener('focusin',()=>over=true);h.addEventListener('focusout',()=>over=false);
g('ctl').hidden=false;lab();setInterval(()=>{if(on&&!over&&!document.hidden)show(i+1)},7000)}</script>`,
});

page('/programs/', {
  title: 'Programs', desc: 'All eight PUSAT programs with length, seats and eligibility.',
  body: `<section class="band title"><div class="wrap"><h1>Programs</h1><p>Entry to every program is by the Purbanchal University entrance exam.</p></div></section>
<section class="band tint"><div class="wrap"><h2>${programs.length} programs, ${programs.reduce((n, p) => n + p.seats, 0)} seats a year</h2>${seatChart()}</div></section>
<section class="band"><div class="wrap split"><div>${programList()}<p class="note">Seat numbers are the approved quotas listed by the Faculty of Science and Technology. Confirm them with the office before applying.</p></div>${finder}</div></section>`,
  script: finderScript,
});

for (const p of programs) page(`/programs/${p.slug}/`, {
  title: p.code, desc: p.about,
  body: `<section class="band title"><div class="wrap"><p><a href="/programs/">Programs</a></p><h1>${esc(p.name)}</h1><p>${esc(p.about)}</p></div></section>
<section class="band facts"><dl class="wrap"><div><dt>Length</dt><dd>${p.length || 'Ask the office'}</dd></div>${p.terms ? `<div><dt>Structure</dt><dd>${p.terms}</dd></div>` : ''}<div><dt>Seats</dt><dd>${p.seats}</dd></div>${p.fee ? `<div><dt>First-semester fee, 2081/082</dt><dd>${p.fee}</dd></div>` : ''}</dl></section>
<section class="band"><div class="wrap split"><div class="prose"><h2>Who can apply</h2>${ul(p.eligibility)}<p class="note">Minimum criteria approved on 2082/05/17, effective from the 2082/083 intake.</p></div>
<div class="prose">${p.careers ? `<h2>Where it can lead</h2>${ul(p.careers)}` : `<h2>Next step</h2><p>For fees and the next entrance date, contact the office on <a href="${tel(site.phones[0])}">${site.phones[0]}</a> or at <a href="mailto:${site.email}?subject=${encodeURIComponent(p.code + ' enquiry')}">${site.email}</a>.</p>`}<p><a class="btn" href="/admissions/">How to apply</a></p></div></div></section>
<section class="band tint" id="syllabus"><div class="wrap"><div class="head"><h2>${p.code} syllabus</h2><a href="/syllabus/">All programs</a></div>${outline(p)}${p.routine ? `<p><a href="${p.routine}">First-semester exam routine, 2024</a></p>` : ''}</div></section>`,
});

page('/syllabus/', {
  title: 'Syllabus', desc: 'Course lists and syllabus files for every PUSAT program, by semester.',
  body: `<section class="band title"><div class="wrap"><h1>Syllabus</h1><p>Every course, by program and semester. Linked courses open as Word files.</p></div></section>
<section class="band"><div class="wrap"><div class="filter"><div><label for="sq">Search courses</label><input id="sq" type="search" autocomplete="off" placeholder="machine learning"></div><div><label for="sp">Program</label><select id="sp"><option value="">All programs</option>${programs.map(p => `<option value="${p.slug}">${p.code}</option>`).join('')}</select></div><p id="sc" aria-live="polite"></p></div>
<div id="syl">${programs.map((p, i) => `<details class="prog" data-p="${p.slug}"${i ? '' : ' open'}><summary><strong>${p.code}</strong> <span>${esc(p.name)}</span></summary>${outline(p)}</details>`).join('')}</div>
<p class="note">Confirm with the office that a file is the version in use for your intake.</p></div></section>`,
  script: `<script>{const g=i=>document.getElementById(i),q=g('sq'),f=g('sp'),D=[...document.querySelectorAll('.prog')],first=D.map(d=>d.open);
const run=()=>{const w=q.value.toLowerCase().split(/\\s+/).filter(Boolean);let n=0;D.forEach((d,i)=>{const inP=!f.value||d.dataset.p===f.value;let k=0;for(const s of d.querySelectorAll('.terms section')){let m=0;for(const l of s.querySelectorAll('li')){const t=l.textContent.toLowerCase(),ok=w.every(x=>t.includes(x));l.hidden=!ok;m+=ok}s.hidden=!m;k+=m}
const h=d.querySelector('.tracks');if(h)h.hidden=![...h.nextElementSibling.children].some(x=>!x.hidden);d.hidden=!inP||!k;if(inP)n+=k;d.open=w.length||f.value?!d.hidden:first[i]});
g('sc').textContent=!w.length?'':n?n+(n===1?' course':' courses'):'No courses match.'};q.oninput=f.onchange=run;run()}</script>`,
});

page('/admissions/', {
  title: 'Admissions', desc: 'How to apply to PUSAT: entrance form, fees, documents, scholarships and eligibility.',
  body: `<section class="band title"><div class="wrap"><h1>Admissions</h1><p>You apply online, sit the university entrance exam, then enrol from the merit list.</p></div></section>
${intake}
<section class="band"><div class="wrap split"><div class="prose"><h2>How to apply</h2><ol>
<li><strong>Check your eligibility.</strong> Each <a href="/programs/">program page</a> lists the minimum grades.</li>
<li><strong>Fill in the online form.</strong> When a call is open, use <a href="${site.apply}">entrance.pufost.edu.np</a> or <a href="https://entrance.puexam.edu.np">entrance.puexam.edu.np</a>. Choose PUSAT and your program.</li>
<li><strong>Attach scanned originals.</strong> You need all academic certificates and a passport-size photo. Foreign qualifications also need an equivalence certificate.</li>
<li><strong>Pay the form fee online.</strong> eSewa, Khalti and connectIPS are accepted.</li>
<li><strong>Sit the entrance exam.</strong> The date, time and centre are announced after the form closes.</li>
<li><strong>Enrol from the merit list.</strong> Bring your documents and first-semester fee to the college by the date in the result notice.</li></ol></div>
<div class="prose"><h2>Fees and dates, 2083 intake</h2><table><tr><th scope="row">Form fee</th><td>Rs. 1,500 until 2083/04/27</td></tr><tr><th scope="row">Late form fee</th><td>Rs. 3,000 until 2083/05/01</td></tr></table><p class="note">Bachelor's and postgraduate diploma programs. Payment service charges are extra.</p>
<h2>Scholarships</h2><p>Under the university's 2082 procedure, 10% of places carry scholarships: 5% on merit and 5% for reserved groups. Mark your reserved group on the entrance form and attach its supporting documents.</p>
<h2>Practise for the exam</h2><p>Model questions: <a href="/docs/model-questions-1.jpg">mathematics</a> and <a href="/docs/model-questions-2.jpg">mathematics and computing</a>.</p></div></div></section>`,
});

const types = [...new Set(notices.map(n => n.type))];
page('/notices/', {
  title: 'Notices', desc: 'PUSAT notices, entrance results, exam routines and admission calls.',
  body: `<section class="band title"><div class="wrap"><h1>Notices</h1><p>Results, entrance calls, exam routines and college news.</p></div></section>
<section class="band navy"><div class="wrap"><div class="filter"><div><label for="q">Search notices</label><input id="q" type="search" autocomplete="off"></div><div><label for="t">Type</label><select id="t"><option value="">All types</option>${types.map(t => `<option>${t}</option>`).join('')}</select></div><p id="count" aria-live="polite">${notices.length} notices</p></div>
<ul class="notices" id="list">${notices.map(noticeRow).join('')}</ul></div></section>`,
  script: `<script>{const q=document.getElementById('q'),t=document.getElementById('t'),c=document.getElementById('count'),L=[...document.querySelectorAll('#list>li')];
const run=()=>{const w=q.value.toLowerCase().split(/\\s+/).filter(Boolean);let k=0;for(const l of L){const s=l.textContent.toLowerCase();const ok=(!t.value||l.dataset.type===t.value)&&w.every(x=>s.includes(x));l.hidden=!ok;k+=ok}c.textContent=k?k+(k===1?' notice':' notices'):'No notices match. Try fewer words.'};q.oninput=t.onchange=run;run()}</script>`,
});

const stats = analyse(programs, notices);
const cal = calendar(notices), calYears = [...new Set(Object.values(cal.levels).flatMap(Object.keys))].sort().reverse();
const and = a => a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0];
const usual = l => ['call', 'result'].map(k => [k, cal.repeats(l, k)]).filter(([, r]) => r.length).map(([k, r]) => `${k === 'call' ? 'Entrance and admission notices' : 'Entrance results'} have come out in ${and(r.map(([m, y]) => `${m} (${and(y)})`))}.`).join(' ') || 'No month has repeated from year to year yet.';
const calTable = (l, title) => `<h3>${title}</h3><p>${usual(l)}</p><table class="cal"><caption class="sr">${title}: months with entrance notices and results, by year</caption><thead><tr><th scope="col"><span class="sr">Year</span></th>${MONTHS.map(m => `<th scope="col"><abbr title="${m}">${m.slice(0, 3)}</abbr></th>`).join('')}</tr></thead><tbody>${calYears.map(y => `<tr><th scope="row">${y}</th>${MONTHS.map((m, i) => {
  const c = cal.levels[l][y]?.[i];
  return `<td>${['call', 'result'].map(k => c?.[k].length ? `<i class="${k}" title="${esc(`${m} ${y}: ${c[k].map(n => n.title).join('; ')}`)}"></i><span class="sr">${k === 'call' ? 'notice' : 'result'} </span>` : '').join('')}</td>`;
}).join('')}</tr>`).join('')}</tbody></table>`;
const [topLevel, topLevelSeats] = stats.seats_by_level[0];
const months = [...stats.notices_by_month].sort((a, b) => b[1] - a[1]);
const noticeYears = stats.notices_by_year.map(y => y[0]).reverse();
page('/insights/', {
  title: 'Insights', desc: 'What you can apply for at PUSAT, when entrance notices and results come out, and how the programs compare.',
  body: `<section class="band title"><div class="wrap"><h1>Choose your program</h1><p>What you can apply for, when to watch for notices, and how the programs compare.</p></div></section>
<section class="band"><div class="wrap split">${finder}<div><h2>Compare two programs</h2><div class="pair"><div><label for="cmp-a">First program</label><select id="cmp-a">${programs.map(p => `<option>${p.code}</option>`).join('')}</select></div><div><label for="cmp-b">Second program</label><select id="cmp-b">${programs.map((p, i) => `<option${i === 1 ? ' selected' : ''}>${p.code}</option>`).join('')}</select></div></div><div id="cmp" aria-live="polite"></div></div></div></section>
<section class="band tint"><div class="wrap"><h2>When to watch for entrance notices</h2><p>${esc(site.intake.text)} These are the months of past notices, not promised dates.</p>
<p class="key"><span><i class="call"></i> Entrance or admission notice</span><span><i class="result"></i> Entrance or scholarship result</span></p>
<div class="split even">${`<div>${calTable('First', "Bachelor's degrees and postgraduate diplomas")}</div><div>${calTable('Master', "Master's degrees")}</div>`}</div>
<p class="note">From notices on this site. ${cal.unnamed ? `${cal.unnamed} entrance or admission notice${cal.unnamed === 1 ? ' does' : 's do'} not name a program in the title, so ${cal.unnamed === 1 ? 'it is' : 'they are'} left out. ` : ''}Records for 2022 begin in September.</p></div></section>
<section class="band"><div class="wrap"><h2>${Math.round(topLevelSeats / stats.totalSeats * 100)}% of the ${stats.totalSeats} seats are in ${levelTitle[topLevel].toLowerCase()}</h2><div class="split"><div><h3>Seats by program</h3><div id="c-program"></div></div><div><h3>Seats by level</h3><div id="c-level"></div><p class="note">Approved quotas listed by the Faculty of Science and Technology.</p></div></div></div></section>
<section class="band navy"><div class="wrap"><form id="ask" class="ask"><h2>Ask about the data</h2>
<label for="question">Your question, in English or Nepali</label><div class="row"><input id="question" maxlength="300" autocomplete="off" placeholder="Which program has the most seats?"><button id="send" class="btn">Ask</button></div>
<div id="examples"><button type="button">Which master's program has more seats?</button><button type="button">When are entrance notices usually published?</button><button type="button">बिआईटीमा कति सिट छन्?</button></div>
<p id="ask-status" role="status"></p>
<div id="reply" hidden aria-live="polite"><p id="answer"></p><div id="reply-chart" class="panel"><h3 id="reply-title"></h3><div id="c-reply"></div></div></div>
<p class="fine">Answers are written by Claude, an AI model, and can be wrong. Confirm dates and fees with the office. Your question is sent to Anthropic to be answered, so leave out personal details.</p></form></div></section>
<section class="band rule"><div class="wrap"><h2>${months[0][0]} and ${months[1][0]} have had the most notices</h2><div class="filter one"><div><label for="year">Year</label><select id="year"><option value="all">All years</option>${noticeYears.map(y => `<option>${y}</option>`).join('')}</select></div><p id="n-count" aria-live="polite"></p></div>
<div class="split"><div><h3>Notices by month</h3><div id="c-month"></div></div><div><h3>Notices by type</h3><div id="c-type"></div><p class="note">Counts show when notices were posted on the website, not how many students applied or passed. Several were posted together on one day. 2022 and 2026 are part-years.</p></div></div></div></section>
<script type="application/json" id="data">${JSON.stringify({ programs: programs.map(p => ({ code: p.code, slug: p.slug, name: p.name, level: p.level, seats: p.seats, length: `${p.length}, ${p.terms}`, credits: syllabus[p.slug].semesters.flatMap(m => m.courses).reduce((n, c) => n + (+c.credits || 0), 0), fee: p.fee, eligibility: p.eligibility, careers: p.careers })), notices: notices.map(n => ({ date: n.date, type: n.type })) }).replace(/</g, '\\u003c')}</script>`,
  script: finderScript + '<script type="module" src="/insights.js?v=' + version('insights.js') + '"></script>',
});

page('/about/', {
  title: 'About', desc: 'About PUSAT, the constituent school of science and technology of Purbanchal University.',
  body: `<section class="band title"><div class="wrap"><h1>About PUSAT</h1><p>The constituent school of science and technology of Purbanchal University.</p></div></section>
<section class="band"><div class="wrap split"><div class="prose"><h2>A public school of computing in Biratnagar</h2><p>PUSAT was established in 2056 B.S. (1999 A.D.). As a constituent school, it is run by the university itself rather than affiliated to it.</p><p>It began with the Bachelor of Computer Application. It now also teaches information technology, artificial intelligence and cyber security, with programs from bachelor's to master's level.</p></div>
<img src="/img/courtyard.webp" width="550" height="549" loading="lazy" alt="Students outside the PUSAT building, with the drive and trees in front"></div></section>
${director}
<section class="band tint"><div class="wrap split even"><div class="prose"><h2>On campus</h2>${ul(['Computer labs with smart boards', 'Electronics labs for circuit design and hardware work', 'A library of textbooks, reference works and recent publications', 'Optical fibre internet across the campus', 'Seminar rooms for workshops and guest lectures'])}<p class="note">Labs for AI, IoT, cloud computing and big data, and a research centre, were under construction when the 2025 prospectus was printed.</p></div>
<div class="prose"><h2>Projects and research</h2><p>Every bachelor's program has project work in most semesters, then an internship and a final project.</p><p>Master's students write a thesis. Research at the college focuses on data mining, machine learning and deep learning.</p><p>PUSAT teams came first at the national robotics competition Yantra 3.0 in 2071 and second at Yantra 4.0 in 2072.</p></div></div></section>
<section class="band" id="gallery"><div class="wrap"><h2>Photos</h2>${gallery}</div></section>`,
});

page('/contact/', {
  title: 'Contact', desc: 'Address, phone, email and office hours for PUSAT, Biratnagar.',
  body: `<section class="band title"><div class="wrap"><h1>Contact</h1><p>Call or visit for admissions, results and records.</p></div></section>
<section class="band"><div class="wrap split"><dl class="contact"><dt>Phone</dt><dd>${site.phones.map(p => `<a href="${tel(p)}">${p}</a>`).join('<br>')}</dd><dt>Email</dt><dd><a href="mailto:${site.email}">${site.email}</a></dd><dt>Address</dt><dd>${esc(site.address)}<br><a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent('Purbanchal University School of Science and Technology Biratnagar')}">Find on Google Maps</a></dd><dt>Office hours</dt><dd>${esc(site.hours)}</dd></dl>
<img src="/img/building-800.webp" width="800" height="473" loading="lazy" alt="The PUSAT building seen from the garden"></div></section>`,
});

page('/404.html', {
  title: 'Page not found', desc: 'Page not found.',
  body: `<section class="band title"><div class="wrap"><h1>Page not found</h1><p>The address may have changed. Try <a href="/notices/">notices</a>, <a href="/programs/">programs</a> or the <a href="/">home page</a>.</p></div></section>`,
});

// Old WordPress addresses redirect to their new homes (Apache and LiteSpeed).
const moved = [['program/b-tech-in-ai', 'programs/btech-ai'], ['program/post-graduate-diploma-in-computer-applicationpgdca', 'programs/pgdca-it'], ['program/bachelor-in-computer-applicationbca', 'programs/bca-it'], ['program/master-in-computer-application-mca', 'programs/mca-it'], ['program/master-in-information-technology-mit', 'programs/mit'], ['program/bachelor-in-information-technology-bit', 'programs/bit'], ['program', 'programs'], ['(notice|news|result|category/.*)', 'notices'], ['(entrance|faq)', 'admissions'], ['gallery', 'about']];
writeFileSync(join(dist, '.htaccess'), `ErrorDocument 404 /404.html
Options -Indexes
<IfModule mod_headers.c>
Header set X-Content-Type-Options nosniff
Header set Referrer-Policy strict-origin-when-cross-origin
</IfModule>
RewriteEngine On
${moved.map(([a, b]) => `RewriteRule ^${a}/?$ /${b}/ [R=301,L]`).join('\n')}
`);
const urls = ['/', ...NAV.map(n => n[0]), ...programs.map(p => `/programs/${p.slug}/`)];
writeFileSync(join(dist, 'robots.txt'), site.preview ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nDisallow:\nSitemap: ${site.url}/sitemap.xml\n`);
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${site.url}${u}</loc></url>`).join('')}</urlset>\n`);
for (const f of walk(dist)) if (!made.has(relative(dist, f))) rmSync(f);
console.log(`Built ${urls.length + 1} pages into dist/`);
