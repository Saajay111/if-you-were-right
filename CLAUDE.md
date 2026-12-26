# Strange Worlds

A browser game for the ConstructEd 2026 hackathon. Each planet has hidden rules in several fields (physics, biology, language). The player runs experiments, writes a theory, then gets one shot to prove it. The game then says whether they **knew** or **got lucky**.

**Deadline: Mon Dec 28, 2026, 11:45 pm Central.** Read `docs/DESIGN.md` for what we're building and `docs/PLAN.md` for the order.

## Commands
- `npm start`: play at http://localhost:8000 (needs Python 3; opening index.html directly won't work)
- `npm test`: run before every commit
- `npm run evaluate`: simulated players on 100 planets per world

There is no build step and nothing to install. Keep it that way unless the team agrees.

## Where things are
- `src/engine.js`: shared by every world. Knows nothing about any subject.
- `src/worlds/*.js`: one file of rules per world, with no page code. See `docs/ADDING_A_WORLD.md`.
- `src/ui/*.js`: how each world looks. `src/app.js`: screens, clicks and saving.
- `style.css`: plain placeholder styles, meant to be redesigned.

## Rules that must stay true
1. **Never show or hint at the hidden law before the shot.** Hints name an untested question, never the answer.
2. **The player's own theory makes the predictions.** Never show a prediction from the real law before the shot.
3. **The mission appears only after the theory is locked**, so it can't be practised.
4. **Same planet code, same planet.** Use `rng()` in engine and world code, never `Math.random()`.
5. "Knew" means the action would work under at least 95% of the laws still possible. Don't loosen this to make players feel good.
6. Evaluation numbers come from simulated players. Always say so. Never write results from real students unless we collected them.
7. The Rival's theory must fit every test the player ran. Never script it.
8. The game describes what a player did, never how smart they are.

## Writing style in the game
Short, plain sentences a 13-year-old can follow. No jargon.
