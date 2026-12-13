# Who does what

Four people, four areas, no waiting. Each folder runs and tests on its own,
because unfinished parts answer with sample data.

| Person | Area | Folders | Start here |
|---|---|---|---|
| **Prayag** | The digital twin: scoring, shift replay and layout search. Also the website. | `engine/`, `contracts/`, `web/` | [engine/README.md](engine/README.md) |
| **Rishabh** | Computer vision: from CCTV footage to measurements | `vision/` | [vision/README.md](vision/README.md) |
| **Arnav** | Language AI, the API and putting it all online | `advisor/`, `api/` | [advisor/README.md](advisor/README.md), [api/README.md](api/README.md) |
| **Veer** | Everything that isn't code | `docs/` | [docs/README.md](docs/README.md) |

All the code is written and works together. What is left is putting it online
(steps in [api/README.md](api/README.md)) and everything in `docs/`.

## Three rules

1. **Stay in your folders.** If no two people edit the same file, nobody gets a
   merge conflict.
2. **Modules talk only through `contracts/`.** The engine never imports from
   vision, and the website never imports from either.
3. **Changing a contract needs a message to the group first.** It affects
   everyone, so Prayag makes the change.

The website's design is final. Your live results will show up in it without any
changes to `web/`.

## Order of work

Everyone works on the same step at the same time.

| Step | Prayag | Rishabh | Arnav | Veer |
|---|---|---|---|---|
| **1. Basics** | LiFFT and NIOSH (done) | Read a CCTV clip, level and scale the body (done) | Turn site limits into ranges (done) | Update the deck, find internet clips |
| **2. Core** | Posture, REBA, replay (done) | Find lifts, measure the station (done) | Explain the fix in English (done) | Body sizes, competitor check |
| **3. Join** | Layout search, live scores on the site (done) | Confidence and warnings, test on internet clips (done) | Put the API and site online | Ergonomist check, demo script |
| **4. Polish** | Check the demo from start to finish | Awkward footage: dark, crowded, blocked view | Hindi (done), fine-tune on Adaption | Rehearse, record a backup demo |

At the end of each step, everyone opens a pull request and we run the whole app
together once.

**If time runs short, cut in this order:** fine-tuning, Hindi, the report, turn
angle from CCTV. Never cut the replay or the optimiser. They are the demo.

## Who is waiting on whom

| From | To | What | Until it arrives |
|---|---|---|---|
| Veer | Rishabh | 2 or 3 internet clips | Use the synthetic lift in the tests |
| Veer | Prayag | Body sizes with a source | Use `contracts/examples/population.json` |
| Rishabh | Prayag | Measured layouts | Use `contracts/examples/lift_task.json` |
| Prayag | Arnav | Real results to explain | Use `contracts/examples/optimise_result.json` |
| Arnav | Veer | A live link | Run the site locally |

## Decisions still open

| Question | Who decides | Current default |
|---|---|---|
| What counts as "too much" in one shift? | Prayag and Veer | 50% LiFFT risk |
| Which three body sizes do we design for? | Veer | 150, 164 and 180 cm. Placeholders with no source yet. |
| What does the fine-tuned model do? | Arnav and Prayag | Turns site limits into ranges and explains the fix. Ranking stays with the optimiser. |
