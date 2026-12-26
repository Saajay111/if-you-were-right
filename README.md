# Strange Worlds

**Anyone can get the right answer. In Strange Worlds, you have to defend it.**

Strange Worlds is a game where you figure out how an alien planet works, then defend your answer against a rival scientist. Nobody can look up the answer, because every planet is made up.

Built for [ConstructEd 2026](https://constructed-2026.devpost.com/).

## The problem

A right answer can come from a guess, a memorized step or real understanding. Most tests can't tell which one it was.

## How you play

1. **Land** on a planet with hidden rules.
2. **Test:** run experiments and see what happens.
3. **Theory:** write down the rules you think are true.
4. **The Rival:** a scientist shows up with a different theory that also fits all your tests.
5. **Decide:** take your one shot, or say "I can't know yet" and run another test.
6. **Find out:** did you really know, or were you just lucky?

## The three worlds

| World | What you figure out | How you prove it |
| --- | --- | --- |
| **Physics** | How things move near a strange star | Hit a planet with one launch |
| **Biology** | How creatures pass on traits | Breed the creature a village needs |
| **Language** | How aliens build a sentence | Say something new to them |

## What works today

- [x] All three worlds, playable from start to finish
- [x] Planet codes: the same code always makes the same planet
- [x] Your own theory makes the predictions, so a wrong theory steers you wrong
- [x] A verdict that separates knowing from getting lucky
- [x] A short summary of how you worked
- [ ] The Rival and "I can't know yet"
- [ ] Feedback after each test
- [ ] Real-life cases at the end of each world
- [ ] The full visual design

## Play it

You need [Node](https://nodejs.org) and Python 3. There is nothing else to install.

```
npm start
```

Then open http://localhost:8000.

## How it works

Each world has a list of every law its planet could follow: 486 in physics, 288 in language and 124 in biology. After each test, the game crosses out the laws that don't fit what happened.

When you take your shot, it checks whether that shot would have worked under every law still standing. If it would have failed under many of them, you were lucky.

## Testing

```
npm test
npm run evaluate
```

So far we have tested with simulated players only, not real students. We don't yet know whether the game improves anyone's reasoning. The plan to find out is in [docs/EVALUATION.md](docs/EVALUATION.md).

## Read more

- [Design](docs/DESIGN.md): the full redesign, the research behind it and its weak spots
- [Plan](docs/PLAN.md): what we're building next
- [Adding a world](docs/ADDING_A_WORLD.md)

## AI use

Built with help from Claude and Claude Code. No AI model runs inside the game.
