# Strange Worlds

**Every subject teaches answers. This teaches what to do when there isn't one yet.**

You land on a planet nobody has ever seen. How things move, how creatures pass on traits and how the language works all follow hidden rules. You run experiments, write a theory, and get one shot to prove it. Then the game tells you whether you knew or just got lucky.

## Play
```
npm start
```
Then open http://localhost:8000. You need Python 3. Nothing else to install.

## How it works
1. A planet code creates the hidden rules. The same code always gives the same planet.
2. Each test rules out every explanation that doesn't fit what happened.
3. Your own theory makes the predictions, so a wrong theory steers you wrong.
4. After your shot, the game checks it against every explanation your tests left open. If many of them would have failed, you were lucky.

## Status
Playable first version with three worlds. Tested with simulated players only. See `docs/EVALUATION.md`.

## AI use
Built with help from Claude and Claude Code. No AI model runs inside the game.
