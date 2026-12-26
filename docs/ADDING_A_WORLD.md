# Adding a world

Make `src/worlds/NAME.js` and add it to `src/worlds/index.js`. Make `src/ui/NAME.js`, then add it to `ui` and `PLACES` in `src/app.js`. The shared tests cover it automatically.

A world is an object with:

| Name | What it is |
| --- | --- |
| `id`, `field`, `budget` | Name, subject, and number of tests allowed |
| `parts` | The questions that make up a law. Each has `id`, `ask`, `hint` and `options` |
| `controls` | The things a player can change in a test. Used to spot fair tests |
| `setup(r)` | Random details of this planet that the player can see |
| `interesting(law)` | False for laws too much like home |
| `tidy(law)` | Optional. Merges laws nobody could ever tell apart |
| `checkInput(input, setup)` | An error message, or null |
| `run(law, input, setup)` | What happens. Must be the same every time |
| `same(a, b)` | Do two results look the same to a player? |
| `randomInput(r, tests)` | A random valid test, for simulated players |
| `mission(law, setup, tests, r)` | A challenge the player hasn't already done. Must be possible |
| `succeeds(law, action, mission, setup)` | Did the shot work? |
| `plan(law, mission, setup)` | What someone who trusted this law would do |

If the "every pair of laws can be told apart" test fails, some laws always behave the same. Merge them in `tidy`.
