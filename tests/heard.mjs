// What Chrome really heard when recorded voices asked these questions, and the answer each must get.
// Run after `node build.mjs`: node tests/heard.mjs
import { readFileSync } from 'node:fs';
import { reply } from '../dist/chat.js';
const data = (await import('../dist/chat-data.js')).default;
const cases = JSON.parse(readFileSync(new URL('heard.json', import.meta.url), 'utf8'));
let wrong = 0;
for (const { expect, lang, heard, mode = 'any' } of cases) {
  const said = heard.find(t => !reply(t, data, {}, mode).none) || heard[0], a = reply(said, data, {}, mode), all = [a.text, ...(a.items || []).map(i => i.t)].join(' ');
  if (a.none || a.lang !== lang || !all.includes(expect) || a.items?.length > 8) { wrong++; console.log('WRONG', expect, lang, '<', said, '>', a.lang, a.text.slice(0, 90)); }
}
// "And in X?" repeats the last kind of question.
for (const [said, expect] of [['अनिबिसिएटिमा', /BCA-IT.*60/], ['होइन एनआइटीमा मात्रै', /MIT.*30/], ['and in mca', /MCA-IT.*33/]]) {
  const seen = {}; reply('BIT मा कति सिट छन्', data, seen, 'any');
  const a = reply(said, data, seen, 'any'); if (!expect.test(a.text) || !/सिट|सीट|seats/.test(a.text) || /तह/.test(a.text)) { wrong++; console.log('WRONG follow-up', said, '>', a.text.slice(0, 90)); }
}
// After a question about MIT: a name that was not understood must not get MIT's seats, but "that one" must.
for (const [said, mit] of [['सीसीएमा कतिवटा सिटहरू', false], ['how many seats in xyz', false], ['how many seats in all', false], ['त्यसमा कति सिट छन्', true], ['उसमें कितनी सीटें हैं', true], ['how many seats', true]]) {
  const seen = {}; reply('MIT मा कति सिट छन्', data, seen, 'any');
  if (/MIT.*30/.test(reply(said, data, seen, 'any').text) !== mit) { wrong++; console.log('WRONG after MIT', said, '>', reply(said, data, seen, 'any').text.slice(0, 90)); }
}
console.log(wrong ? `${wrong} wrong` : `all ${cases.length + 9} right`);
process.exitCode = wrong ? 1 : 0;
