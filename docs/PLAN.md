# Plan to Monday night

Judging: educational problem 30%, originality 25%, prototype 25%, evaluation and planning 20%.

## Done
- Shared engine with three worlds and an evidence tracker
- Plain but playable version of the whole game
- Tests and simulated players

## Saturday
1. **Play it yourselves.** Each teammate plays one full planet. Write down every moment of confusion.
2. **Redesign the look.** Give the planet a real illustrated map, and each world its own character. The physics launch should be a drag, not two sliders.
3. **Add a 30-second first test** that teaches the loop: test, theory, shot.
4. Known issue: the path animation replays each time the theory changes. It should play once per test.

## Sunday
5. **Test with 5 to 10 people** using `docs/EVALUATION.md`. Fix the biggest confusion first.
6. **Tune difficulty.** In physics, one or two good tests can settle the law on paper before a person has understood it.
7. Optional: a fourth world (economics or chemistry), only if steps 1 to 6 are finished.

## Monday
8. Publish with GitHub Pages (Settings, Pages, deploy from the main branch).
9. Record a 90-second video. Open with a lucky win, then show the game catching it.
10. Write the Devpost page. Submit by 6 pm Central, not 11:45.

## Good first prompts for Claude Code
- "Read CLAUDE.md and docs/PLAN.md, run the tests, then start the game and tell me what feels confusing."
- "Do step 2 for the physics world only. Show me before changing the others."
- "Make the launch a drag from the pad. Keep the sliders for keyboard players."
