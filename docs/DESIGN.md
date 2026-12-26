# Strange Worlds: redesign

Status labels: **[works]** built and tested, **[build]** for the hackathon, **[later]** after it.

## A. The concept

You land on a planet nobody has ever seen. You run experiments, write a theory and get ready to prove it. Then **a rival scientist shows up with a different theory that also fits every test you ran.** Can you prove them wrong?

If you can, you knew. If you can't, you were guessing, even if your answer turns out right.

## B. The core innovation

Before each final shot, the game searches every law that still fits the player's own tests. It picks the one that most strongly predicts the shot will fail. That is the Rival.

- **Educational idea:** "Are you sure?" is easy to ignore. A rival who explains all your data is not.
- **Technical idea:** the challenge is computed from this player's evidence, so it is never scripted or generic.
- **If no rival exists,** the player's evidence supports the shot. That is what "you knew" means here.

We checked how often this matters by running simulated players on 300 planets per world, using the current engine. These are programs, not students. "Wins with a rival left" is the share of winning shots that a rival could still have challenged.

| World | After 2 random tests | After 4 random tests |
| --- | --- | --- |
| Physics | 35% | 12% |
| Biology | 39% | 16% |
| Language | 95% | 58% |

A normal game would score all of those as simple wins.

**Not our inventions:** Bayesian updating, expected information gain, hidden-rule games and made-up physics labs.

## C. What already exists

| Project | What it does well | What it leaves open |
| --- | --- | --- |
| [Inq-ITS](https://files.eric.ed.gov/fulltext/ED614577.pdf) | Scores inquiry skills in virtual science labs and helps in real time | Uses known school science, so students may already know the answer |
| [NOMR virtual reality labs](https://arxiv.org/pdf/2310.07952) | College students investigate made-up physics with real measurement error | Needs headsets, groups and instructors. We found no automatic check of whether the evidence supports the conclusion |
| [DiscoverPhysics](https://arxiv.org/html/2605.26087v2) | Hidden laws in simulated worlds | Built to test AI models, not to teach people |
| [TED Tutor](https://www.oecd.org/en/publications/developing-minds-in-the-digital-age_562a8659-en/full-report/component-17.html) | Teaches fair experiments and adapts to each student | Teaches one skill, not building and defending a theory |

**What makes ours different:** the Rival, one engine for several fields, and a check on real-life cases afterward. We did not find this combination, but our search was short.

**The biggest warning in the research:** a [review of 164 studies](https://www.fisme.science.uu.nl/publicaties/literatuur/2011_alfieri_discovery_learning.pdf) found that discovery with no help teaches *less* than direct instruction (d = -0.38). Discovery with feedback and support did better than other teaching (d = 0.30). The current game gives almost no guidance. That has to change.

## D. Gameplay, start to finish

1. **Land.** Watch the planet for a few seconds. One pattern is a trap: two things happen together, but neither causes the other. **[build]**
2. **Test.** Choose what to change. Measurements wobble slightly, so repeating a test can be worth it. **[works]** without the wobble
3. **Learn from the test.** The Guide says what the test could and couldn't show: "You changed weight and metal together, so you can't tell which one mattered." It never gives the answer. **[build]**
4. **Write a theory.** Choose each part of the law, then tag the tests that support it. Parts with no evidence stay marked "guess". **[works]** without the tags
5. **Meet the Rival.** They show their theory, how it fits all your tests, and where it says your shot will go. **[build]**
6. **Choose.** Take the shot, or say "I can't know yet" and use a remaining test to settle it. Saying "not yet" when a rival is still standing earns full credit. **[build]**
7. **Review.** See the true law, which parts you proved, and which test would have settled the rest. **[works]** in a basic form
8. **Back home.** Solve a short real-life case with the same reasoning problem. **[build]**

### How the ending is judged

| | No rival left | Rival still standing |
| --- | --- | --- |
| **Shot works** | You knew | Right, but lucky |
| **Shot misses** | Your theory ignored your own tests | You needed one more test |
| **Said "not yet"** | You were ready. Trust your evidence | Good call |

One planet can't prove what someone understands. The game reports what the evidence supported, not how smart the player is.

## E. Architecture

```mermaid
flowchart LR
  G[World engine] --> X[Experiment]
  X --> V[Evidence engine]
  V --> C[Guide]
  V --> R[Rival]
  T[Player theory] --> R
  R --> S{Shot or not yet}
  S -->|not yet| X
  S -->|shot| W[Review]
  W --> P[Reasoning profile]
  P --> H[Real-life case]
```

We keep five components and build them well.

| Component | In | Out | How it works | Type |
| --- | --- | --- | --- | --- |
| **World engine** [works] | Planet code | Hidden law, results | Law built from parts, simulation, seeded randomness | Fixed per code |
| **Evidence engine** [works, upgrade] | Tests and results | A weight for every possible law | Now: crosses laws out. Next: raises or lowers their odds | Probabilities |
| **Rival** [build] | Theory, planned shot, weights | The strongest opposing law | Search described below | Exact search |
| **Guide** [build] | Tests, weights | One sentence of feedback | Compares the test's value with other possible tests | Rules and probabilities |
| **Reasoning profile** [works, upgrade] | Everything the player did | Four habits with evidence | Counts across worlds, never from one mistake | Counts |

### The algorithms

**Evidence.** Each law L starts equally likely. After a result, its weight is multiplied by how well it predicted that result:

`weight(L) = weight(L) × exp(-distance(prediction, result)² / (2 × wobble²))`

Weights are then scaled to add up to 1. When a world gives exact results, a law either fits or gets zero, as it does today.

**Rival.** Among laws with at least 5% of the top law's weight, keep those that say the planned shot will fail. Choose the one with the most weight. If there are none, no rival appears.

**Value of a test.** How much a test is expected to shrink uncertainty across the laws. The Guide compares the player's test with 25 other possible ones. It shows this only *after* the test, so it never plays the game for them.

**"You knew."** The laws that say the shot works must hold at least 95% of the weight.

### Data kept

| Record | Fields |
| --- | --- |
| Test | What was set, what happened, what changed since earlier tests, value of the test |
| Theory | Choice for each part, tagged tests |
| Ending | Rival, choice, confidence, result, support |
| Profile | Habit, times seen, times possible |

It all stays in the player's browser. There are no accounts and no names.

### What we considered and left out

| Idea | Why not |
| --- | --- |
| Deep knowledge tracing | Needs large amounts of student data |
| Bayesian Knowledge Tracing | Models practice over many similar questions, not one investigation |
| Item Response Theory | Needs questions tested on many people first |
| Full Bayesian networks | Our laws are few enough to check every one exactly |
| Discovering causes from raw data | We already know the true law, so there is nothing to discover |
| A language model | Nothing here needs one. It could be useful **[later]** for reading typed theories |
| Teacher dashboard | No teacher has asked for it yet |
| Seven subjects | Three finished worlds beat seven thin ones |

## F. Educational framework

| Goal | How we measure it in the game |
| --- | --- |
| Run fair tests | Share of tests that change one thing at a time |
| Choose useful tests | Value of the test compared with the best option |
| Know when evidence is enough | "Not yet" used when a rival is standing |
| Judge your own certainty | Gap between confidence and support |
| Use it in real life | Score on the back-home cases |

**Habits, not labels.** A habit such as "changes several things at once" shows only after at least three chances to see it.

**Back-home cases.** Each has the same hidden flaw as a planet. Example: *People who took a vitamin got fewer colds. They also slept more. What else could explain it, and what test would settle it?* Cases must be reviewed by a teacher.

### Testing it

- **Main question:** does meeting the Rival help people notice weak evidence?
- **Groups:** half play with the Rival and half without. Everything else is the same.
- **Before and after:** two short sets of real-life cases. Half the players get set A first and half get set B first.
- **Learning or just getting used to the game?** The cases use no planets and no game controls.
- **Accuracy check:** with simulated players, does "you knew" turn out right at least 95% of the time once measurements wobble?

**Realistic this weekend:** simulations plus 5 to 10 people. That is a pilot. It can show problems and early signs, not proof of learning. Testing whether people remember it later is **[later]**. Get a parent's or teacher's okay for anyone under 18, and don't record names.

## G. Example planet: code P3

This runs on the current engine. All numbers are real.

**Hidden law:** the star pulls with medium strength. The pull gets *stronger* farther away. Heavy probes are moved *more*. Copper is ignored. There is no wind.

| Step | What the player does | Laws still possible |
| --- | --- | --- |
| Start | | 486 |
| Test 1 | Light glass probe, angle 20, speed 160. It curves | 9 |
| Test 2 | Heavy copper probe, same launch. It flies straight | 3 |

The player changed **two things at once**. They write: "Copper is ignored, and weight doesn't matter."

**Mission:** hit a planet at (730, 357) with a heavy *glass* probe. Their theory says angle -25, speed 120.

**The Rival:** "I agree with both your tests. But I say heavy probes get pulled *more*. Your shot will miss." Of the 3 laws left, only 1 says the shot works.

**The test that settles it:** a heavy glass probe. One law is left, and the player can now aim correctly.

**Back home:** a plant grew taller after someone changed both its soil and its light. Which one did it?

### The other worlds

| | Biology | Language |
| --- | --- | --- |
| **Hidden rules** | How colour, horns and glow are passed on | Word order and small marker words |
| **Tests** | Choose parents and a nest | Choose a scene and hear the sentence |
| **Likely mistake** | Never swapping mother and father | Hearing two new things in one sentence |
| **Kind of reasoning** | Proportions in groups | Patterns and structure |
| **Final challenge** | A cross never tried | A sentence never heard |

Chemistry, ecosystems and economics are **[later]**.

## H. Look and feel

**Direction:** a field expedition, not a school site. Think printed travel posters of an alien planet, with a worn field notebook on top.

- **Colour:** each world has its own strong ground colour. Deep maroon and coral for physics, moss and yellow for biology, teal and cream for language.
- **Type:** one bold poster face for place names and one very readable face for everything else.
- **Motion:** only to show cause and effect. Probes fly, eggs hatch, sound ripples. All motion respects reduced-motion settings.
- **The Rival:** a recognisable character with a voice. Confident, fair, a little annoying.

| Screen | Its one job |
| --- | --- |
| Landing | Start playing within 10 seconds |
| Planet map | Choose a place |
| World | Run a test. The scene fills the screen, with controls below |
| Notebook | Tests and theory side by side |
| Rival | Two theories, one shot, two predicted paths |
| Review | What you proved and what you guessed |
| Back home | One real-life case |

**Accessibility:** everything works by keyboard, nothing relies on colour alone, and every result also appears as text.

## I. Hackathon scope

| Order | Build | Done when |
| --- | --- | --- |
| 1 | The Rival and "not yet" in all three worlds | P3 plays exactly as in section G |
| 2 | Guide feedback after each test | It never names an answer, checked by a test |
| 3 | Redesigned physics world with drag to launch | A stranger launches without help |
| 4 | 60-second first planet | 4 of 5 new players finish it alone |
| 5 | Three back-home cases per set | A teacher has read them |
| 6 | Same redesign for biology and language | All three feel like one game |
| 7 | Measurement wobble in physics | "You knew" is still right 95% of the time |

If time runs short, drop 7 first, then 6. Never drop 1, 2 or 4.

## J. Later

Laws the computer invents from smaller pieces. More fields. Planets chosen to work on a player's habits. A classroom study with a comparison group and a delayed test. Typed theories.

## K. The story for judges

**Problem.** A right answer can come from a guess, a memorized step or real understanding. Grades often can't tell which.

**Insight.** You find out whether someone knows by seeing whether they can defend it.

**Solution.** Worlds where nobody can look up the answer, and a rival who uses your own evidence against you.

**Demo, 90 seconds.** Play P3. Run two tests, get confident, meet the Rival. Run the one test that settles it. Take the shot.

| What they score | What we show |
| --- | --- |
| Educational problem, 30% | The gap between right answers and understanding, with sources |
| Creativity, 25% | The Rival |
| Quality, 25% | A game that works, live, from a planet code they choose |
| Evaluation and planning, 20% | Simulation results, pilot results and what didn't work |

## L. Honest verdict

**Stronger now:** the game has one memorable idea, and that idea is also its technical core.

**Still weak:**

1. **Nobody has shown it teaches anything.** Until people play, say "designed to" and never "proven to".
2. **Skills may not carry over** from planets to real life. The back-home cases are there to find out.
3. **It could feel like homework** if the notebook gets more attention than the planet.
4. **A computer sees more than a person does.** One launch can rule out hundreds of laws that the player never thought about. Tagging evidence helps, but doesn't fully fix it.
5. **The Rival could feel like a trick.** They must be right that the evidence is open, even when their theory is wrong.

| Risk | What we do about it |
| --- | --- |
| Too much to build | Follow the order in section I |
| Players get lost | First planet teaches the loop. Watch five people play |
| Judges say "it's just a game" | Show P3 and the evidence behind the Rival |
| Made-up science confuses students | Say clearly that planets are invented. End with a real case |
| We overclaim | Label every result as simulated or real |

**Before writing code:** agree on section I, and choose who finds testers.
