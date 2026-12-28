# API

`npm start` serves everything on `http://localhost:8000`. Bodies and replies are JSON. Errors look like `{ "error": "...", "retryIn": 12 }`.

| Request | Body | Reply |
| --- | --- | --- |
| `POST /api/session` | `{ question, mode? }` | The session. `mode` is `auto`, `universe` or `answer` |
| `GET /api/session/:id` | | The session |
| `GET /api/session/:id/events` | | Live events (SSE). Replays from the start, or after `Last-Event-ID` |
| `POST /api/session/:id/launch` | `{ engine? }` | Build a universe after a plain answer, or retry after trouble |
| `POST /api/session/:id/run` | `{ values?, off?, cut?, idea? }` | One run |
| `POST /api/session/:id/goal` | `{ goal, values?, off?, cut? }` | `{ met, checks }` |
| `POST /api/session/:id/whatif` | `{ text }` | The student's idea as a changed arrow (or rule), compared with the model |
| `POST /api/session/:id/ask` | `{ text, about?, values?, off?, cut? }` | `{ reply, steps, set }`. `about` is a part id. Each step is `{ part, says }`, for Iffy to point at. `set` is slider moves to offer |
| `GET /api/health` | | Whether AI is ready, and Groq usage |

`values` maps parameter ids to numbers. `off` lists event ids to skip. `cut` lists link ids to remove. `idea` is the `n` of a what-if.

**Phases:** `routing` → `answered`, or `routing` → `building` → `ready`. `stuck` means the AI was busy before it could sort the question.

## Running it in the browser

Sliders should feel instant, so the page can run universes itself. `universe.design` holds the design:

```js
import { build } from '/core/universe.js';
const u = build(universe.design), run = u.run({ values: { boats: 20 } });
```

## A universe

Every engine has `engine, title, metaphor, assumptions, parameters, entities, meters, time, goals, discoveries, guide, design`.

- **parameters** (sliders): `{ id, name, unit, min, max, start, step }`
- **entities** (things on screen): `{ id, name, look }`, plus what the engine adds. `look` is a picture in `core/things.json`, served at `/things/<look>.svg`. The designer writes any everyday words ("cargo ship") and `dress` in `core/things.js` finds the picture. `kind` says what sort of thing it is, and `alive` ones are expected to survive
- **setting**: where it takes place, one of `SETTINGS` in `core/settings.js`. **icon**: a picture for the whole universe. Sliders, options and concerns have a `look` too when one fits
- **scene**: the builder's blueprint, once checked: `{ what, structures: [{ kind, centre, holds, x, z, size }], pieces: { id: { how, means, object } }, props, moves }`. `compose(u, run)` in `core/build.js` turns it into structures, seats, roads and scenery, and invents a build when there is no `scene`
- **meters** (results): `{ id, name, unit, good }` with good = high, low, steady or none
- **discoveries**: `{ kind, parameter, watch, at?, text }`. Hide the text until the student gets there, since these are the spoilers
- **goals**: `{ id, text, tests }`
- **parts**: anything Iffy can point at, from `parts(spec)` in `core/universe.js`. Ids look like `entity:fish`, `slider:boats`, `link:a-b` or `stage`
- **guide**: `{ welcome, tour: [{ part, says }], first_move, question }`. Arrives in its own event a moment after the universe

| Engine | Adds to the universe | Adds to a run |
| --- | --- | --- |
| `system` | `entities[].start/rule/unit`, `events` | |
| `network` | `entities[].x/y` (0 to 100), `links`, `limit`, `moves`, `flow`, `change` | `links`: flow on each link over time |
| `game` | `options`, `payoffs` | `table` (stable and best squares), `trap`, `tournament`. Entity keys are `side.option`, in % |
| `machine` | `links`, `enter`, `leave`, `arrive` | `work`, `busy`, `gone`, `entered`. `off` can name parts to take away |
| `choice` | `concerns`, `effects` | `winner`, `parts` |
| `steps` | `method`, `compare_with`, `message`, `links` | `steps`, `result`, `rival: { method, steps, result }` |

**A run** is `{ values, times, entities, meters, marks, end }`. `entities` and `meters` map ids to lists as long as `times` (up to 121). `marks` are events that happened.

## Events

Each has `n`, `at` and `type`.

| Type | Carries | Good moment to show |
| --- | --- | --- |
| `question`, `phase` | `question`, `phase` | |
| `routed` | `launch, signals, engine, subject` | The signals lighting up |
| `answer` | `text` | |
| `designing` | `engine, attempt` | |
| `draft` | `title, metaphor, entities, parameters, arrows` | Pieces appearing |
| `checked` | `by, checked, fixed: [{ from, to, was, now }]` | A second AI turning an arrow round |
| `trial` | `attempt, version, of, ok` | One version was run |
| `planned` | `what, structures, by` | Iffy has decided what to build. Comes while others are still checking and testing |
| `problems` | `problems, repair` | The universe cracking |
| `repaired` | | It mending |
| `tested` | `fixes, bred: { tried, passed, kept }, discoveries, goals` | |
| `staged` | `what, structures, by` | Iffy has decided what to build. Missing if the AI was busy |
| `universe` | `universe` | The big reveal |
| `guide` | `guide` | |
| `goal` | `goal` | |
| `idea` | same as the what-if reply. `endless` is true if something in it never stops growing. Build its `design` with `{ wild: true }` | Two universes splitting apart |
| `reply` | `text, reply, set` | |
| `gave-up`, `trouble` | `message, retryIn` | |
