# Stranger Worlds

Ask about anything complicated, and get a small universe you can play with until it makes sense.

"Why did World War 1 spread so fast?" becomes a map of alliances you can cut. "Is it ok to push one person to save five?" becomes a scale you tip with your own priorities. Simple questions, like the capital of France, just get an answer.

Then comes the most important part: **say how you think it works**, and your idea becomes a rule in a second universe that runs beside the first. You see exactly where the two disagree.

## What you see
1. **Intro:** plays by itself for about 6 seconds. One dot becomes a ring, the ring is woven into a star, and it all folds back into one dot that opens into the landing page. Escape ends it early.
2. **Landing page:** what this is, with a crowd at the bottom getting their questions answered, and Iffy in the middle of everything it can do.
3. **The product:** ask a question, and it becomes a session. Simple questions are turned away with their answer.

You can speak instead of typing, with the microphone button. Chrome sends the sound to Google to turn it into words. Iffy, the agent, follows your pointer. Right-click anything to ask about it, and Iffy flies to each part as it explains. Click a part to see what it is for, change it, ask about it, or take it away and see what breaks.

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
                  → Designer → Fact checker → Breeder → Inspector → Set designer → Guide → you play
                        ↑______________ Repairer ______________|
```

| Part | Who | Job |
| --- | --- | --- |
| Router | AI + code | AI lists the signals in the question (system, cause and effect, trade-off, timeline, spatial...). Code decides |
| Designer | AI | Draws a map: the amounts, the sliders, and arrows for what causes what. It never writes an equation |
| Fact checker | A different AI | Answers "when this rises, what happens to that?" for every arrow, without seeing the designer's answers. Code flips the arrows it disagrees with |
| Breeder | Code | Turns the map into equations that can't explode, makes up to 8 versions, tests each one and keeps the liveliest |
| Inspector | Code | Runs it hundreds of times. Rejects anything that explodes, stands still or gets cause and effect backwards. Finds tipping points and sets goals that can be reached |
| Builder | AI + code | Decides what to build for this one question: a wheel of agents, a crumbling tower, scales, a belt feeding a tower. It picks from 23 structures, says which part goes where, names a real object for each part and explains the choice. Code finds the 3D pictures, places everything so nothing overlaps, and never lets the same structure come up twice in a row |
| Repairer | AI | Fixes a rejected design, using the exact problems found |
| Guide | AI | Welcomes the student using only measured facts |
| Idea reader | AI + code | Turns "I think..." into one arrow that is changed or rubbed out. Code compares the two universes |

**The AI proposes and code decides.** Small AI models are good at saying what causes what and bad at equations, so `core/plan.js` writes the maths. Formulas run in a tiny language that can only do sums.

## Six engines, any subject
| Engine | For | Examples |
| --- | --- | --- |
| `system` | Amounts that affect each other | Ecosystems, prices, savings, falling |
| `network` | Things that move or spread | Trade routes, wars, diseases, the internet |
| `game` | Two sides choosing | Prisoner's dilemma, arms races |
| `machine` | Parts that each do a job and pass something along | AI agent platforms, the heart, a search engine |
| `choice` | Trade-offs | Ethics, policy |
| `steps` | Exact methods, written by hand | Sorting, searching, routes, encryption |

## What it can't do
- **It checks that a universe works, not that it's true.** Two AIs have to agree on which way each arrow points, but both can be wrong, and the sizes of the effects are chosen by code, not measured in the real world. Every universe says what it leaves out.
- **It hasn't been tested on real students yet.**
- **Groq's free tier** allows 100 requests a day per model. One question uses about 5, spread over three small models.

`docs/API.md` describes the API. The page is in `web/` (React, Vite, Three.js, GSAP).

**Credits:** the objects are 3D versions of [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) by Microsoft (MIT) and of silhouettes from [Game-icons.net](https://game-icons.net) by Lorc, Delapouite and contributors ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), recoloured and made solid). More come from [Circle Flags](https://github.com/HatScripts/circle-flags) by HatScripts (MIT), [Flat Color Icons](https://github.com/icons8/flat-color-icons) by Icons8 (MIT), [Health Icons](https://healthicons.org) (MIT) and [Kameleon](https://www.streamlinehq.com) by Streamline ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), background discs removed and made solid). The voice box is adapted from Glyph Mound Voice Input by Kedhareswer Naidu on 21st.dev. The landing page crowd is adapted from the Reachable hero on 21st.dev, with Open Peeps drawings by Pablo Stanley (CC0). The intro is [Constellation Preloader](https://bydot.co/component/constellation-preloader) by Dot, from 21st.dev. Iffy is ours. Physics-only code from before is in `archive/` on the original computer, not in git.

## Online

The live version is at https://stranger-worlds-five.vercel.app. Vercel forgets everything between requests, so online your browser keeps your questions and sends them along. To put up your own copy, run `vercel deploy --prod` and add `GROQ_API_KEY` in the project's settings.
