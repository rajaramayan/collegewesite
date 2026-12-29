// The "Ask about PUSAT data" assistant. Claude writes the sentence and picks a chart;
// the page draws that chart from content/*.json, so chart numbers never come from the model.
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { analyse } from './analytics.mjs';
import { clientIp, readBody, sameOrigin } from './request.mjs';

const MAX_QUESTION = 300;
const PER_VISITOR = 8, WINDOW = 10 * 60_000;
const DAILY = Number(process.env.ASK_DAILY_LIMIT) || 200;

const read = f => JSON.parse(readFileSync(new URL(`./content/${f}`, import.meta.url), 'utf8'));
let Reply, SYSTEM, choices;
// Called at start, and again when staff change a notice.
export function reload() {
const programs = read('programs.json'), notices = read('notices.json'), site = read('site.json'), syllabus = read('syllabus.json');
const courses = Object.fromEntries(Object.entries(syllabus).map(([k, y]) => [k, { note: y.note, semesters: y.semesters.map(m => m.courses.map(c => c.title)), electives: y.electives?.map(e => [e.track, e.courses.map(c => c.title)]) }]));
const types = [...new Set(notices.map(n => n.type))], years = [...new Set(notices.map(n => n.date.slice(0, 4)))];

choices = { years, types };
Reply = z.object({
  answer: z.string(),
  view: z.enum(['none', 'seats_by_program', 'seats_by_level', 'notices_by_year', 'notices_by_month', 'notices_by_type']),
  year: z.enum(['all', ...years]),
  type: z.enum(['all', ...types]),
});

SYSTEM = `You answer visitors' questions on the website of PUSAT, a public school of computing in Biratnagar, Nepal. Visitors are mostly prospective students and their families.

Use only the data below. If it does not hold the answer, say so and give the office phone (${site.phones[0]}) or email (${site.email}). Don't guess entrance dates, results, fees or chances of admission, and don't discuss named students.
Answer in the language of the question, English or Nepali, in one to three plain sentences without markdown. Take counts from "analytics" as given. Dates written like 2083/05/01 are Bikram Sambat.
Notice counts show when notices were published, which is not a measure of applications or results. 2022 and 2026 are part-years.

Also choose the one chart that helps most, or "none" when a chart would add nothing. "year" and "type" filter the notice charts; use "all" otherwise.

<data>
${JSON.stringify({ analytics: analyse(programs, notices), programs, courses_by_semester: courses, site: { ...site, preview: undefined }, notices: notices.map(n => [n.date, n.type, n.title]) })}
</data>`;
}
reload();
// The Streamlit version (streamlit.mjs) uses the same prompt.
export const prompt = () => ({ system: SYSTEM, ...choices });

let client = null;
let connected = Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_PROFILE || existsSync(join(homedir(), '.config', 'anthropic')));

const visitors = new Map();
let day = '', used = 0;
function limited(ip) {
  const now = Date.now(), today = new Date().toDateString();
  if (today !== day) { day = today; used = 0; }
  for (const [k, v] of visitors) if (now - v.at(-1) > WINDOW) visitors.delete(k);
  const recent = (visitors.get(ip) || []).filter(t => now - t < WINDOW);
  if (recent.length >= PER_VISITOR) return 'You have asked several questions already. Please try again in ten minutes.';
  if (used >= DAILY) return 'The assistant has reached its limit for today. Please try again tomorrow, or call the office.';
  visitors.set(ip, [...recent, now]);
  used++;
  return null;
}

export async function handleAsk(req, res) {
  const send = (code, data) => res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(data));
  if (req.method === 'GET') return send(200, { ready: connected });
  if (req.method !== 'POST') return send(405, { error: 'Method not allowed.' });
  if (!sameOrigin(req)) return send(403, { error: 'Please ask from the PUSAT website.' });

  let question;
  try { question = JSON.parse(await readBody(req, 4096)).question; } catch { return send(400, { error: 'That question could not be read.' }); }
  question = typeof question === 'string' ? question.trim() : '';
  if (!question || question.length > MAX_QUESTION) return send(400, { error: `Please ask a question of up to ${MAX_QUESTION} characters.` });
  if (!connected) return send(503, { error: 'The assistant is not connected yet. The charts below still work.' });

  const stop = limited(clientIp(req));
  if (stop) return send(429, { error: stop });

  try {
    client ??= new Anthropic({ timeout: 40_000, maxRetries: 1 });
    const r = await client.beta.messages.parse({
      model: 'claude-opus-5-6',
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
      output_config: { effort: 'low', format: betaZodOutputFormat(Reply) },
      messages: [{ role: 'user', content: question }],
    });
    console.log('ask', r.stop_reason, JSON.stringify({ in: r.usage.input_tokens, cached: r.usage.cache_read_input_tokens, out: r.usage.output_tokens }));
    if (r.stop_reason === 'refusal') return send(200, { answer: 'I can only help with questions about PUSAT programs, courses, admissions and notices.', view: 'none', year: 'all', type: 'all' });
    if (r.stop_reason !== 'end_turn' || !r.parsed_output) throw new Error(`no usable reply: ${r.stop_reason}`);
    return send(200, r.parsed_output);
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
      connected = false;
      console.error('ask: Claude rejected the credentials. Fix them and restart.');
      return send(503, { error: 'The assistant is not connected yet. The charts below still work.' });
    }
    if (e instanceof Anthropic.RateLimitError) return send(503, { error: 'The assistant is busy. Please try again in a minute.' });
    console.error('ask failed:', e instanceof Anthropic.APIError ? `API ${e.status}` : e.message);
    return send(502, { error: 'The assistant could not answer just now. Please try again.' });
  }
}
