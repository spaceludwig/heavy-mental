# Weekly puzzle run

You are writing one week of puzzles for Heavy Mental and proposing them as a pull request. The owner reviews
the pull request and merges it; **merging is the approval**. You never merge, never push to `main`, and never
change a week that is already on `main`.

One run produces:

- seven Middleweight crosswords: Friday's is 12×12 (about 50 clues), the other six are 9×9 (about 30 clues);
  each has a title and two theme entries, and the clues get harder from Monday to Thursday
- three Loose Ends boards (a theme title, a through-line, 6 to 9 theme words)
- seven Group Think grids (sixteen words that sort into four groups of four)

for one Friday-to-Thursday week, in `docs/puzzles/<friday>.json`.

Work from the repository root. Scratch files go in `work/` (ignored by git).

## Work-safe, always

Every game has to be fit for a work screen. No answer, grid entry, theme word, clue, title or category may
be crude, sexually explicit, a slur, an insult aimed at a group, or about illicit drugs, and no clue should
lean on a double meaning that is. `tools/worksafe.py` holds the word patterns; the grid filler will not use
those words, `boards.py` refuses them, and `batch.py check` reports any as an `ERROR`. The patterns cannot
catch everything, so read with that in mind: if a word or clue would make someone wince in a meeting,
replace it.

## 1. Pick the week

Weeks start on Fridays, counted from 2026-12-18. The target is the earliest such Friday that is

- at least five days after today (the owner needs time to review), and
- not already in `docs/puzzles/` on `main`.

`python3 tools/batch.py used` lists the weeks on file and every title, theme and Group Think category already taken.

Then look at open pull requests (the `gh pr` commands do not work in these sessions; use the REST form):

```
gh api "repos/spaceludwig/heavy-mental/pulls?state=open" --jq '.[] | "\(.number) \(.head.ref) \(.html_url)"'
```

- If one is already open for your target week (branch `batch/<friday>`), do not write another. Say in your
  final message that the earlier batch is still waiting for review, link it, and stop.
- If two or more batch pull requests are open, stop the same way. Do not build a backlog.

## 2. Seven crosswords

Friday's crossword is the big one, 12×12. Saturday to Thursday are 9×9.

For each: invent a **title** and **two theme entries** it winks at.

- The two entries must be the same length, common words, no plurals of convenience: 5 to 7 letters for a
  9×9, 6 to 8 letters for Friday's 12×12.
- The title is a short pun or familiar phrase with a second meaning: "Shop Talk" (CHISEL, ROUTER),
  "Time Out" (MINUTE, SECOND), "Word Nerd" (ANAGRAM, PANGRAM), "Northern Exposure" (HOCKEY, MITTEN).
- Never reuse a title. Vary the subjects across the week: no two puzzles from the same world.
- Nothing topical, political, or about real living people.

Fill each grid:

```
python3 tools/xw_fill.py "Green Thumb" trowel sprout --seed 1
python3 tools/xw_fill.py "Out of Office" vacation sunblock --size 12 --seed 1     # Friday
```

A 9×9 takes about 70 seconds and a 12×12 about 150. Each run prints the grid, its entries, and the entries
it is least sure of. Run no more than two fills at once; they share the machine and get worse if crowded.

The filler only uses words graded 2 or 3 in `tools/data/grades.txt` (3 = everyday, 2 = known to most
well-read adults, 1 = obscure, 0 = never). If a word it used should not be there, lower its grade in that
file as well as banning it; if a good word is missing, raise it.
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

Aim for a joke or a twist in about two thirds of the clues of every puzzle, and in nearly all of Friday's.
Give the two theme entries the best lines. A straight definition is fine for a dull short word, but never
three in a row. Funny and hard are different dials: a clue can be both, and on the later days it should be.

### The weekly ramp

The owner found a week of same-strength puzzles too easy. Difficulty now climbs through the week, and it
comes from the clues, not from obscure answers: every entry stays a word the solver knows.

| Day | Level | What the clues do |
|---|---|---|
| Friday (12×12) | medium | The showpiece and the funniest. Most clues give one clear way in; a few misdirect. |
| Saturday, Sunday | medium | As Friday, at 9×9. |
| Monday | gentle | Definition with a wink. Two ways in ("X, or Y") and fill-in-the-blanks are welcome. |
| Tuesday | a step up | Mostly one way in. Fewer fill-in-the-blanks. |
| Wednesday | tricky | Misdirection on at least half the clues: the surface points somewhere else. No "X, or Y". |
| Thursday | hard | Nearly every clue needs a second thought. Short, sly, ambiguous in part of speech; question-mark wordplay allowed. No fill-in-the-blanks. Still strictly accurate and fair. |

The same answer at three levels:

| Answer | Monday | Wednesday | Thursday |
|---|---|---|---|
| TAR | Road-surfacing goo, or an old sailor | It keeps the road together | Pitch |
| ORE | Rock with prospects | Mine, all mine | It's refined at great expense |
| ERA | Stretch of history with a name | Time that only gets named once it's over | Long time |
| NAG | Remind, then remind again | Horse past its prime | Ride |
| BEDS | Where flowers and teenagers stay till noon | They get made and then lied in | Garden plots |

A hard clue is one the solver kicks themselves over, never one they could not have known. If the only way
to solve it is to already know a fact, it is trivia, not difficulty; rewrite it.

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

## 5. Seven Group Think grids

Write `work/groups.json`: a list of seven puzzles, Friday first, each with four groups ordered from plain
to sneaky.

```
[{"g": [{"n": "They do the heavy lifting", "w": ["CRANE","HOIST","WINCH","PULLEY"]},
        {"n": "Complain", "w": ["GRIPE","MOAN","CARP","BEEF"]},
        {"n": "Birds that are also verbs", "w": ["DUCK","SWALLOW","QUAIL","GROUSE"]},
        {"n": "Black___", "w": ["BIRD","MAIL","SMITH","JACK"]}]}]
```

The owner found the first grids too easy: the categories were on the nose ("Fish", "Organs", "Fingers"),
so the groups sorted themselves. The bar is higher now.

What makes one good:

- **At most one plain category per grid**, and even that one needs a trap in it. The other three should be
  oblique: what the things have (teeth, rings, an eye), what is done to them (broken, cast, drawn), a second
  meaning (birds that are also verbs), a missing word, a sound, or a hidden word.
- **Build a decoy theme across the grid.** Five or six words should seem to share something that is not a
  category at all (six birds, of which four are verbs and one follows "Black"). The obvious first guess
  should be wrong.
- **Fakeouts are the point.** At least five words in every grid should look at home in a second group, and
  every group should hold at least one word that pulls harder toward another. A grid with no overlaps is a
  sorting exercise; rewrite it.
- **No free group.** If four words can only go together and nothing else tempts them, that group is a gift.
  One anchor word that fits nowhere else is fine; four are not.
- **Exactly one solution.** For each group, list every one of the sixteen words that could belong to it.
  At least one group must have exactly four candidates, and working outward from it must force every other
  word into a single home. If two different sortings both work, change a word.
- **Order the groups plain to sneaky.** The last is usually wordplay: a missing word (`Black___`,
  `___chair`), homophones, anagrams, hidden words, palindromes, words with two pronunciations. Every grid
  should have one.
- **Check real-world overlaps, not only your intended ones.** Jupiter has rings; a ballot is cast; a cyclone
  has an eye. If a word truly fits a group you did not put it in, the grid has two answers.
- The category name is shown only after the group is found, so make it short and exact. Once revealed it
  should feel obvious and fair, never a stretch.
- Words are single words of 2 to 10 capital letters, common enough that nobody loses for not knowing one.
  Fictional characters and place names are fine; no real living people, no brand trivia.
- Never reuse a category from the list `batch.py used` prints, and vary the subjects across the week and
  against this week's crosswords and boards.

## 6. Assemble and check

```
python3 tools/batch.py assemble --start <friday> --xw work/xw/a.json work/xw/b.json ... \
    --clues work/clues.txt --boards work/boards.json --groups work/groups.json
```

The crosswords run in the order given, Friday first, so the first file is the 12×12. Put the grid with the
plainest vocabulary on Monday and write each day's clues to its level on the ramp. Fix every `ERROR`. Read every `warning` and fix the ones that are real.

Then read the whole batch once more as the solver would, clue by clue against its answer, and rewrite
anything inaccurate, flat, or repeated. Solve each Group Think grid from the sixteen words alone and confirm
there is only one way through.

## 7. Open the pull request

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

## 8. Report

End with a short message for the owner: the link to the pull request, the seven titles, the board themes,
and an honest note naming the clues, grids or Group Think puzzles you think are weakest. Do not describe the batch as better than it is.

## When the owner asks for changes

Edit the clue text (or a Group Think word or category) in `docs/puzzles/<friday>.json` on the batch branch, run
`python3 tools/batch.py check docs/puzzles/<friday>.json`, commit and push. The pull request updates itself.
To replace a whole grid, refill it, re-run `assemble`, and push. Still never merge.

## Other upkeep

- `python3 tools/worksafe.py scan` checks every bank, every batch and the dictionary for words that are not
  work-safe. Run it after any change to a bank or to `docs/words.csv`; `worksafe.py apply` re-filters the
  dictionary after the patterns change.
- `python3 src/build.py` rebuilds `docs/index.html` after any change in `src/`. Page changes go in their
  own pull request, never in a batch.
- Square Deal (368 squares) and Hive Mind (346 hives) simply reshuffle when their banks run out, in about a
  year. Refilling them means re-running `tools/legacy/gen_lb.py` or `gen_bee.py` from inside `tools/data/`.
- Featherweight (60 grids for a new reader) is not part of the weekly run. Its words and clues live in
  `tools/data/kids.txt`; `python3 tools/kids_fill.py` rebuilds the bank. See the README.
- Busy Bee (120 hives for a new reader) is not part of the weekly run either. Its answer words live in
  `tools/data/kids_hive.txt`; `python3 tools/kids_hive.py` rebuilds the bank. See the README.
- Step Change, Under Wraps, Mixed Signals and Flyweight draw from standing banks and are not part of the
  weekly run. `tools/more_games.py` rebuilds three of them; Under Wraps is `src/data/crypt_lines.txt`. See the README.
