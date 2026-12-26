// Runs before "npm start". Builds the page if it's missing or older than its source, and does nothing otherwise.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), web = `${root}web`;
const newest = path => (statSync(path).isDirectory() ? Math.max(0, ...readdirSync(path).map(f => newest(`${path}/${f}`))) : statSync(path).mtimeMs);
const run = (why, ...args) => { console.log(why); const r = spawnSync('npm', args, { cwd: web, stdio: ['ignore', 'ignore', 'inherit'], shell: process.platform === 'win32' }); if (r.status !== 0) { console.error('That did not work. The message above says why.'); process.exit(1); } };

if (!existsSync(`${web}/node_modules`)) run('Installing what the page needs. This happens once…', 'ci');
const built = `${root}public/index.html`, source = ['src', 'index.html', 'package.json', 'vite.config.ts'].map(f => `${web}/${f}`).concat(`${root}core`);
if (!existsSync(built) || Math.max(...source.map(newest)) > statSync(built).mtimeMs) run('Building the page…', 'run', 'build');
