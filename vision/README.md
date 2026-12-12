# vision

Turns one phone video into five station measurements. **Owner: Rishabh.**

```bash
pip install -e contracts -e "vision[dev,video]"
pytest vision
uvicorn shifttwin_vision.service:app --port 8102 --reload   # localhost:8102/docs
```

You can start without a video or MediaPipe. The tests use a synthetic lift.

## Tasks, in order

| # | File | What to write | Tests |
|---|---|---|---|
| 1 | `landmarks.py` | Video to MediaPipe Pose world landmarks | Try it on one of Veer's clips |
| 2 | `body.py` | Scale to the worker's height, put the floor at 0, smooth the jitter | `test_body.py` |
| 3 | `lifts.py` | Find where each lift starts and ends | `test_measure.py` |
| 4 | `measure.py` | Median over all lifts, with a confidence for each number | `test_measure.py` |

## Notes that will save you time

- **MediaPipe doesn't know real sizes.** Its output is roughly in metres, so
  scale it with the height the user types in.
- **MediaPipe's y axis points down.** Ours points up.
- **Find lifts from hand height and speed.** The hands stop at the pick, travel,
  then stop at the place.
- **Say when you aren't sure.** A low confidence with a clear warning is a good
  answer, because the user checks every number before we use it.
- **Don't estimate the load's weight.** A camera can't see it, so the user types
  it in.
- **Never save the video.** `service.py` already deletes it. Keep it that way.

## Done when

- No test in `vision/` is `xfailed` or `failed`.
- On Veer's 6 clips, heights are within 8 cm of the tape measure and distances
  within 10 cm. Write the real errors in `docs/validation/`, even if they miss.
- A 30-second clip takes under 60 seconds on a laptop.
