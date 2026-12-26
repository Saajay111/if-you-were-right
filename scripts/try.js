// Ask real questions with the real AI and print what gets built. Usage: npm run try -- "Why do prices rise?" "How does quicksort work?"
import { create, find } from '../server/session.js';
import { usage } from '../server/groq.js';
const questions = process.argv.slice(2); if (!questions.length) { console.log('Give me a question in quotes.'); process.exit(1); }
for (const q of questions) {
  const s = find(create(q).id), start = Date.now(); await new Promise(done => { const look = () => { if (!s.busy && !['routing', 'building'].includes(s.phase)) done(); else setTimeout(look, 100); }; look(); });
  console.log(`\n=== ${q}\n${s.phase} in ${((Date.now() - start) / 1000).toFixed(1)} s | signals: ${s.route?.signals.join(', ')} | engine: ${s.route?.launch ? s.route.engine : 'none'}`); for (const e of s.events) if (['problems', 'trouble', 'gave-up'].includes(e.type)) console.log(` ${e.type}: ${(e.problems ?? [e.message ?? '']).join(' | ')}`); for (const e of s.events) if (e.type === 'tested' && e.fixes.length) console.log(' fixed by code:', e.fixes.join('; '));
  const u = s.universe; if (!u) { console.log(' answer:', s.answer); continue; }
  console.log(` ${u.title}: ${u.metaphor}\n sliders: ${u.parameters.map(p => `${p.name} (${p.min} to ${p.max} ${p.unit}, starts ${p.start})`).join('; ')}\n entities: ${u.entities.map(e => `${e.name}${e.rule ? ` [${e.start}; ${e.rule}]` : ''}`).join('; ')}`); if (u.flow) console.log(` flow: ${u.flow} | change: ${u.change} | moves: ${u.moves} | links: ${u.links.length}`);
  console.log(` discoveries:\n${u.discoveries.map(d => `  - [${d.kind}] ${d.text}`).join('\n')}\n goals:\n${s.goals.map(g => `  - ${g.text} (${Math.round(g.difficulty * 100)}% of settings work)`).join('\n')}\n guide: ${u.guide?.welcome} | try ${u.guide?.first_move?.parameter}=${u.guide?.first_move?.value}: ${u.guide?.first_move?.why} | ${u.guide?.question}\n leaves out: ${u.assumptions.join(' | ')}`);
}
console.log('\nGroq:', usage); await Promise.all(questions.map(() => new Promise(r => setTimeout(r, 100)))); process.exit(0);
