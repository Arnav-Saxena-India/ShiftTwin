# The limits model, trained on Adaption

A site manager types "we can't move the conveyor, and the bin can't go above
90 cm". Something has to turn that into numbers the layout search can obey. We
fine-tune a small language model for that one job on
[Adaption](https://adaptionlabs.ai), with its AutoScientist trainer.

| | |
|---|---|
| Base model | Qwen3.5-2B, the smallest one AutoScientist offers |
| Method | LoRA, with the settings AutoScientist picks |
| Training data | 3,000 sentences with their answers, made by [`make_data.py`](../make_data.py). No personal data. |
| Extra rows made by Adaption | None |
| Run | [`run.json`](run.json), read back from Adaption |
| **Result** | **Finished in 18 minutes on 15 December 2026. Beat the base model in 56.2% of comparisons, below AutoScientist's 70% target. One of up to three rounds was run.** |

[`sample.csv`](sample.csv) shows ten of the training rows.

## How it is judged

1. **Win rate**, from Adaption: how often the trained model's answer beats the
   base model's answer. AutoScientist trains up to three times and stops early
   at 70%.
2. **Sentences fully right**, from us: [`evaluate.py`](../evaluate.py) on 500
   sentences that use wordings never seen in training, and that were never
   uploaded. The rules we wrote by hand get 450 of 500 (90.0%), so that is the
   score to beat.

## What it does in the app

The website reads limits with the hand-written rules, which need no key and no
internet. The trained model is **not connected yet**. It only will be if it
beats the rules on the 500 sentences. Either way it never calculates a score.

## Run it

Put the key in the `ADAPTION_API_KEY` environment variable, never in a file here.

```bash
pip install "adaption>=0.21"
python advisor/training/make_data.py
python advisor/training/adaption/tune.py prepare
python advisor/training/adaption/tune.py upload
python advisor/training/adaption/tune.py train      # spends credits
python advisor/training/adaption/tune.py status
python advisor/training/adaption/tune.py download
```
