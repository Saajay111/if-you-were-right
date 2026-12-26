# If You Were Right

Ask about anything complicated, and get a small universe you can play with until it makes sense.

"Why did World War 1 spread so fast?" becomes a map of alliances you can cut. "Is it ok to push one person to save five?" becomes a scale you tip with your own priorities. Simple questions, like the capital of France, just get an answer.

Then comes the part that gives it its name: **say how you think it works**, and your idea becomes a rule in a second universe that runs beside the first. You see exactly where the two disagree.

## What you see
1. **Intro:** someone sits on a cliff above the clouds with a laptop. The camera flies into the screen, a storm of letters settles into our name, and Iffy says hello.
2. **Landing page:** what this is, with a crowd at the bottom getting their questions answered.
3. **The product:** ask a question, and it becomes a session. Simple questions are turned away with their answer.

Iffy, the agent, follows your pointer. Right-click anything to ask about it, and Iffy flies to each part as it explains. The box at the bottom is for questions about the whole universe.

## Run it
Needs Node 22 or newer and a Groq key. The first start installs and builds the page, which needs internet.
```
echo "GROQ_API_KEY=your-key" > .env
npm start            # http://localhost:8000
npm test             # free, no AI used
npm run evaluate     # tests the router with real AI
npm run try -- "Why do prices rise?"
```

## How it works
```
question → Router → plain answer
                  → Designer → Inspector → Guide → you play
                        ↑______ Repairer ______|
```

| Part | Who | Job |
| --- | --- | --- |
| Router | AI + code | AI lists the signals in the question (system, cause and effect, trade-off, timeline, spatial...). Code decides |
| Designer | AI | Turns the idea into entities, rules, sliders and a metaphor |
| Inspector | Code | Runs it hundreds of times. Rejects anything that explodes, stands still or gets cause and effect backwards. Finds tipping points and sets goals that can be reached |
| Repairer | AI | Fixes a rejected design, using the exact problems found |
| Guide | AI | Welcomes the student using only measured facts |
| Idea reader | AI + code | Turns "I think..." into a rule. Code compares the two universes |

**The AI proposes and code decides.** AI-written rules are formulas in a tiny language that can only do sums, so they can't run anything else.

## Five engines, any subject
| Engine | For | Examples |
| --- | --- | --- |
| `system` | Amounts that affect each other | Ecosystems, prices, savings, falling |
| `network` | Things that move or spread | Trade routes, wars, diseases, the internet |
| `game` | Two sides choosing | Prisoner's dilemma, arms races |
| `choice` | Trade-offs | Ethics, policy |
| `steps` | Exact methods, written by hand | Sorting, searching, routes, encryption |

## What it can't do
- **It checks that a universe works, not that it's true.** The designer lists facts it expects, and the Inspector tests the rules against them, but both come from the AI. Every universe says what it leaves out.
- **It hasn't been tested on real students yet.**
- **Groq's free tier** allows 100 requests a day per model. One question uses about 3.

`docs/API.md` describes the API. The page is in `web/` (React, Vite, Three.js, GSAP).

**Credits:** the objects are 3D versions of [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) by Microsoft (MIT) and of silhouettes from [Game-icons.net](https://game-icons.net) by Lorc, Delapouite and contributors ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), recoloured and made solid). The landing page crowd is adapted from the Reachable hero on 21st.dev, with Open Peeps drawings by Pablo Stanley (CC0). The intro takes its mood from Prisma Hero (rahil1202, 21st.dev), but the scene, clouds and code are our own, and so is Iffy. Physics-only code from before is in `archive/` on the original computer, not in git.
