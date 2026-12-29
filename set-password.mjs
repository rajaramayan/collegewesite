// Sets the staff password for /admin/: `node set-password.mjs`. Only a scrypt hash is stored, in .env.
import { randomBytes, scryptSync } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';

const file = new URL('./.env', import.meta.url);
const quiet = new Writable({ write: (c, e, done) => done() });
const rl = createInterface({ input: process.stdin, output: quiet, terminal: process.stdin.isTTY });
const lines = rl[Symbol.asyncIterator]();
const ask = async text => { process.stdout.write(text); const { value } = await lines.next(); process.stdout.write('\n'); return value || ''; };

const password = await ask('New staff password, at least 12 characters (typing is hidden): ');
const again = await ask('Type it again: ');
rl.close();
const problem = password.length < 12 ? 'Use at least 12 characters.' : password !== again ? 'The two passwords did not match.' : '';
if (problem) { console.error(problem + ' Nothing was changed.'); process.exit(1); }

const salt = randomBytes(16);
const line = `ADMIN_PASSWORD_HASH=${salt.toString('hex')}.${scryptSync(password, salt, 32).toString('hex')}`;
const old = existsSync(file) ? readFileSync(file, 'utf8').split(/\r?\n/).filter(l => l && !l.startsWith('ADMIN_PASSWORD_HASH=')) : [];
writeFileSync(file, [...old, line].join('\n') + '\n', { mode: 0o600 });
console.log('Password saved. Restart node serve.mjs, then open /admin/.');
