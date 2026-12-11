# Heavy Mental

Six daily word games on one static page: **Fiver**, **Hive Mind**, **Loose Ends**, **Square Deal**, **Group Think** and **Middleweight**.
New puzzles arrive at midnight by the player's own clock. Progress and statistics stay in the player's browser.

These are original takes on familiar word-puzzle formats and are not affiliated with any newspaper.

## Layout

| Path | What it is |
|---|---|
| `docs/` | The published site (GitHub Pages serves this folder). `index.html` is built; don't edit it by hand. |
| `docs/words.csv` | The dictionary the page loads: `word,common`. |
| `docs/puzzles/` | Weekly batches, one file per week named for its Friday (`2026-12-18.json`). |
| `src/` | Page source (`app.js`, `app.css`, `app.html`), the standing puzzle banks in `src/data/`, and `build.py`. |
| `tools/` | Puzzle generators and the weekly runbook. |
| `tools/legacy/` | The one-off scripts that built the dictionary and the original banks. |

## Building

```
python3 src/build.py
```

writes `docs/index.html` from `src/`. No dependencies beyond Python 3.

## How new puzzles arrive

Fiver, Hive Mind and Square Deal draw from large banks by date. Middleweight, Loose Ends and Group Think
also get freshly written puzzles: once a week a scheduled Claude run follows `tools/RUNBOOK.md`, writes seven
crosswords (a 12×12 for Friday and six 9×9s that get harder from Monday to Thursday), three Loose Ends boards and seven Group Think grids for an upcoming Friday-to-Thursday week,
and opens a pull request.
**Merging the pull request is the approval.** If a week has no merged batch, those two games fall back on
their standing banks (28 crosswords, 108 boards, 30 word grids), so nothing breaks when a batch is skipped.

## Work-safe

No game uses a crude, explicit, insulting or drug-related word as an answer, and the worst of them are not
accepted as guesses at all. `tools/worksafe.py` defines both tiers, filters `docs/words.csv`, and is run by
the puzzle tools; `python3 tools/worksafe.py scan` re-checks everything.
