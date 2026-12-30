// The chat button on every page. It matches words against the site's own data (chat-data.js, written by
// build.mjs) and shows what it finds. There is no AI and no key, and typed questions are not sent anywhere.
// Spoken questions use the browser's own speech service, which sends the sound to the browser's maker.

/* Understanding the question */
const PROGRAMS = [
  ['pgdca-it', /\bpgdca(it)?\b|पिजिडिसिए|पीजीडीसीए/], ['pgd-ai', /\bpgd ?ai\b|diploma.*(\bai\b|artificial)|(\bai\b|artificial).*diploma/], ['pgd-cs', /\bpgd ?cs\b|cyber/],
  ['btech-ai', /\bb ?tech\b|बिटेक|बीटेक|bachelor.*(\bai\b|artificial)|(\bai\b|artificial).*bachelor/],
  ['bca-it', /\b(bca(it)?|bcit|bc)(ma|ko)?\b|बिसिए|बीसीए|बिसीए/], ['bit', /\bbit(ma|ko)?\b|\b(beat|bid|be it)(?= (ma|makati|makoti|me|mein|main|may)\b)|\b(in|for) (beat|bid)\b|(^| )(बिट|बीट|बिटमा|बिटको)( |$)|बिआईटी|बीआईटी|बिआइटी/], ['mca-it', /\b(mca(it)?|mcit)(ma|ko)?\b|एमसिए|एमसीए/], ['mit', /\bmit(ma|ko)?\b|एमआईटी|एमआइटी/],
];
const LEVELS = [['Postgraduate diploma', /\bpgd\b|post ?graduate|diplomas?\b|डिप्लोमा/], ['Bachelor', /\bbachelors?\b|बैचलर|ब्याचलर|\bundergraduate\b|स्नातक(?!ोत्तर)/], ['Master', /\bmasters?\b|स्नातकोत्तर|मास्टर/]];
const ORDINALS = [/\b(1|1st|first|i|one)\b|पहिलो|पहला|पहले|प्रथम|फर्स्ट/, /\b(2|2nd|second|ii|two)\b|दोस्रो|दूसरा|दूसरे|द्वितीय|सेकंड/, /\b(3|3rd|third|iii|three)\b|तेस्रो|तीसरा|तीसरे|तृतीय|थर्ड/, /\b(4|4th|fourth|iv|four)\b|चौथो|चौथा|चौथे|चतुर्थ/, /\b(5|5th|fifth|v|five)\b|पाँचौ|पाँचवें|पांचवें|पांचवा|पञ्चम/, /\b(6|6th|sixth|vi|six)\b|छैटौ|छठौ|छठा|छठे/, /\b(7|7th|seventh|vii|seven)\b|सातौ|सातव/, /\b(8|8th|eighth|viii|eight)\b|आठौ|आठव/];
const ASK = {
  seats: /\b(seats?|quota|capacity|intake size|how many students)\b|सिट|सीट|शीट|शिट|(कितन\p{M}*|कति[\p{L}\p{M}]*|मेनी|मैनी) (?:जना |वटा )?(छात्र|स्टूडेंट|विद्यार्थी)/u,
  eligibility: /\b(eligib\w*|qualif\w*|require\w*|criteria|minimum|gpa|cgpa|percent\w*|who can|can i (apply|join|study)|yogyata)\b|योग्यता|एलिजिबिलिटी|पढ्न (के )+चाहिन्छ|कौन .*सकत/,
  length: /\b(how long|duration|length|how many (years|semesters)|barsa)\b|अवधि|हाउ लॉन्ग|हाउ लांग|ड्यूरेशन|(मेनी|मैनी) (ईयर|इयर|यर्स)|कति वर्ष|कितने (साल|वर्ष)/,
  careers: /\b(careers?|jobs?|scope|future|salary)\b|रोजगार|जॉब|जागिर|नौकरी|करियर/,
  fee: /\b(fees?|cost|price|tuition|shulka|sulka)\b|शुल्क|(^| )(फि|फी|फीस|फिस)( |$)|पैसा|खर्च/,
  syllabus: /\b(syllabus|syllabi|courses?|subjects?|semesters?|sem|curriculum|credits?|pathyakram)\b|पाठ्यक्रम|विषय|सेमेस्टर|सिलेबस|सब्जेक्ट|पढाइन्छ|पढ\u093c?ाया जात/,
  routine: /\b(routines?|exam (dates?|schedules?|timetable)|timetable)\b|रुटिन|रूटीन|टाइम ?टेबल|तालिका/,
  result: /\b(results?|merit list|natija)\b|नतिजा|नतीजा|रिजल्ट|परिणाम/,
  notice: /\b(notices?|news|announcements?|holidays?|suchana|latest)\b|सूचना|बिदा|छुट्टी|नोटिस/,
  entrance: /\b(entrance|exam)\b|परीक्षा|एंट्रेंस|इन्ट्रान्स/,
  apply: /\b(apply|application|admissions?|enrol\w*|join|form|deadline|last date|bharna)\b|भर्ना|अप्लाई|एप्लाई|अप्लाइ|आवेदन|फारम|फाराम|फॉर्म|एडमिशन|एड्मिसन|दाखिला|प्रवेश/,
  phone: /\b(phones?|call|mobile|telephone|numbers?|contact)\b|फोन|सम्पर्क|संपर्क|कॉन्टैक्ट|कॉन्टेक्ट|कांटेक्ट|कन्ट्याक्ट|मोबाइल|नंबर|नम्बर/,
  email: /\b(e ?mail|mail)\b|इमेल|ईमेल/,
  address: /\b(address|where|location|located|map|kaha|directions?)\b|ठेगाना|एड्रेस|अड्रेस|लोकेशन|व्हेयर|कहाँ|कहां|(^| )पता( |$)/,
  hours: /\b(hours|timing|open(ing)?|close[sd]?|office time)\b|समय|टाइम|आवर्स|ओपन|खुल|बंद|बन्द/,
  director: /\b(director|principal|head of|campus chief)\b|निर्देशक|निदेशक|डायरेक्टर|प्रमुख/,
  chart: /\b(charts?|graphs?(?! theory)|plot|diagram|visually|visual|visuali[sz]e|(?<!data )visuali[sz]ations?|(?:chat|chats|cart|carts|graft) (?:by|of|for)|(?:show|draw|see|display)(?: me)?(?: the| a)? (?:chat|cart|graft)|(?<!data )analytics|compare|comparison)\b|चार्ट|ग्राफ/,
  programs: /\b(programs?|programmes?|degrees?|faculties|what can i study|courses? (do you )?offer\w*|offer\w*)\b|कार्यक्रम|प्रोग्राम|कोर्स|पढ\u093c?ा(ई|य|त)/,
};
const STOP = new Set('a an the of in on for to is are was do does did i my me we you your it its this that and or at from with by about please tell show give list what which who when where how many much can could have has there any all pusat college school want know need find get see be will if not no yes ma ko ka ki cha chha kati'.split(' '));
// Program names as Chrome really writes them when they are spoken, with the endings Nepali adds. Tested with recorded
// voices (tests/heard.json): BIT comes out as "बीआइपी" or "भेट", MIT as "एनआइटी", PGD as "तीजीडि", "सिट छन्" as "शिक्षण".
const START = '(?<![\\p{L}\\p{M}])', IT = '( ?(आ[ईइ]|ऐ) ?[टतप][िी])', PGD = START + '[पबतट][िी] ?ज[िी] ?[डद][िी]';
const PLACE = '(?= ?(मा|में|मे|मै|को|का|की)(?![\\p{L}\\p{M}])| ?(प्रोग्राम|कार्यक्रम)| program|$)', SAID = '(?<=\\b(in|for|of|in the|इन) )';
const END = '(?=(मा|को|का|की|में|हरू)?(?![\\p{L}\\p{M}]))';
const LETTERS = [
  ['(?<=[a-z])(?=[\\u0900-\\u097f])', ''], [START + 'अनि(?=[बएपतम][िी]?[\\p{L}])', 'अनि'], ['सेम?न?[ेि]?स्ट[रल]|\\bsimister\\b', 'सेमेस्टर'], ['प[रठ]ाइन्छ|पढाइ छ', 'पढाइन्छ'], ['कसरी [बभ]नाउन(?= सक)', 'कसरी भर्ना हुन'], ['छात्र व्यक्ति', 'छात्रवृत्ति'],
  // Course names, where the sound alone (see byEar) is not enough.
  ['\\bwith(?= technolog)|' + START + '(वेब|वेभ|भेब)' + END, 'web'], ['(?<=technolog)i\\b', 'y'], [START + '(मेसिन|मेशिन|मशीन|मसिन)', 'machine'], ['\\bdiplun\\w+', 'deep learning'], [START + '([डद][िी]प)' + END, 'deep'],
  [START + '(डाटा|डेटा)' + END + '|' + START + '(दाता|ढाका)(?= (स्ट्रक्चर|माइ))', 'data'], [START + '(जाभा|जावा)' + END + '|' + START + 'जाँदा(?= प्रोग्राम)', 'java'], [START + 'टाइ[टथ]न' + END, 'python'], [START + 'क्लाउ[रड]' + END, 'cloud'],
  ['(?<=डिजिटल )नजि?ी?क?' + END, 'logic'], ['\\bnew me\\w+ (metal|met\\w+)', 'numerical methods'], ['\\bcri[cp]tography\\b', 'cryptography'], ['\\brtcial\\b', 'artificial'], ['\\bgrafice?\\b', 'graphics'], [START + '(माइक्रो|माईको) (?=प्रोसेसर)', 'माइक्रो'], ['माइक्रो +प्रोसेसर', 'microprocessor'], [START + 'मा[इई][नम]िङ' + END, 'mining'], [START + '(गणित|म्याथ|मैथ)' + END, 'mathematics'], [START + '(अंग्रेजी|अङ्ग्रेजी)(?= (विषय|कुन))', 'english'],
  [PGD + ' ?[सश][िी] ?[एऐय]स', 'pgd cs'], [PGD + ' ?[सश][िी] ?[एऐ]' + IT + '?', 'pgdca'], [PGD + ' ?[एऐ](?=मा| |$)(?! आ[ईइ])', 'pgd ai'], [PGD, 'pgd'],
  [START + '[बव][िी] ?[सश][िी] ?[एऐ](?![कस])' + IT + '?|' + START + '[बव][िी] ?[सश][िी]' + IT + '|' + START + '([बव][िी] ?[सश][िी] ?|बेसी ?)ए(?=क[ोीाे])', 'bca'],
  [START + '([बव][िी] ?[सश][िी]|bc) ?यत्रो ?ग्राम', 'bca program '],
  [START + '[बवड][िी]' + IT + '|' + START + '(भेट|बेट|बेड|बीट|बिट|वित|बी एड)' + PLACE, 'bit'],
  [START + '(एम|यम|एन) ?[सश][िी] ?[एऐ](?![कस])' + IT + '?|' + START + '(एम|यम|एन) ?[सश][िी]' + IT + '|' + START + '(एम|यम) ?[सश][िी] ?ए(?=क[ोीाे])', 'mca'],
  [START + '(एम|यम) ?[सश][िी] ?यत्रो ?ग्राम', 'mca program '],
  [START + '(एम|यम|एन)' + IT + '|' + START + '(मेघ|मेग|मिट|मित|मिट्टी|मी टीवी)' + PLACE, 'mit'],
  [SAID + '(meat|met|meth|mitt|amity|amit)\\b|' + SAID + 'mid\\b(?! ?(term|sem|day))', 'mit'], [SAID + 'bied\\b|\\b(bip|bied)(?= program)', 'bit'], ['\\b(bbc|nbc|bc) ?8+\\b|\\bbc ?id( problem)?\\b', 'bca'],
  ['(?<=(कति|वटा) ?)(सित|सीत|शित|शीत|शिख|सिख|शिक्ष(?!क)|सिक्छ)[\\p{L}\\p{M}]*', 'सिट'], ['(?<=कितन[\\p{M}]* )(सिम|सिठ|सीठ)[\\p{L}\\p{M}]*', 'सीट'], ['(?<=how many )seeds?( ?shoth\\w+)?\\b', 'seats'],
  [START + 'छात्रवृति', 'छात्रवृत्ति'], [START + '([बव][िी] ?टेक|बितेक)', 'btech'], [START + '(साइबर|साईबर)', 'cyber'], [START + '(आर्टिफिशियल|आर्टिफिसियल|एआ[ईइ]|ए आ[ईइ])', 'ai'], ['(?<=btech +)आ[ईइ](?=मा| |$)', 'ai'],
  ['\\bp ?g ?d ?c ?a\\b', 'pgdca'], ['\\bb c a\\b', 'bca'], ['\\bb i ?t\\b', 'bit'], ['\\bm c a\\b', 'mca'], ['\\bm i ?t\\b', 'mit'], ['\\bb tech\\b', 'btech'],
].map(([p, to]) => [new RegExp(p, 'gu'), ` ${to} `]);
const clean = s => LETTERS.reduce((t, [a, b]) => t.replace(a, b), plain(s)).replace(/\s+/g, ' ').trim();
const plain = s => s.normalize('NFC').replace(/\u095e|\u092b\u093c/g, 'फ').toLowerCase().replace(/[०-९]/g, d => '०१२३४५६७८९'.indexOf(d)).replace(/b\.\s?tech/g, 'btech').replace(/(?<=\b[a-z])\.(?=[a-z]\b)/g, '').replace(/[-–/]/g, ' ').replace(/[^\p{L}\p{M}\p{N}+ ]/gu, ' ').replace(/\s+/g, ' ').trim();
// Course titles are in English. Compare by sound, consonants only, so "अपरेटिङ सिस्टम" finds "Operating System".
const SOUND = { क: 'k', ख: 'k', ग: 'g', घ: 'g', च: 'c', छ: 'c', ज: 'j', झ: 'j', ट: 't', ठ: 't', त: 't', थ: 't', ड: 't', ढ: 't', द: 't', ध: 't', न: 'n', ण: 'n', ङ: 'n', ञ: 'n', 'ं': 'n', 'ँ': 'n', प: 'p', फ: 'f', ब: 'b', भ: 'b', व: 'b', म: 'm', र: 'r', ल: 'l', स: 's', श: 's', ष: 's' };
const once = s => s.replace(/(.)\1+/g, '$1');
const nepaliSound = s => once([...s.replace(/(मा|को|का|की|में|हरू)$/, '')].map(c => SOUND[c] || '').join(''));
const englishSound = s => once(s.replace(/ture/g, 'Cr').replace(/tion/g, 'sn').replace(/ph/g, 'f').replace(/ch/g, 'k').replace(/ck/g, 'k').replace(/ng\b/g, 'n').replace(/c(?=[eiy])/g, 's').replace(/[cq]/g, 'k').replace(/x/g, 'ks').replace(/g(?=[eiy])/g, 'j').replace(/z/g, 'j').replace(/d/g, 't').replace(/[vw]/g, 'b').replace(/[aeiouyh]/g, '').toLowerCase());
let sounds;
const byEar = (word, data) => {
  sounds ??= new Map(data.programs.flatMap(p => p.semesters.flatMap(s => s.courses.flatMap(c => clean(c.title).match(/[a-z]{4,}/g) || []))).map(w => [englishSound(w), w]));
  const k = nepaliSound(word);
  return k.length > 2 ? sounds.get(k) : undefined;
};
const words = s => clean(s).split(' ').filter(w => (w.length > 1 || w === 'c') && !STOP.has(w));
const same = (a, b) => a === b || (a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a)));

const DAY = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SEM = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];

/* The language of the answer. Hindi and Nepali share an alphabet, so count the words only one of them uses. */
const count = (s, r) => (s.match(r) || []).length;
const HINDI = /(?<=^| )(है|हैं|हूँ|हूं|था|क्या|कितन\p{M}*|कैसे|कब|की|का|में|से|कौन|कौन\p{M}+|बता\p{L}*\p{M}*|चाहिए|दिखा\p{L}*\p{M}*|मुझे|और|लिए|करें|करना|फीस|नतीजा|नौकरी|साल|दाखिला|महीने|ताज\p{M}*|आप|आपका)(?= |$)/gu;
const NEPALI = /(?<=^| )(छ|छन्|छैन\p{M}*|कति[\p{L}\p{M}]*|कसरी|कहिले|कुन|कती|कटी|कटि|काटी|कत्ति|मां|माँ|छह|छः|चन|छान|छां|वाटा|बटा|हरु|हरू|कोटी|माकोटी|मकोटी|ओटा|वटा|अनि|छन|हो|हुन्|हुनुहुन्छ|मलाई|देखाउ\p{L}*\p{M}*|देखाउनुहोस्|भन्नुहोस्|चाहिन्छ|सक्छु|गर्न|गर्ने|हुन्छ|सिट|सिटको|लागि|नतिजा|बिदा|भर्ना|फाराम|जागिर|ठेगाना|सम्पर्क|पछिल्ला|महिना)(?= |$)|(?<!डिप्लो)(?<=[\p{L}\p{M}])(मा|हरू|हरु|लाई|्छ|(?<!उस|इस|किस|जिस|आप|मुझ|तुम|हम|सब|उन|इन)को)(?= |$)/gu;
// English as a Hindi or Nepali listener spells it.
const ENGLISH = /(?<=^| )(हाउ|मेनी|मैनी|मच|व्हाट|वॉट|वाट|इज|आर|देयर|फॉर|फोर|द|हू|व्हेन|वेन|व्हेयर|वेयर|डज|डू|यू|मान्य|थेरे|वन|प्रोग्रामस|शो|टेल|प्लीज|हैव|ऑफ|कैन)(?= |$)/g;
const ROMAN = [['hi', /\b(kitn[aei]y?|kidney(?= seats?)|kya|hai|hain|kaise|mein|batao|bataiye|dikhao|dikhaiye|chahiye|kaun|kab|kahan)\b/], ['ne', /\b(kati|koti|ma ?koti|ma ?kati|haru|ma kathy|ma katy|ma cutty|chha|cha|chhan|chan|kasari|kahile|hunchha|malai|dekhau\w*|bhannus|kaha)\b/]];
/** 'en', 'hi' or 'ne'. `hint` settles short questions that could be either Hindi or Nepali. */
export function language(question, hint) {
  const q = plain(question);
  if (!/[\u0900-\u097f]/.test(q)) return ROMAN.find(([, r]) => r.test(q))?.[0] || 'en';
  const hi = count(q, HINDI) + count(q, /सीट/g) / 2, ne = count(q, NEPALI) + count(q, /(?<=^| )को(?= |$)/g) / 2;
  const en = count(q, ENGLISH);
  if (en > hi && en > ne) return 'en';
  return hi > ne ? 'hi' : ne > hi ? 'ne' : hint || 'ne';
}
// Nepali numbers in words, because a Hindi voice would read the digits in Hindi.
const NUMBERS = 'शून्य एक दुई तीन चार पाँच छ सात आठ नौ दस एघार बाह्र तेह्र चौध पन्ध्र सोह्र सत्र अठार उन्नाइस बीस एक्काइस बाइस तेइस चौबीस पच्चीस छब्बीस सत्ताइस अट्ठाइस उनन्तीस तीस एकतीस बत्तीस तेत्तीस चौँतीस पैँतीस छत्तीस सैँतीस अठतीस उनन्चालीस चालीस एकचालीस बयालीस त्रिचालीस चवालीस पैँतालीस छयालीस सतचालीस अठचालीस उनन्चास पचास एकाउन्न बाउन्न त्रिपन्न चउन्न पचपन्न छपन्न सन्ताउन्न अन्ठाउन्न उनन्साठी साठी एकसट्ठी बयसट्ठी त्रिसट्ठी चौसट्ठी पैँसट्ठी छयसट्ठी सतसट्ठी अठसट्ठी उनन्सत्तरी सत्तरी एकहत्तर बहत्तर त्रिहत्तर चौहत्तर पचहत्तर छयहत्तर सतहत्तर अठहत्तर उनासी असी एकासी बयासी त्रियासी चौरासी पचासी छयासी सतासी अठासी उनान्नब्बे नब्बे एकानब्बे बयानब्बे त्रियानब्बे चौरानब्बे पन्चानब्बे छयानब्बे सन्तानब्बे अन्ठानब्बे उनान्सय'.split(' ');
const inNepali = n => n < 100 ? NUMBERS[n] : n < 1000 ? `${NUMBERS[Math.floor(n / 100)]} सय${n % 100 ? ' ' + NUMBERS[n % 100] : ''}` : n < 100000 ? `${NUMBERS[Math.floor(n / 1000)]} हजार${n % 1000 ? ' ' + inNepali(n % 1000) : ''}` : String(n);
export const nepaliNumbers = s => s.replace(/[०-९]/g, d => '०१२३४५६७८९'.indexOf(d)).replace(/\d+(,\d+)*/g, n => inNepali(Number(n.replace(/,/g, ''))));
export const HELLO = {
  en: { text: 'Hello! Ask me about programs, seats, syllabus, admissions or notices.', chips: ['How many seats are in BIT?', 'Eligibility for BCA-IT', 'Latest notices', 'Show a chart of programs'] },
  hi: { text: 'नमस्ते! कार्यक्रम, सीट, सिलेबस, दाखिले या नोटिस के बारे में पूछिए।', chips: ['BIT में कितनी सीटें हैं?', 'BCA-IT के लिए योग्यता', 'ताज़ा नोटिस', 'सीटों का चार्ट दिखाइए'] },
  ne: { text: 'नमस्ते! कार्यक्रम, सिट, पाठ्यक्रम, भर्ना वा सूचनाबारे सोध्नुहोस्।', chips: ['BIT मा कति सिट छन्?', 'BCA-IT को योग्यता', 'पछिल्ला सूचना', 'सिटको चार्ट देखाउनुहोस्'] },
};
// Names of links, levels and notice types in Hindi and Nepali.
const NAMES = {
  Programs: ['कार्यक्रम', 'कार्यक्रमहरू'], 'More charts': ['और चार्ट', 'थप चार्ट'], 'All notices': ['सभी नोटिस', 'सबै सूचना'], Admissions: ['दाखिला', 'भर्ना'], Syllabus: ['सिलेबस', 'पाठ्यक्रम'],
  'Search the syllabus': ['सिलेबस में खोजें', 'पाठ्यक्रममा खोज्नुहोस्'], 'How to apply': ['आवेदन कैसे करें', 'आवेदन कसरी गर्ने'], 'Entrance form': ['प्रवेश परीक्षा का फॉर्म', 'प्रवेश परीक्षाको फाराम'], 'Contact page': ['संपर्क पेज', 'सम्पर्क पृष्ठ'],
  'About PUSAT': ['PUSAT के बारे में', 'PUSAT बारे'], Mathematics: ['गणित', 'गणित'], 'Mathematics and computing': ['गणित और कंप्यूटर', 'गणित र कम्प्युटर'],
  Bachelor: ['स्नातक', 'स्नातक'], Master: ['स्नातकोत्तर', 'स्नातकोत्तर'], 'Postgraduate diploma': ['पोस्टग्रेजुएट डिप्लोमा', 'स्नातकोत्तर डिप्लोमा'],
  Result: ['नतीजा', 'नतिजा'], 'Exam routine': ['परीक्षा रूटीन', 'परीक्षा तालिका'], Notice: ['नोटिस', 'सूचना'], Admission: ['दाखिला', 'भर्ना'],
};

/** Answers from `data` only. `seen` remembers the last program, so "and the fee?" works.
    `spoken` is the language chosen for the microphone: 'hi', 'ne', or 'any' to answer in the language heard. */
export function reply(question, data, seen = {}, spoken) {
  const q = clean(question), site = data.site, lang = spoken && spoken !== 'any' ? spoken : language(question, seen.lang || (spoken && 'hi'));
  if (lang !== 'en') seen.lang = lang;
  const L = (en, hi, ne) => lang === 'hi' ? hi : lang === 'ne' ? ne : en;
  const name = t => L(t, ...(NAMES[t] || [t, t])), examples = HELLO[lang].chips;
  const is = Object.fromEntries(Object.entries(ASK).map(([k, r]) => [k, r.test(q)]));
  const w = words(question);
  // "And in MIT?" or "no, only in MIT" asks the last question again.
  const KINDS = ['seats', 'fee', 'length', 'eligibility', 'careers', 'syllabus'], kind = KINDS.find(k => is[k]);
  if (kind) seen.kind = kind;
  else if (seen.kind && /^(अनि|होइन|और|नहीं|and|what about|how about|no)(?= )/.test(q) && PROGRAMS.some(([, r]) => r.test(q)) && !Object.entries(is).some(([k, on]) => on && k !== 'programs')) is[seen.kind] = true;
  // "Which program has the most seats?"
  if (is.seats && /\b(most|highest|maximum)\b|सबैभन्दा (धेरै|बढी)|सबसे (ज\u093c?्यादा|अधिक)/.test(q)) is.chart = true;
  const office = { t: L(`Call ${site.phones[0]}`, `कॉल करें ${site.phones[0]}`, `फोन गर्नुहोस् ${site.phones[0]}`), h: site.tel }, write = { t: site.email, h: 'mailto:' + site.email };
  const say = (text, more = {}) => ({ text, lang, ...more, ...(more.links && { links: more.links.map(l => ({ ...l, t: name(l.t) })) }) });
  if (!w.length && !/\d/.test(q) && !Object.values(is).some(Boolean)) return say(L('Please type a question about PUSAT, such as "How many seats are in BIT?"', 'कृपया PUSAT के बारे में सवाल लिखें, जैसे "BIT में कितनी सीटें हैं?"', 'कृपया PUSAT बारे प्रश्न लेख्नुहोस्, जस्तै "BIT मा कति सिट छन्?"'), { chips: examples });

  let carried = false, found = PROGRAMS.filter(([, r]) => r.test(q)).map(([s]) => s);
  if (found.includes('pgd-ai') && !/bachelor|btech/.test(q)) found = found.filter(s => s !== 'btech-ai');
  const level = !found.length && LEVELS.find(([, r]) => r.test(q))?.[0];
  if (!found.length && !level && /\b(ai|artificial intelligence)\b/.test(q)) found = ['btech-ai', 'pgd-ai'];
  const about = is.seats || is.eligibility || is.length || is.careers || is.fee || is.syllabus;
  // "seats in X" where X was not understood must not be answered for the program before it.
  const other = is.seats && (q.match(/^(?:अनि |और |र )*(.+?) ?(?:में|मा|मां|माँ)(?= |$)/u)?.[1] || q.match(/\b(?:in|for|of) (\w+)/)?.[1]);
  const elsewhere = other && !/^(त्यस|यस|त्यो|यो|इस|उस|इसी|उसी|it|its|that|this|the)$/u.test(other);
  if (!found.length && !level && about && !elsewhere && seen.program && (other || w.length <= 3 || /\b(it|its|that|this)\b/.test(q))) { found = [seen.program]; carried = true; }
  if (found.length === 1) seen.program = found[0];
  const list = data.programs.filter(p => found.length ? found.includes(p.slug) : !level || p.level === level);
  const one = list.length === 1 && list[0], named = found.length > 0 || Boolean(level);
  const pages = ps => ps.map(p => ({ t: p.code, h: `/programs/${p.slug}/` }));

  /* Small talk */
  if (/^(hi|hello|hey|namaste|namaskar|good (morning|afternoon|evening)|नमस्ते|नमस्कार)\b/.test(q) || /^(नमस्ते|नमस्कार|हाय|हैलो|हेलो|हलो|हेल्लो)( |$)/.test(q)) if (w.length <= (lang === 'en' ? 3 : 5) && !about) return say(HELLO[lang].text, { chips: examples });
  if (/\b(thanks?|thank you|dhanyabad)\b|धन्यवाद|थैंक|थ्याङ्क|शुक्रिया/.test(q) && w.length <= 3) return say(L('You are welcome!', 'आपका स्वागत है!', 'स्वागत छ!'));
  if (/\b(who|what) are you\b|\b(robot|chat ?bot|human)\b.*\byou\b|\bare you\b|(आप|तुम) कौन|तपाईं को हो|तपाई को हो/.test(q)) return say(L('I am an automatic helper, not a person. I find answers in the information published on this website.', 'मैं एक स्वचालित सहायक हूँ, इंसान नहीं। मैं इसी वेबसाइट की जानकारी से जवाब देता हूँ।', 'म स्वचालित सहायक हुँ, मानिस होइन। म यही वेबसाइटको जानकारीबाट जवाफ दिन्छु।'), { chips: examples });

  if (/नेपाली.*(आउँछ|बोल्|बुझ्)/.test(q) && lang === 'ne') return say('हो। नेपालीमा कार्यक्रम, सिट, पाठ्यक्रम, भर्ना वा सूचनाबारे सोध्नुहोस्।', { chips: examples });

  // A pause can cut a spoken question short.
  if (/^(how|how many|how much|हाउ|हाउ (मेनी|मैनी|मच)|कितन\p{M}*( है| हैं)?|कति( छ| छन्)?)$/u.test(q)) return say(L('How many of what? Please ask the whole question.', 'किसके बारे में? कृपया पूरा सवाल एक साथ पूछिए।', 'केको बारेमा? कृपया पूरा प्रश्न एकैपटक सोध्नुहोस्।'), { chips: examples, none: true });

  /* Charts. The numbers are counted here from the same data as the pages. */
  const tally = f => [...data.notices.reduce((m, n) => m.set(f(n), (m.get(f(n)) || 0) + 1), new Map())];
  const seatRows = ps => ps.map(p => [p.code, p.seats]).sort((a, b) => b[1] - a[1]);
  const seatChart = ps => ({ title: L('Seats a year', 'हर साल की सीटें', 'वार्षिक सिट'), label: L('Program', 'कार्यक्रम', 'कार्यक्रम'), rows: seatRows(ps) });
  const insights = { t: 'More charts', h: '/insights/' };
  if (is.chart && !is.syllabus) {
    if (is.notice || is.result) {
      const month = m => lang === 'en' ? m : new Date(Date.UTC(2020, MONTHS.indexOf(m), 1)).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'ne-NP', { month: 'long', timeZone: 'UTC' });
      const [raw, by] = /\bmonth|महीन|महिना/.test(q) ? [MONTHS.map((m, i) => [m, data.notices.filter(n => +n.date.slice(5, 7) === i + 1).length]), 'month'] : /\byear|साल|वर्ष/.test(q) ? [tally(n => n.date.slice(0, 4)).sort(), 'year'] : [tally(n => n.type).sort((a, b) => b[1] - a[1]), 'type'];
      const rows = raw.map(([t, n]) => [by === 'month' ? month(t) : name(t), n]), top = [...rows].sort((a, b) => b[1] - a[1])[0];
      const BY = { month: ['महीने', 'महिना'], year: ['साल', 'वर्ष'], type: ['प्रकार', 'प्रकार'] }[by];
      return say(L(`${data.notices.length} notices by ${by}. The most, ${top[1]}, are ${by === 'month' ? 'in' : by === 'year' ? 'from' : 'of type'} ${top[0]}.`, `कुल ${data.notices.length} नोटिस। सबसे ज़्यादा: ${top[0]} (${top[1]})।`, `जम्मा ${data.notices.length} सूचना। सबैभन्दा धेरै: ${top[0]} (${top[1]})।`), { chart: { title: L(`Notices by ${by}`, `${BY[0]} के हिसाब से नोटिस`, `${BY[1]} अनुसार सूचना`), label: L(by, ...BY), rows }, links: [insights] });
    }
    if (/\blevels?\b|स्तर|तह/.test(q)) {
      const rows = LEVELS.map(([l]) => [l, data.programs.filter(p => p.level === l).reduce((n, p) => n + p.seats, 0)]).sort((a, b) => b[1] - a[1]);
      const all = rows.reduce((n, r) => n + r[1], 0), [first, k] = rows[0];
      return say(L(`Of ${all} seats a year, ${k} are at ${first.toLowerCase()} level.`, `हर साल की ${all} सीटों में से ${k} ${name(first)} स्तर पर हैं।`, `वार्षिक ${all} सिटमध्ये ${k} ${name(first)} तहमा छन्।`), { chart: { title: L('Seats by level', 'स्तर के हिसाब से सीटें', 'तह अनुसार सिट'), label: L('Level', 'स्तर', 'तह'), rows: rows.map(([l, n]) => [name(l), n]) }, links: [insights] });
    }
    const rows = seatRows(list), most = rows.filter(r => r[1] === rows[0][1]).map(r => r[0]).join(' and ');
    const total = rows.reduce((n, r) => n + r[1], 0), leaders = rows.filter(r => r[1] === rows[0][1]).map(r => r[0]);
    if (rows.length > 1 && lang !== 'en') return say(L('', `${rows.length} कार्यक्रम, हर साल कुल ${total} सीटें। सबसे ज़्यादा: ${leaders.join(', ')} (${rows[0][1]})।`, `${rows.length} कार्यक्रम, वार्षिक जम्मा ${total} सिट। सबैभन्दा धेरै: ${leaders.join(', ')} (${rows[0][1]})।`), { chart: seatChart(list), links: [{ t: 'Programs', h: '/programs/' }, insights] });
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
    return { missed, rows: rows.slice(0, 5).map(n => ({ t: `${DAY(n.date)}: ${n.title}`, h: n.files[0], note: n.files.length ? '' : L('No file attached. Ask the office.', 'कोई फ़ाइल नहीं है। कार्यालय से पूछें।', 'फाइल छैन। कार्यालयमा सोध्नुहोस्।') })), total: rows.length };
  };
  const showNotices = (type, label) => {
    const r = noticeList(type), all = { t: 'All notices', h: '/notices/' };
    if (!r.rows.length) return say(L(`I found no ${label} on the notices page.`, 'नोटिस पेज पर ऐसा कुछ नहीं मिला।', 'सूचना पृष्ठमा त्यस्तो केही भेटिएन।'), { links: [all, office] });
    return say(r.missed ? L(`I found no ${label} matching those words. These are the latest:`, 'इन शब्दों से कुछ नहीं मिला। सबसे नए ये हैं:', 'यी शब्दसँग मिल्ने केही भेटिएन। पछिल्ला यी हुन्:') : lang !== 'en' ? L('', 'ये नोटिस मिले:', 'यी सूचना भेटिए:') : r.rows.length === 1 ? `I found this ${label === 'notices' ? 'notice' : 'one'}:` : `Newest first, ${r.total > 5 ? `5 of ${r.total}` : r.total} ${label}:`, { items: r.rows, links: [all] });
  };
  if (is.result) return showNotices('Result', 'results');
  if (is.routine) return showNotices('Exam routine', 'exam routines');
  if (is.notice) return showNotices('', 'notices');

  /* Facts about the college */
  if (is.director) return say(L(`The Director is ${site.director}. To reach the office, call ${site.phones[0]}.`, `निदेशक: ${site.director}। कार्यालय का फोन: ${site.phones[0]}।`, `निर्देशक: ${site.director}। कार्यालयको फोन: ${site.phones[0]}।`), { links: [office, write] });
  // Things people ask about that the site does not cover: "hostel facility" must not answer with the labs.
  const absent = /\b(hostels?|bus|transport\w*|canteens?|food|sports?|parking|gym|loans?)\b|छात्रावास|होस्टल|हॉस्टल|क्यान्टिन|कैंटीन|पार्किङ|पार्किंग/.test(q);
  if (absent && lang !== 'en') return say(L('', `इस वेबसाइट पर इसकी जानकारी नहीं है। कार्यालय से पूछें: ${site.phones[0]}।`, `यो वेबसाइटमा यसबारे जानकारी छैन। कार्यालयमा सोध्नुहोस्: ${site.phones[0]}।`), { links: [office, write] });
  const faq = !absent && data.faq.find(f => f.words.split(' ').some(k => w.includes(k)) || (f.also && new RegExp(f.also).test(q)));
  if (faq && !(named && about && !/scholarship/.test(faq.words))) return say(L(faq.text, faq.hi || faq.text, faq.ne || faq.text), { links: (faq.links || [faq.link]).map(([t, h]) => ({ t, h })) });

  /* Facts about programs */
  const fit = c => L(`Eligibility for ${c}`, `${c} के लिए योग्यता`, `${c} को योग्यता`), study = c => L(`${c} syllabus`, `${c} का सिलेबस`, `${c} को पाठ्यक्रम`);
  const term = (c, n) => L(`${c} semester ${n}`, `${c} का सेमेस्टर ${n}`, `${c} को सेमेस्टर ${n}`), points = n => L(`${n} credits`, `${n} क्रेडिट`, `${n} क्रेडिट`);
  const whichOne = L('Which program do you mean?', 'कौन सा कार्यक्रम?', 'कुन कार्यक्रम?');
  const lines = f => ({ items: list.map(p => ({ t: `${p.code}: ${f(p)}`, h: `/programs/${p.slug}/` })) });
  if (is.seats) {
    const sum = list.reduce((n, p) => n + p.seats, 0);
    const about = !named && q.match(/^(.+?) ?(?:में|मा|मां|माँ)(?= |$)/u)?.[1] || !named && q.match(/\b(?:in|for|of) (?!all\b|total|pusat|the\b|each|every|programs?\b|a year|this|your|there)(\w+)/)?.[1];
    if (about && !/^(अनि |और |र )*(कुल|जम्|जम्मा|सभी|सबै|सब|यहाँ|यहां|कॉलेज|कलेज|क्याम्पस|पु[\p{L}\p{M}]*|pusat|college|कार्यक्रम|प्रोग्राम|हर [\p{L}\p{M}]+|साल|वर्ष)$/u.test(about)) return say(L(`I did not catch the program name. All ${list.length} programs together have ${sum} seats a year:`, `कार्यक्रम का नाम समझ नहीं आया। सभी ${list.length} कार्यक्रमों में कुल ${sum} सीटें हैं:`, `कार्यक्रमको नाम बुझिएन। सबै ${list.length} कार्यक्रममा जम्मा ${sum} सिट छन्:`), { chart: seatChart(list), none: true });
    if (one) return say(L(`${one.code} has ${one.seats} seats a year. Confirm with the office before applying.`, `${one.code} में हर साल ${one.seats} सीटें हैं। आवेदन से पहले कार्यालय से पक्का कर लें।`, `${one.code} मा वार्षिक ${one.seats} सिट छन्। भर्ना अघि कार्यालयमा पक्का गर्नुहोस्।`), { links: pages(list) });
    return say(L(`There are ${sum} seats a year${level ? ` at ${level.toLowerCase()} level` : found.length ? ' in these programs' : ' in all'}:`, `${level ? name(level) + ' स्तर पर ' : found.length ? 'इन कार्यक्रमों में ' : ''}हर साल कुल ${sum} सीटें हैं:`, `${level ? name(level) + ' तहमा ' : found.length ? 'यी कार्यक्रममा ' : ''}वार्षिक जम्मा ${sum} सिट छन्:`), { chart: seatChart(list), links: [{ t: 'Programs', h: '/programs/' }] });
  }
  if (is.fee) {
    const paid = list.filter(p => p.fee), form = L(data.formFee, data.formFeeHi, data.formFeeNe);
    const bits = named && paid.length ? paid.map(p => L(`The first-semester fee for ${p.code} was ${p.fee} in 2081/082.`, `2081/082 में ${p.code} के पहले सेमेस्टर की फीस ${p.fee} थी।`, `२०८१/०८२ मा ${p.code} को पहिलो सेमेस्टरको शुल्क ${p.fee} थियो।`)) : named ? [L(`The website does not list a semester fee for ${list.map(p => p.code).join(', ')}.`, `वेबसाइट पर ${list.map(p => p.code).join(', ')} की सेमेस्टर फीस नहीं दी गई है।`, `वेबसाइटमा ${list.map(p => p.code).join(', ')} को सेमेस्टर शुल्क दिइएको छैन।`)] : [L('The website lists a first-semester fee only for MCA-IT and MIT.', 'वेबसाइट पर पहले सेमेस्टर की फीस केवल MCA-IT और MIT की दी गई है।', 'वेबसाइटमा पहिलो सेमेस्टरको शुल्क MCA-IT र MIT को मात्र दिइएको छ।')];
    return say(`${bits.join(' ')} ${form} ${L('Ask the office for current fees.', 'अभी की फीस कार्यालय से पूछें।', 'हालको शुल्क कार्यालयमा सोध्नुहोस्।')}`, { links: [{ t: 'Admissions', h: '/admissions/' }, office] });
  }
  const time = p => L(`${p.length}, ${p.terms}`, `${parseInt(p.length)} साल, ${parseInt(p.terms)} सेमेस्टर`, `${parseInt(p.length)} वर्ष, ${parseInt(p.terms)} सेमेस्टर`);
  if (is.length) return one ? say(L(`${one.code} takes ${one.length}, in ${one.terms}.`, `${one.code} की अवधि: ${time(one)}।`, `${one.code} को अवधि: ${time(one)}।`), { links: pages(list) }) : say(L('How long each program takes:', 'हर कार्यक्रम की अवधि:', 'हरेक कार्यक्रमको अवधि:'), lines(time));
  if (is.careers && named) return one ? say(one.careers ? L(`${one.code} can lead to jobs such as:`, `${one.code} के बाद ऐसी नौकरियाँ मिल सकती हैं:`, `${one.code} पछि यस्ता जागिर पाउन सकिन्छ:`) : L(`The website does not list careers for ${one.code}.`, `वेबसाइट पर ${one.code} के करियर की जानकारी नहीं है।`, `वेबसाइटमा ${one.code} को करियरबारे जानकारी छैन।`), { items: (one.careers || []).map(t => ({ t })), links: pages(list) }) : say(L('Open a program to see where it can lead.', 'करियर देखने के लिए कार्यक्रम खोलें।', 'करियर हेर्न कार्यक्रम खोल्नुहोस्।'), { links: pages(list) });
  const eligible = is.eligibility || (is.apply && named && /\bcan i\b|\bwho\b/.test(q));
  if (eligible) return one ? say(L(`To apply for ${one.code} you need:`, `${one.code} में आवेदन के लिए योग्यता (आधिकारिक शर्तें अंग्रेज़ी में):`, `${one.code} मा आवेदनका लागि योग्यता (आधिकारिक सर्त अंग्रेजीमा):`), { items: one.eligibility.map(t => ({ t })), links: pages(list) }) : say(L('Each program has its own rules. Which one do you mean?', 'हर कार्यक्रम के नियम अलग हैं। कौन सा कार्यक्रम?', 'हरेक कार्यक्रमका नियम फरक छन्। कुन कार्यक्रम?'), { chips: list.map(p => fit(p.code)) });

  /* Courses */
  const sems = /\b(sem|semesters?|years?)\b|सेमेस्टर|वर्ष/.test(q) ? ORDINALS.flatMap((r, i) => r.test(q) ? [i + 1] : []) : [];
  const byYear = sems.length && /\byears?\b|वर्ष/.test(q) && !/\bsem/.test(q) && !/सेमेस्टर/.test(q);
  const want = byYear ? sems.flatMap(y => [y * 2 - 1, y * 2]) : sems;
  if (want.length && one) {
    const rows = one.semesters.filter(s => want.includes(s.n)).flatMap(s => s.courses.map(c => ({ ...c, n: s.n })));
    const label = want.map(n => SEM[n]).filter(Boolean).join(' and ');
    return rows.length ? say(L(`${one.code}, ${label} semester:`, `${one.code}, सेमेस्टर ${want.join(', ')}:`, `${one.code}, सेमेस्टर ${want.join(', ')}:`), { items: rows.map(c => ({ t: c.title + (c.credits ? ` (${points(c.credits)})` : ''), h: c.file })), links: [{ t: study(one.code), h: `/programs/${one.slug}/#syllabus` }] })
      : say(L(`${one.code} has ${one.terms}, so I found no courses for that.`, `${one.code} में ${parseInt(one.terms)} सेमेस्टर हैं, इसलिए इसका कोई विषय नहीं मिला।`, `${one.code} मा ${parseInt(one.terms)} सेमेस्टर छन्, त्यसैले यसको विषय भेटिएन।`), { links: [{ t: study(one.code), h: `/programs/${one.slug}/#syllabus` }] });
  }
  if (want.length && !one) return say(whichOne, { chips: list.filter(p => p.semesters.length >= want[0]).map(p => byYear ? L(`${p.code} year ${sems[0]}`, `${p.code} का वर्ष ${sems[0]}`, `${p.code} को वर्ष ${sems[0]}`) : term(p.code, want[0])) });

  const generic = /^(syllabus|syllabi|courses?|subjects?|semesters?|sem|curriculum|credits?|programs?|programmes?|bca|bit|btech|pgdca|pgd|mca|mit|cs|ai|teach|taught|study|learn|offer\w*|degrees?|bachelors?|masters?|diplomas?|class|classes|first|second|third|download|file|files|open)$/;
  const which = /which semester|कुन ?सेमेस्टर|(किस|कौन \p{M}*से?) ?सेमेस्टर/u.test(q);
  const spokenNames = w.flatMap(x => /[\u0900-\u097f]/.test(x) ? byEar(x, data) || [] : []).filter((x, i, all) => x !== 'computer' || all.length > 1);
  const aiCourse = which && /\bintelligence\b|इन्टेलिजेन्स/.test(q) && /\b(ai|artificial)\b/.test(q);
  const topic = aiCourse ? ['artificial', 'intelligence'] : w.filter(x => !/[\u0900-\u097f]/.test(x) && !/^(kitn[aei]|hai|hain|kya|batao|dikhao|chha|chhan|chan|kaise|kasari|mein|me)$/.test(x) && !generic.test(x) && !(found.length && /^(artificial|intelligence|cyber|security)$/.test(x))).concat(spokenNames.filter(x => !generic.test(x) && !(found.length && /^(cyber|security)$/.test(x))));
  const courses = topic.length ? (carried || aiCourse ? data.programs : list).flatMap(p => p.semesters.flatMap(s => s.courses.map(c => ({ ...c, n: s.n, p })))) : [];
  const score = c => { const t = clean(`${c.title} ${c.code || ''}`).split(' '); return topic.filter(x => t.some(y => same(x, y))).length; };
  const top = Math.max(0, ...courses.map(score));
  if (top && (top === topic.length || (top >= 2 && top * 2 > topic.length) || (is.syllabus && top * 2 >= topic.length))) {
    const near = courses.filter(c => score(c) === top), exact = near.filter(c => { const t = clean(c.title).split(' '); return topic.every(x => t.includes(x)); }), rows = exact.length ? exact : near;
    return say(lang !== 'en' ? L('', `${rows.length} विषय मिले:`, `${rows.length} विषय भेटिए:`) : rows.length > 8 ? `I found ${rows.length} courses. The first 8:` : rows.length === 1 ? 'I found this course:' : `I found ${rows.length} courses:`, { items: rows.slice(0, 8).map(c => ({ t: `${c.title}, ${L(`${c.p.code} semester ${c.n}`, `${c.p.code} सेमेस्टर ${c.n}`, `${c.p.code} सेमेस्टर ${c.n}`)}${c.credits ? `, ${points(c.credits)}` : ''}`, h: c.file || `/programs/${c.p.slug}/#syllabus` })), links: [{ t: 'Search the syllabus', h: '/syllabus/' }] });
  }
  if (is.syllabus && one && !topic.length && !(carried && which)) return say(L(`${one.code} has ${one.terms}. Choose one:`, `${one.code} में ${parseInt(one.terms)} सेमेस्टर हैं। एक चुनें:`, `${one.code} मा ${parseInt(one.terms)} सेमेस्टर छन्। एउटा छान्नुहोस्:`), { chips: one.semesters.map(s => term(one.code, s.n)), links: [{ t: study(one.code), h: `/programs/${one.slug}/#syllabus` }] });
  if (is.syllabus && !topic.length && !is.programs) return say(whichOne, { chips: list.map(p => study(p.code)), links: [{ t: 'Syllabus', h: '/syllabus/' }] });

  /* Applying, then contact details */
  if (is.apply || (is.entrance && !is.phone)) return say(L(`${site.intake.text} Entry to every program is by the Purbanchal University entrance exam, then the merit list.`, `${site.intake.hi || site.intake.text} हर कार्यक्रम में दाखिला पूर्वाञ्चल विश्वविद्यालय की प्रवेश परीक्षा और फिर मेरिट लिस्ट से होता है।`, `${site.intake.ne || site.intake.text} हरेक कार्यक्रममा भर्ना पूर्वाञ्चल विश्वविद्यालयको प्रवेश परीक्षा र त्यसपछि योग्यता सूचीबाट हुन्छ।`), { links: [{ t: 'How to apply', h: '/admissions/' }, { t: 'Entrance form', h: site.apply }] });
  if (is.hours) return say(L(`Office hours: ${site.hours}`, `कार्यालय का समय: ${site.hoursHi || site.hours}`, `कार्यालय समय: ${site.hoursNe || site.hours}`), { links: [office] });
  if (is.email) return say(L(`Email: ${site.email}`, `ईमेल: ${site.email}`, `इमेल: ${site.email}`), { links: [write] });
  if (is.address) return say(L(`PUSAT is at ${site.address}.`, `पता: ${site.address}`, `ठेगाना: ${site.address}`), { links: [{ t: 'Contact page', h: '/contact/' }] });
  if (is.phone) return say(L(`Phone: ${site.phones.join(', ')}. Email: ${site.email}.`, `फोन: ${site.phones.join(', ')}। ईमेल: ${site.email}`, `फोन: ${site.phones.join(', ')}। इमेल: ${site.email}`), { links: [office, { t: 'Contact page', h: '/contact/' }] });
  if (one && w.length <= (lang === 'en' ? 4 : 6)) return say(L(`${one.name} (${one.code}). ${one.about} It has ${one.seats} seats.`, `${one.name} (${one.code}): ${name(one.level)} स्तर, ${time(one)}, हर साल ${one.seats} सीटें।`, `${one.name} (${one.code}): ${name(one.level)} तह, ${time(one)}, वार्षिक ${one.seats} सिट।`), { links: pages(list), chips: [fit(one.code), study(one.code)] });
  if (is.programs || named) return say(L(level ? `${level} programs at PUSAT:` : found.length ? 'These programs match:' : `PUSAT offers ${list.length} programs:`, `PUSAT में ${level ? name(level) + ' स्तर के ' : ''}${list.length} कार्यक्रम${found.length ? ' मिले' : ' हैं'}:`, `PUSAT मा ${level ? name(level) + ' तहका ' : ''}${list.length} कार्यक्रम${found.length ? ' भेटिए' : ' छन्'}:`), { ...lines(p => p.name), chart: list.length > 1 ? seatChart(list) : undefined });

  /* Last try: words in notice titles */
  if (topic.length) {
    const r = data.notices.map(n => [topic.filter(x => clean(n.title).split(' ').some(y => same(x, y))).length, n]).filter(([k]) => k === topic.length);
    if (r.length) return say(L('I found this on the notices page:', 'नोटिस पेज पर यह मिला:', 'सूचना पृष्ठमा यो भेटियो:'), { items: r.slice(0, 5).map(([, n]) => ({ t: `${DAY(n.date)}: ${n.title}`, h: n.files[0] })), links: [{ t: 'All notices', h: '/notices/' }] });
  }
  return say(L(`I could not find that on this website. Try other words, or ask the office on ${site.phones[0]}.`, `इस वेबसाइट पर इसका जवाब नहीं मिला। दूसरे शब्दों में पूछें, या कार्यालय से पूछें: ${site.phones[0]}।`, `यो वेबसाइटमा यसको जवाफ भेटिएन। अर्को शब्दमा सोध्नुहोस्, वा कार्यालयमा सोध्नुहोस्: ${site.phones[0]}।`), { links: [office, write], chips: examples, none: true });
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
  // The browser listens for one language at a time. "any" listens in Nepali, which
  // also writes down English and Hindi (the Hindi one garbles Nepali), and tries Hindi once after a question it did not understand.
  const mics = [['any', 'Speak', 'Speak in English, Nepali or Hindi'], ['en', 'English', 'Speak in English'], ['ne', 'नेपाली', 'नेपालीमा बोल्नुहोस्'], ['hi', 'हिन्दी', 'हिन्दी में बोलिए']].map(([l, textContent, name]) => {
    const b = make('button', { type: 'button', textContent, lang: l === 'any' ? 'en' : l, title: 'Ask by voice. Your browser turns speech into text and may send the sound to its maker.' });
    b.setAttribute('aria-label', name); b.dataset.lang = l; return b;
  });
  const stop = make('button', { type: 'button', id: 'chat-stop', className: 'on', textContent: 'End voice', hidden: true });
  const state = make('strong', { id: 'chat-state', hidden: true });
  const only = make('span', { textContent: 'or only' });
  const voice = make('div', { className: 'chat-voice' }, mics[0], only, ...mics.slice(1), state, stop), heard = make('span', { id: 'chat-heard' });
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
  const mine = text => log.appendChild(make('p', { className: 'chat-me', textContent: text }));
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
    if (a.lang) d.lang = a.lang;
    log.append(d);
    return d;
  }
  async function ask(text, spoken, others = []) {
    text = text.trim();
    if (!text) return;
    if (!spoken) hush();
    let a, bubble = mine(text);
    try {
      data ??= (await import('./chat-data.js' + new URL(import.meta.url).search)).default;
      // The browser offers several guesses at what it heard: take the first one the site can answer.
      const heardAs = [text, ...others].find(t => !reply(t, data, { ...seen }, spoken).none) || text;
      if (heardAs !== text) bubble.textContent = text = heardAs;
      a = reply(text, data, seen, spoken && spoken !== 'en' ? spoken : undefined); past.push([text, a]); keep(); }
    catch (e) { console.error(e); a = { text: 'The answers could not be loaded. Check your connection and try again.' }; }
    log.scrollTop += theirs(a).previousSibling.getBoundingClientRect().top - log.getBoundingClientRect().top - 8;
    if (spoken) { if (talk) talk.ear = a.none && talk.ear === 'ne' ? 'hi' : 'ne'; speak(a); }
  }

  /* Voice. Hidden where the browser has no speech recognition, such as Firefox. */
  const Hear = window.SpeechRecognition || window.webkitSpeechRecognition, say = window.speechSynthesis;
  // Pressing a language starts a conversation: listen, answer aloud, listen again, until the visitor ends it.
  // The microphone also goes off by itself after about three minutes in which nobody speaks.
  let ear, talk, quiet = 0, utterance;
  const QUIET = 20; // silences in a row, of about eight seconds each
  const idle = () => {
    const on = Boolean(talk || say?.speaking);
    stop.hidden = state.hidden = !on; only.hidden = on; mics.forEach(b => { b.hidden = on; });
    state.textContent = ear ? 'Listening' : 'Answering'; state.classList.toggle('live', Boolean(ear));
  };
  function hush() { talk = null; const e = ear; ear = null; e?.abort(); say?.cancel(); heard.textContent = ''; idle(); }
  function speak(a) {
    const turn = talk; let done = false, late;
    const next = () => { clearTimeout(late); if (done) return; done = true; if (turn && talk === turn && !ear) setTimeout(() => { if (talk === turn && !ear) listen(); }, 250); };
    // The Hindi and Nepali voices can read English names, but long English sentences are only shown.
    const items = (a.items || []).map(i => i.t).filter(t => a.lang === 'en' || t.length < 90).slice(0, 5), text = [a.text, ...items].join('. ').replace(/https?:\S+/g, '')
      .replace(/\b0\d\d-\d{6}\b|\b9\d{9}\b/g, n => [...n.replace('-', '')].join(' ')); // telephone numbers digit by digit
    const want = a.lang === 'hi' ? ['hi'] : a.lang === 'ne' ? ['ne', 'hi'] : ['en'], all = say?.getVoices() || [];
    const v = want.map(l => all.find(x => x.lang.toLowerCase().startsWith(l))).find(Boolean);
    heard.textContent = '';
    if (!say || (!v && want[0] !== 'en')) return void setTimeout(next, 2500); // no voice for this language: leave time to read
    const u = utterance = new SpeechSynthesisUtterance(a.lang === 'ne' ? nepaliNumbers(text) : text);
    if (v) u.voice = v;
    u.lang = v?.lang || 'en-US'; u.onend = u.onerror = () => { idle(); next(); };
    say.speak(u); idle();
    late = setTimeout(() => { if (!done) { if (talk === turn) say.cancel(); next(); } }, 6000 + u.text.length * 130); // some voices never report that they finished
  }
  const LISTENING = { any: 'Ask in English, नेपाली or हिन्दी.', en: 'Ask your question.', ne: 'प्रश्न सोध्नुहोस्।', hi: 'सवाल पूछिए।' };
  const TROUBLE = { 'not-allowed': 'The microphone is blocked. Allow it from the icon beside the web address, then try again.', 'service-not-allowed': 'This browser does not allow voice here. Please type.', 'audio-capture': 'No microphone was found.', 'no-speech': 'Nobody spoke for a while, so the microphone is off. Press Speak to talk again.', 'language-not-supported': 'This browser cannot hear that language. Choose another, or type.', network: 'The voice service could not be reached. Please type.' };
  if (!Hear) voice.hidden = true;
  function listen() {
    const turn = talk, e = ear = new Hear();
    let text = '', problem = '', others = [];
    const began = Date.now();
    const end = why => { const at = document.activeElement === stop; talk = null; idle(); heard.textContent = why; if (at) mics.find(b => b.dataset.lang === turn.lang).focus(); };
    e.lang = { any: turn.ear === 'ne' ? 'ne-NP' : 'hi-IN', en: 'en-IN', ne: 'ne-NP', hi: 'hi-IN' }[turn.lang]; e.interimResults = true; e.maxAlternatives = 5;
    e.onresult = v => { text = [...v.results].map(x => x[0].transcript).join(' '); others = v.results.length === 1 ? [...v.results[0]].slice(1).map(x => x.transcript) : []; heard.textContent = text; };
    e.onerror = v => { problem = v.error; };
    e.onend = () => {
      if (ear !== e) return; // stopped by the visitor
      ear = null;
      if (text) { quiet = turn.slips = 0; heard.textContent = ''; ask(text, turn.lang, others); }
      else if ((!problem || problem === 'no-speech') && ++quiet < QUIET) setTimeout(() => { if (talk === turn && !ear) listen(); }, Date.now() - began < 1000 ? 1000 : 100);
      else if (/^(aborted|network)$/.test(problem) && ++turn.slips < 4) setTimeout(() => { if (talk === turn && !ear) listen(); }, 1000);
      else end(problem ? TROUBLE[problem] || 'Voice did not work. Please try again or type.' : TROUBLE['no-speech']);
    };
    try { e.start(); heard.textContent = LISTENING[turn.lang]; idle(); }
    catch { ear = null; end('Voice did not work. Please type.'); }
  }
  for (const b of mics) b.onclick = () => { hush(); quiet = 0; talk = { slips: 0, lang: b.dataset.lang, ear: 'ne' }; seen.lang = /hi|ne/.test(talk.lang) ? talk.lang : undefined; if (HELLO[talk.lang]) remember(talk.lang); listen(); stop.focus(); };
  stop.onclick = () => { const l = talk?.lang; hush(); heard.textContent = ''; (mics.find(b => b.dataset.lang === l) || mics[0]).focus(); };
  let tongue = 'en';
  const remember = l => { tongue = l; try { localStorage.setItem(KEY + '-lang', l); } catch {} };
  try { const l = localStorage.getItem(KEY + '-lang')?.slice(0, 2); if (HELLO[l]) tongue = l; } catch {}
  say?.getVoices(); // the list loads on first request
  addEventListener('pagehide', hush);
  const hello = () => theirs({ ...HELLO[tongue], lang: tongue });
  async function show(on) {
    box.hidden = !on; open.setAttribute('aria-expanded', on);
    try { sessionStorage.setItem(KEY + '-open', on ? 1 : ''); } catch {}
    if (!on) { hush(); heard.textContent = ''; return open.focus(); }
    if (!log.childElementCount) {
      hello();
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
