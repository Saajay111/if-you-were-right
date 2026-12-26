# Plan to Monday night

Judging: educational problem 30%, originality 25%, prototype 25%, evaluation and planning 20%.

## Done
- Shared engine with three worlds and an evidence tracker
- Plain but playable version of the whole game
- Tests and simulated players

## What to build, in order
Follow section I of `docs/DESIGN.md`. The Rival comes first.

## When
- **Saturday:** the Rival, "not yet" and Guide feedback. Start the physics redesign.
- **Sunday:** first planet and back-home cases, then test with 5 to 10 people using `docs/EVALUATION.md`. Fix the biggest confusion first.
- **Monday:** publish with GitHub Pages, record the 90-second video and write the Devpost page. Submit by 6 pm Central, not 11:45.

## Known issue
The path animation replays each time the theory changes. It should play once per test.

## Good first prompts for Claude Code
- "Read CLAUDE.md and docs/DESIGN.md and run the tests. Build step 1 of section I. Write a test that planet P3 behaves exactly as section G says."
- "Build step 2. Add a test that Guide feedback never names an answer."
- "Do step 3 for physics only. Show me before changing the other worlds."
