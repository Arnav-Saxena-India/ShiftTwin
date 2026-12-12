# engine

Scores a lifting station and finds a better layout. **Owner: Rishabh.**

This is the heart of ShiftTwin. Every number on screen comes from here.

```bash
pip install -e contracts -e "engine[dev]"
pytest engine
uvicorn shifttwin_engine.service:app --port 8101 --reload   # localhost:8101/docs
```

## Tasks, in order

Each function has a stub and its tests already. Write the function until its
tests pass.

| # | File | What to write | Tests |
|---|---|---|---|
| 1 | `lifft.py` | Three short equations, given in the file. Start here. | `test_lifft.py` |
| 2 | `niosh.py` | Six multipliers and the lifting index | `test_niosh.py` |
| 3 | `reba.py` | The REBA lookup tables, and angles from joints | `test_body.py` |
| 4 | `posture.py` | How a body stands to reach a point | `test_body.py` |
| 5 | `score.py`, `replay.py` | Combine 1 to 4 for every body size | `test_search.py` |
| 6 | `optimise.py` | Search layouts with Optuna | `test_search.py` |

## Notes that will save you time

- **Posture is the hard one.** Treat the body as a side-view chain: shank, thigh,
  trunk, upper arm, forearm. Try a grid of trunk and knee bends, solve the arm as
  a two-bone reach, and keep the least awkward pose that reaches and stays
  balanced. Segment lengths as a share of height are in Drillis and Contini (1966).
- **NIOSH and LiFFT measure different distances.** NIOSH measures from the
  ankles. LiFFT measures from the lower spine, which moves back as a person bends.
- **Score the worst-off worker**, not the average one. A bin set for a tall
  person can hurt a short one.
- **A shift of equal lifts adds up in a straight line.** That is correct. Don't
  bend the curve to make it look dramatic.
- **If a solver fails, raise an error.** Don't replace a bad value with 0.

## Done when

- No test in `engine/` is `xfailed` or `failed`.
- `optimise` tests 3,000 layouts in under 5 seconds on a laptop.
- Results say `"source": "engine"`.

## References

- Waters et al. (1993), and the NIOSH *Applications Manual for the Revised NIOSH
  Lifting Equation* (94-110), which has the frequency table
- Hignett and McAtamney (2000), *Rapid Entire Body Assessment*
- Gallagher et al. (2017), LiFFT, doi:10.1016/j.apergo.2017.04.016
- Zelik et al. (2022), doi:10.1016/j.apergo.2021.103619, the source of the LiFFT
  equations and test values used here
