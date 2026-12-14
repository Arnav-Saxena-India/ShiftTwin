# ShiftTwin

**Fix the workstation, not the worker.**

**Live demo:** https://shift-twin.vercel.app/

Take one lift from the CCTV you already have. ShiftTwin replays it across a whole
shift, searches thousands of station layouts, and tells you what to move. One
change helps everyone who uses that station.

![The home page: a worker bends to a low bin while the shift clock runs](docs/images/home.jpg)

Team T37 · HealthTech Buildathon · Track 04, Catching Injuries Before They Happen

```text
  CCTV clip  ─▶ vision ─▶ engine ─▶ advisor ─▶ web
               measures   scores and  explains   shows the shift
               the lift   searches    the fix    before and after
                     └──── api joins them and stores stations ────┘
```

## Folders

| Folder | What it does | Owner |
|---|---|---|
| [`engine/`](engine) | Scores a station with NIOSH, REBA and LiFFT, then searches for a better layout | Prayag |
| [`vision/`](vision) | Turns a CCTV clip into station measurements | Rishabh |
| [`advisor/`](advisor) | Reads site limits in plain language and explains the fix | Arnav |
| [`web/`](web) | The website, the 3D replay and the report | Prayag |
| [`api/`](api) | Stores stations and joins the modules | Arnav |
| [`contracts/`](contracts) | The data shapes everyone shares | Prayag |
| [`docs/`](docs) | Deck, research, validation and pitch | Veer |

**New here?** Read [TEAM.md](TEAM.md) for your tasks, then
[CONTRIBUTING.md](CONTRIBUTING.md) to set up your fork.

## Run the API

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -e contracts -e engine -e "vision[video]" -e advisor -e "api[dev]"
uvicorn shifttwin_api.main:app --port 8000 --reload
```

Open http://localhost:8000/docs. `vision[video]` is a large download: it adds
OpenCV and MediaPipe, and uploading a clip fails without it.

## Run the website

It needs Node 20.9 or newer. Leave the API running and open a second terminal:

```bash
cd web
npm install
npm run dev
```

Open http://localhost:3000. Without the API, the site still works and shows the
sample stations.

![The studio at the end of a shift, past the limit since 13:10](docs/images/studio.jpg)

## Trained on Adaption

A site manager's limits come in plain words: "we can't move the conveyor, and
the bin can't go above 90 cm". We are fine-tuning a small language model
(Qwen3.5-2B) on [Adaption](https://adaptionlabs.ai) to turn such sentences into
numbers the layout search can obey. It trains on 3,000 sentences we generated,
and is tested on 500 it has never seen, against our hand-written rules (90.0%).

The data, the script and the run are in
[`advisor/training/adaption/`](advisor/training/adaption). The website uses the
rules until the trained model beats them.

## What we claim, and what we don't

- We compare layouts using published equations. We don't measure the force
  inside anyone's spine.
- LiFFT risk is the chance that a *job* would be classed as high-risk. It is not
  the chance that a person gets hurt.
- The language model never calculates a score. Every number comes from a formula.
- We keep joint positions, never the footage. Nobody is identified or ranked.
- ShiftTwin helps a safety team decide. It does not replace an ergonomist.

Parts of the website are adapted from an earlier project. See
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
