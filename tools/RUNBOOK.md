# Weekly puzzle run

You are writing one week of puzzles for Heavy Mental and proposing them as a pull request. The owner reviews
the pull request and merges it; **merging is the approval**. You never merge, never push to `main`, and never
change a week that is already on `main`.

One run produces:

- seven Middleweight crosswords (9×9, a title, two theme entries, about 30 clues each)
- three Loose Ends boards (a theme title, a through-line, 6 to 9 theme words)

for one Friday-to-Thursday week, in `docs/puzzles/<friday>.json`.

Work from the repository root. Scratch files go in `work/` (ignored by git).

## 1. Pick the week

Weeks start on Fridays, counted from 2026-12-18. The target is the earliest such Friday that is

- at least five days after today (the owner needs time to review), and
- not already in `docs/puzzles/` on `main`.

`python3 tools/batch.py used` lists the weeks on file and every title and theme already taken.

Then look at open pull requests (the `gh pr` commands do not work in these sessions; use the REST form):

```
gh api "repos/spaceludwig/heavy-mental/pulls?state=open" --jq '.[] | "\(.number) \(.head.ref) \(.html_url)"'
```

- If one is already open for your target week (branch `batch/<friday>`), do not write another. Say in your
  final message that the earlier batch is still waiting for review, link it, and stop.
- If two or more batch pull requests are open, stop the same way. Do not build a backlog.

## 2. Seven crosswords

For each: invent a **title** and **two theme entries** it winks at.

- The two entries must be the same length, 5 to 7 letters, common words, no plurals of convenience.
- The title is a short pun or familiar phrase with a second meaning: "Shop Talk" (CHISEL, ROUTER),
  "Time Out" (MINUTE, SECOND), "Word Nerd" (ANAGRAM, PANGRAM), "Northern Exposure" (HOCKEY, MITTEN).
- Never reuse a title. Vary the subjects across the week: no two puzzles from the same world.
- Nothing topical, political, or about real living people.

Fill each grid:

```
python3 tools/xw_fill.py "Green Thumb" trowel sprout --seed 1
```

It takes about 70 seconds and prints the grid, its entries, and the entries it is least sure of.
Read **every** entry, not only the flagged ones. Reject the fill if it contains:

- words a well-read adult would not know (ACARI, GUTTA, FOLIA, HORST, LONGE were all rejected before)
- abbreviations, foreign words, partial phrases, or anything crude
- two forms of the same word (USE and USED, APT and APTER)

To reject: append the offending words to `tools/data/ban.txt`, then run again with a new `--seed`.
Ordinary crossword staples (ERA, ORE, EMU, ODE, ERE) are fine in moderation. If three seeds fail,
change the theme pair rather than accepting a weak grid. Proper nouns are acceptable only when famous and
clued as such.

## 3. Clues

Write `work/clues.txt`, one section per puzzle, the title exactly as filled:

```
# Green Thumb
trowel|Hand tool for the garden, or the bricklayer
sprout|What a seed does when it finally commits
elm|Shade tree along many a Main Street
```

Voice: light, quirky, witty and sharp. Dry rather than zany. The reader is clever and should feel it.

Rules that are not negotiable:

- The clue must be **accurate** and match the answer's part of speech, tense and number. A plural answer
  needs a plural clue; a past-tense answer needs a past-tense clue. Check each one.
- The answer never appears in its own clue. Neither does another answer from the same grid.
- Fill-in-the-blanks use three underscores: `Mind the ___`.
- Under 95 characters. Most should be under 50.
- Use plain straight quotes for quoted speech.

Aim for wit in at least half the clues of every puzzle, and give the two theme entries the best lines.
A straight definition is fine for a dull short word, but never three in a row.

| Flat (rewrite it) | Better |
|---|---|
| EMU: Large flightless bird | Bird that once won a war against Australia |
| OPERA: Drama with singing | Drama in which dying takes ten minutes of singing |
| SOCKS: Foot coverings | Dryer casualties |
| WISDOM: Good judgment | It reportedly comes with age, and leaves with certain teeth |
| ROUTER: Woodworking tool | It cuts grooves in wood, or gets unplugged and plugged back in |
| UGH: Sound of disgust | Monday, in a word |
| TOAST: Browned bread | Bread's second career |

A word that recurs across puzzles (ERA, EMU, ORE) gets a different clue every time.

## 4. Three Loose Ends boards

Write `work/themes.json`:

```
[{"c": "Knead to know", "s": "BAKERY", "pool": ["croissant","baguette","scone","muffin","bagel","brioche","pretzel","danish","sourdough","focaccia","eclair","strudel"]}]
```

- `c` is the title shown to the player: a hint, not a label. It should make sense only once the
  through-line is found ("Full stop" for PUNCTUATION, "Bone to pick" for SKELETON).
- `s` is the through-line: one word or a run-together phrase of 6 to 14 letters that names the theme.
- `pool` is 10 to 14 single words of 4+ letters that plainly belong. The script picks a subset that fills
  the board exactly. No hyphens, no spaces, no word that contains another pool word.
- Never reuse a title or a through-line. Don't pick a theme that matches one of this week's crosswords.

```
python3 tools/boards.py work/themes.json work/boards.json
```

## 5. Assemble and check

```
python3 tools/batch.py assemble --start <friday> --xw work/xw/a.json work/xw/b.json ... \
    --clues work/clues.txt --boards work/boards.json
```

The crosswords run in the order given, Friday first. Put the gentlest grid on Monday and the two you are
proudest of on Friday and Saturday. Fix every `ERROR`. Read every `warning` and fix the ones that are real.

Then read the whole batch once more as the solver would, clue by clue against its answer, and rewrite
anything inaccurate, flat, or repeated.

## 6. Open the pull request

```
git checkout -b batch/<friday>
git add docs/puzzles/<friday>.json tools/data/ban.txt
git commit -m "Puzzles for <friday> week"
git push -u origin batch/<friday>
python3 tools/batch.py review docs/puzzles/<friday>.json > work/REVIEW.md
gh api repos/spaceludwig/heavy-mental/pulls -f title="Puzzles for <d Mon> to <d Mon YYYY>" \
    -f head="batch/<friday>" -f base=main -F body=@work/REVIEW.md --jq .html_url
```

If the push works but the pull request cannot be opened, give the owner this link instead, which opens
one in a tap: `https://github.com/spaceludwig/heavy-mental/compare/main...batch/<friday>?expand=1`

The pull request must contain only that week's puzzle file and, if you added to it, the ban list.
Do not touch `src/`, `docs/index.html`, or any other week.

## 7. Report

End with a short message for the owner: the link to the pull request, the seven titles, and an honest
note naming the clues or grids you think are weakest. Do not describe the batch as better than it is.

## When the owner asks for changes

Edit the clue text in `docs/puzzles/<friday>.json` on the batch branch, run
`python3 tools/batch.py check docs/puzzles/<friday>.json`, commit and push. The pull request updates itself.
To replace a whole grid, refill it, re-run `assemble`, and push. Still never merge.

## Other upkeep

- `python3 src/build.py` rebuilds `docs/index.html` after any change in `src/`. Page changes go in their
  own pull request, never in a batch.
- Square Deal (368 squares) and Hive Mind (346 hives) simply reshuffle when their banks run out, in about a
  year. Refilling them means re-running `tools/legacy/gen_lb.py` or `gen_bee.py` from inside `tools/data/`.
