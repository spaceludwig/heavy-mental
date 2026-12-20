# Heavy Mental

Ten daily word games on one static page: **Fiver**, **Hive Mind**, **Loose Ends**, **Square Deal**, **Group Think**, **Mixed Signals**, **Step Change**, **Under Wraps**, **Flyweight** and **Middleweight**.
Two more sit under them for small solvers, made for a child who has just learned to read: **Featherweight**, a 6×6 crossword, and **Busy Bee**, a gentler Hive Mind.
New puzzles arrive at midnight by the player's own clock. Progress and statistics stay in the player's browser.

These are original takes on familiar word-puzzle formats and are not affiliated with any newspaper.

## Layout

| Path | What it is |
|---|---|
| `docs/` | The published site (GitHub Pages serves this folder). `index.html` is built; don't edit it by hand. |
| `docs/words.csv` | The dictionary the page loads: `word,common`. |
| `docs/puzzles/` | Weekly batches, one file per week named for its Friday (`2026-12-18.json`). |
| `src/` | Page source (`app.js`, `app.css`, `app.html`), the standing puzzle banks in `src/data/`, and `build.py`. |
| `tools/` | Puzzle generators and the weekly runbook. `kids_fill.py` and `data/kids.txt` make Featherweight; `kids_hive.py` and `data/kids_hive.txt` make Busy Bee. |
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

## Step Change, Under Wraps, Mixed Signals, Flyweight

Four games that draw by date from standing banks and need no weekly writing.

| Game | What it is | Bank | Made by |
|---|---|---|---|
| Step Change | Word ladder: change one letter a step. Par is the shortest route through everyday words. | `src/data/ladder_bank.json`, 240 | `python3 tools/more_games.py ladder`, from `tools/data/ladder_pairs.txt` plus random pairs |
| Under Wraps | Cryptogram: one dry line in a letter-for-letter code drawn from the date. | `src/data/crypt_lines.txt`, 100 lines | Written by hand, one a line (28 to 92 characters) |
| Mixed Signals | Anagram chain: scrambled words on a theme; their marked letters spell a last word. | `src/data/mix_bank.json`, 91 | `python3 tools/more_games.py mix`, from `tools/data/mix_themes.txt` |
| Flyweight | 5×5 crossword with a timer. Shares Middleweight's board code. | `src/data/mini_bank.json`, 60 | `python3 tools/more_games.py mini` (a few minutes) |

Flyweight's grids use only words that already have a hand-written clue in the Middleweight bank or a merged
weekly batch, and reuse those clues, so the bank grows richer if it is rebuilt after more batches merge.
Run `python3 src/build.py` after rebuilding any bank; the build checks every bank.

## Featherweight

A 6×6 crossword for a brand-new reader, listed on its own under the main games and not counted in their tally.
No clock and no way to lose; a word spelled right turns pink and locks. It draws by date from a bank of 60
grids in `src/data/kids_bank.json`.

Every answer and clue comes from `tools/data/kids.txt` (`word|clue`, a leading `*` marks a favourite word;
each grid has at least two). To add or change words, edit that file, then:

```
python3 tools/kids_fill.py      # rebuilds the 60 grids; takes several minutes
python3 src/build.py
```

Rebuilding reshuffles which grid falls on which day. Keep the words to ones a seven-year-old knows, the clues
short and plain, and leave out pop culture.

## Busy Bee

Hive Mind for the same small solver, listed beside Featherweight. Seven letters, words of three letters or
more, and every word to find is one a seven-year-old knows. The answers show as rows of blanks; finding half
makes her a Honey Maker. Other real words are accepted as bonus words. It draws by date from 120 hives in
`src/data/kids_bee.json`.

The answer words are `tools/data/kids_hive.txt` plus the Featherweight words. To add or change words, edit
that file, then:

```
python3 tools/kids_hive.py      # rebuilds the 120 hives; takes a few seconds
python3 src/build.py
```

## Work-safe

No game uses a crude, explicit, insulting or drug-related word as an answer, and the worst of them are not
accepted as guesses at all. `tools/worksafe.py` defines both tiers, filters `docs/words.csv`, and is run by
the puzzle tools; `python3 tools/worksafe.py scan` re-checks everything.
