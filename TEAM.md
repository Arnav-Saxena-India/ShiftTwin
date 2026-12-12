# Who does what

Four people, four areas, no waiting. Each folder runs and tests on its own,
because unfinished parts answer with sample data.

| Person | Area | Folders | Start here |
|---|---|---|---|
| **Rishabh** | Calculations and search | `engine/` | [engine/README.md](engine/README.md) |
| **Arnab** | Video and language AI | `vision/`, `advisor/` | [vision/README.md](vision/README.md), [advisor/README.md](advisor/README.md) |
| **Prayag** | Website, API, integration | `web/`, `api/`, `contracts/` | [web/README.md](web/README.md) |
| **Veer** | Everything that isn't code | `docs/` | [docs/README.md](docs/README.md) |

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

| Step | Rishabh | Arnab | Prayag | Veer |
|---|---|---|---|---|
| **1. Basics** | LiFFT and NIOSH | Read a video, scale the body | Site, station pages, 3D scene | Update the deck, film 6 clips |
| **2. Core** | Posture and REBA | Find lifts, measure the station | Studio: replay, charts, trade-offs | Tape-measure results, competitor check |
| **3. Join** | Optimiser | Limits and explanations | Connect live modules, deploy | Ergonomist check, demo script |
| **4. Polish** | Speed, edge cases | Fine-tune on Adaption | Report, phone layout | Rehearse, record a backup demo |

At the end of each step, everyone opens a pull request and we run the whole app
together once.

**If time runs short, cut in this order:** fine-tuning, Hindi, the report, turn
angle from video. Never cut the replay or the optimiser. They are the demo.

## Who is waiting on whom

| From | To | What | Until it arrives |
|---|---|---|---|
| Veer | Arnab | 6 filmed clips with tape-measure numbers | Use the synthetic lift in the tests |
| Veer | Rishabh | Body sizes with a source | Use `contracts/examples/population.json` |
| Arnab | Rishabh | Measured layouts | Use `contracts/examples/lift_task.json` |
| Rishabh | Prayag | Live scores and layouts | Use sample data from the API |
| Prayag | Veer | Screenshots and a live link | Use the deck mockup |

## Decisions still open

| Question | Who decides | Current default |
|---|---|---|
| What counts as "too much" in one shift? | Rishabh and Veer | 50% LiFFT risk |
| Which three body sizes do we design for? | Veer | 150, 164 and 180 cm. Placeholders with no source yet. |
| What does the fine-tuned model do? | Arnab and Prayag | Turns site limits into ranges and explains the fix. Ranking stays with the optimiser. |
