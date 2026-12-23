# Balance notes

## Where the campaign stands

`task balance` plays every level with seven scripted plans and prints the tables
below. It takes two or three minutes for twelve games of each; `N=30 task balance`
plays more. The build plays the same twelve and fails if a plan wins fewer or
more than the range written down for it in `src/sim/plans/`. With twelve games
those ranges have to be wide: they catch a level that has changed, not one that
has moved a little.

The steward is `src/sim/planner.ts`. It reads the hall it is given, so it can
play any map. Every plan has the same opening (a Lair of 4, a Hatchery of 2, a
Treasury of 2; the vault first in a poor hall). After that:

- **The opening, then nothing** spends no more gold.
- **The Gwyllgi's rooms** are a Treasury of 3 and a Lair of 6.
- **More rooms** goes on to a Lair of 9, a Treasury of 6 and a Hatchery of 3.
- **Engines** are boulder, pit, hoard, boulder, pit, bell.
- **All of it** buys the engines and then the rooms, carries rested creatures to
  the fight, mends the worst hurt, and buys the emissary's ward or healing.

"Heart left", "creatures lost" and "gold unspent" are averages of every game,
won or lost. "Quiet" is the share of the time with no mortal in the hall.

### What each level is meant to be

Doing nothing after the opening should win the Cairn most of the time, the Seam
sometimes, and the rest hardly ever. A steward who uses everything should win
nearly always, and need to more with each level from the Pool on. The build
enforces these ranges, and one for each of the other plans:

| Level | The opening, then nothing | More rooms | The Gwyllgi's rooms and engines | All of it, with the hand, Mend and trades |
| --- | --- | --- | --- | --- |
| The Cairn | 50 to 95% | 90 to 100% | 90 to 100% | 95 to 100% |
| The Seam | 5 to 50% | 85 to 100% | 85 to 100% | 95 to 100% |
| The Pool | 0 to 15% | 65 to 100% | 60 to 100% | 90 to 100% |
| The Fair Court | 0 to 25% | 40 to 90% | 75 to 100% | 85 to 100% |
| The Hunt Returns | 0 to 10% | 30 to 90% | 25 to 85% | 60 to 100% |

### What each level is

30 games each, after the retuning in #73:

#### The Cairn

| Plan | Won | Heart left | Creatures lost | Gold unspent | Quiet |
| --- | --- | --- | --- | --- | --- |
| The opening, then nothing | 21 of 30 (70%) | 57 | 4.6 | 98 | 49% |
| The Gwyllgi's rooms, then nothing | 30 of 30 (100%) | 100 | 0.7 | 149 | 64% |
| More rooms | 30 of 30 (100%) | 100 | 0.8 | 64 | 66% |
| Engines, no more rooms | 30 of 30 (100%) | 100 | 0.1 | 90 | 75% |
| The Gwyllgi's rooms and engines | 30 of 30 (100%) | 100 | 0.2 | 80 | 75% |
| All of it, with the hand, Mend and trades | 30 of 30 (100%) | 100 | 0.5 | 5 | 77% |
| The same, calling each wave early | 30 of 30 (100%) | 100 | 0.0 | 42 | 70% |

#### The Seam

| Plan | Won | Heart left | Creatures lost | Gold unspent | Quiet |
| --- | --- | --- | --- | --- | --- |
| The opening, then nothing | 6 of 30 (20%) | 16 | 5.9 | 91 | 56% |
| The Gwyllgi's rooms, then nothing | 30 of 30 (100%) | 99 | 1.8 | 85 | 68% |
| More rooms | 30 of 30 (100%) | 99 | 2.1 | 42 | 67% |
| Engines, no more rooms | 30 of 30 (100%) | 97 | 0.6 | 30 | 75% |
| The Gwyllgi's rooms and engines | 30 of 30 (100%) | 99 | 1.5 | 28 | 70% |
| All of it, with the hand, Mend and trades | 30 of 30 (100%) | 100 | 0.2 | 18 | 76% |
| The same, calling each wave early | 30 of 30 (100%) | 99 | 0.1 | 53 | 66% |

#### The Pool

| Plan | Won | Heart left | Creatures lost | Gold unspent | Quiet |
| --- | --- | --- | --- | --- | --- |
| The opening, then nothing | 0 of 30 (0%) | 0 | 5.0 | 96 | 43% |
| The Gwyllgi's rooms, then nothing | 7 of 30 (23%) | 20 | 9.3 | 144 | 46% |
| More rooms | 27 of 30 (90%) | 88 | 5.9 | 171 | 49% |
| Engines, no more rooms | 6 of 30 (20%) | 20 | 5.9 | 81 | 47% |
| The Gwyllgi's rooms and engines | 26 of 30 (87%) | 82 | 2.9 | 82 | 54% |
| All of it, with the hand, Mend and trades | 30 of 30 (100%) | 100 | 1.7 | 50 | 59% |
| The same, calling each wave early | 30 of 30 (100%) | 100 | 1.1 | 82 | 51% |

#### The Fair Court

| Plan | Won | Heart left | Creatures lost | Gold unspent | Quiet |
| --- | --- | --- | --- | --- | --- |
| The opening, then nothing | 2 of 30 (7%) | 1 | 3.9 | 81 | 38% |
| The Gwyllgi's rooms, then nothing | 21 of 30 (70%) | 27 | 1.2 | 118 | 41% |
| More rooms | 20 of 30 (67%) | 31 | 5.0 | 41 | 40% |
| Engines, no more rooms | 18 of 30 (60%) | 30 | 1.3 | 81 | 44% |
| The Gwyllgi's rooms and engines | 29 of 30 (97%) | 56 | 4.3 | 50 | 49% |
| All of it, with the hand, Mend and trades | 30 of 30 (100%) | 56 | 7.1 | 33 | 50% |
| The same, calling each wave early | 30 of 30 (100%) | 64 | 4.3 | 45 | 44% |

#### The Hunt Returns

| Plan | Won | Heart left | Creatures lost | Gold unspent | Quiet |
| --- | --- | --- | --- | --- | --- |
| The opening, then nothing | 0 of 30 (0%) | 0 | 8.0 | 112 | 41% |
| The Gwyllgi's rooms, then nothing | 5 of 30 (17%) | 3 | 14.9 | 143 | 39% |
| More rooms | 19 of 30 (63%) | 19 | 15.8 | 189 | 38% |
| Engines, no more rooms | 1 of 30 (3%) | 0 | 9.0 | 82 | 39% |
| The Gwyllgi's rooms and engines | 16 of 30 (53%) | 12 | 11.8 | 116 | 39% |
| All of it, with the hand, Mend and trades | 26 of 30 (87%) | 48 | 13.3 | 38 | 42% |
| The same, calling each wave early | 24 of 30 (80%) | 44 | 11.6 | 56 | 43% |

What they say:

- **The levels are in order.** Every plan here wins no more often on a later
  level than an earlier one, within chance, with one exception: the Gwyllgi's
  rooms alone, or engines alone, do better on the Fair Court than on the Pool.
- **Using everything is worth more as the campaign goes on.** Against a steward
  who only builds rooms it is worth 3 games in 30 on the Pool, 10 on the Fair
  Court and 7 on the Hunt Returns, and 12, 25 and 29 points of the Heart.
- **It is still a script.** Nobody who has not played before has tried the
  campaign yet. #73 asks for three people, and stays open until they have.

`docs/backlog-game.md` has the table this started from, played by an older
script before M9.

### The other sorts of year

A campaign hall is played in a quiet year, a common one or a bad one, chosen at
the briefing (`src/data/years.ts`). Everything above is a common year. The
others change only these, and the briefing says so for each hall:

| | Gold to start with | Peace after a wave | Waves |
| --- | --- | --- | --- |
| A quiet year | 50 more | 35 seconds | Every one but the first is short of a Harper, or of a Knight if it has no Harper |
| A common year | as written | 20 seconds | as written |
| A bad year | 10 less | 12 seconds | A fifth sooner, and every one but the first has another Knight and another Harper (on the Fair Court, another Reliquary bearer and another Harper) |

Games won out of 30, quiet, common and bad:

| Level | Opening: quiet | common | bad | Rooms: quiet | common | bad | All of it: quiet | common | bad |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| The Cairn | 30 | 21 | 0 | 30 | 30 | 30 | 30 | 30 | 30 |
| The Seam | 29 | 6 | 0 | 30 | 30 | 25 | 30 | 30 | 30 |
| The Pool | 1 | 0 | 0 | 30 | 27 | 18 | 30 | 30 | 29 |
| The Fair Court | 3 | 2 | 0 | 23 | 20 | 2 | 30 | 30 | 15 |
| The Hunt Returns | 0 | 0 | 0 | 29 | 19 | 14 | 30 | 26 | 15 |

- **More mortals alone do not make a hall harder.** Another Knight in each wave
  left the Fair Court and the Hunt Returns as they were, or easier: each one who
  dies frightens the rest, and has a purse. It took the shorter clock and the
  Harper, who steadies them.
- **A bad year takes only 10 gold.** With 30 gone the Cairn cannot pay for a
  Lair, a Hatchery and a Treasury, and was lost before anybody came.
- The build plays the opening, the rooms and all of it in the other two years,
  with a range for each.

### What was changed

- **The Cairn** opens with one knight and two levies instead of two knights, and
  its last wave has no priest. Three hounds could not get over the first wave
  before the second came, so the opening alone lost every game.
- **The Seam** has a third levy in its last wave. Its 90 gold was not the trouble:
  see the advice below.
- **The Pool** gave away its two water-horses. A Pool under the rock that nobody
  had dug to still counted, so they came at once. Now the hall has to be able to
  walk to the water, and there are two pools of two tiles, as the briefing says.
  Its waves are larger.
- **The Hunt Returns** has fewer levies and more knights. Levies die first and
  take everybody's nerve with them, so adding them made a wave easier. The same
  is true of the Fair Court, where no larger wave did better than the one it has.
- **A hall that cannot recover is told so.** With no vault and too little gold for
  one, or a wave close and nobody who would come to fight it, a line over the
  board says what is wrong and one thing that mends it.

The rest of this file is the record of earlier passes, oldest first. Its first
sections used a script that only knew the Cairn's map, since removed.

## The first passes (M1 to M4)

The target for the Cairn (level 1, three waves) is that a first-time player
wins on the second attempt. We approximate "a first-time player on their
second attempt" with a scripted steward: it digs out
room and a bent corridor, builds a Lair of 4 and a Hatchery of 2 before
anything else, then a Treasury, then grows, keeping a float of 30 gold for
wages once the first three rooms stand. It lays no clever traps and never
kites. The build played twenty seeds and failed if fewer than
60% of them survived the third wave.

## Where it landed

| Pass | Change | Survival (20 seeds) |
| --- | --- | --- |
| 0 | M1–M3 as first written | 6/20 (30%) |
| 1 | Wages halved; regeneration 0.25/s out of combat; meal heals 6, nap 15; bot keeps a 30g float | 9/20 (45%) |
| 2 | Cairn waves lose the reliquary bearer and one levy per wave; lord and bearer move to the Siege | 11/20 (55%) |
| 3 | Bot builds hound rooms before the vault | 9/20 (45%) — worse, see below |
| 4 | Angry creatures no longer sulk; first payday at 90s; regeneration 0.5/s | **16/20 (80%)** |

## What the traces showed

**Gold sat at zero all game.** Every pass before the fourth lost to the same
shape: the steward spends the purse on rooms, the first payday at 60s finds
nothing in the vault, and every creature is marked unpaid. Wages of 20 a hound
and 25 a Gwyllgi came to 130 a minute with a full hall, against a map that
holds about 675 gold in seams over its whole life. Halving wages was the
first fix and not enough on its own.

**Anger disarmed the hall.** The mood system made an angry creature "sulk":
it would only bother with a mortal within three tiles. Combined with the
unpaid flag that meant a missed payday turned every defender passive exactly
as the first wave walked past them to the Heart. Pass 3 made this worse, not
better, because building hound rooms first meant the vault was empty at the
60s payday in more seeds. The fix is that anger now stops a creature
regenerating instead of stopping it fighting, and the first payday waits
until 90s, after the first wave. Anger still matters: a creature that is
twice unpaid leaves, and a stewing one stays wounded.

**Defenders went into wave 2 still bleeding.** Hounds at 34 HP against
knights at 40 HP and 5 a blow are both glass; whichever side is fresher wins.
With 55s between waves and only meals and naps to heal, the hall's creatures
met the second wave at half strength. Regeneration of 0.5 HP/s out of combat
(not while angry) gives them back about 25 HP between waves.

**The reliquary bearer is a level-1 loss.** Nothing within two and a half
tiles of the bearer will fight; once he stands beside the Heart the whole
chamber is a hush and the knights strike freely. That is the right threat for
a later level with boulders and a Ceffyl Dŵr on hand, not for the Cairn. He
and the Cantref Lord now appear in the Siege schedule.

## Numbers changed

| Thing | Before | After | Why |
| --- | --- | --- | --- |
| Cŵn Annwn wage | 20 | 8 | 130/min was more than the map earns |
| Pwca wage | 10 | 4 | ditto |
| Gwyllgi wage | 25 | 12 | ditto |
| Ceffyl Dŵr wage | 30 | 15 | ditto |
| Afanc wage | 60 | 30 | ditto |
| First payday | 60s | 90s | after the first wave, not during it |
| Out-of-combat regeneration | none | 0.5 HP/s (not while angry) | defenders meet wave 2 fresh |
| Meal heal | 3 | 6 | |
| Nap heal | 10 | 15 | |
| Angry creatures | engage only within 3 tiles | engage normally, no regeneration | anger must not disarm the hall |
| Cairn wave 2 | K, P, K + 3 levies | K, P, K + 2 levies | |
| Cairn wave 3 | K, P, K, P + bearer | K, P, K, P + 2 levies | bearer moved to the Siege |

Starting gold stayed at 150 (raised from 120 in M1 so a Lair of 4, a Hatchery
of 2 and a one-tile Treasury are all affordable before the first payday).
Hero stats are untouched from the original brief.

## The steward's own hands (M10)

The scripted steward plays the Cairn with traps and trades, and optionally
one of the new means. 240 seeds each; the standard error is about 3 points.

| Uses | Won | Slain | Creatures left |
| --- | --- | --- | --- |
| None of them | 133 (55%) | 8.0 | 2.3 |
| The horn | 135 (56%) | 7.9 | 2.6 |
| The hand | 189 (79%) | 9.7 | 3.9 |
| Mend | 209 (87%) | 10.9 | 3.9 |

- **The hand is strong when it brings fresh creatures to a fight** and
  harmful when it only rescues the hurt: that version of the bot won 85 of
  240.
- **The horn does not help this bot.** With the horn free it wins 162 of 240
  (68%), so the cost matters: at 3 gold the bot is broke about a quarter of
  the times it wants to plant it. It also knows only one place to plant it.
  Whether a person does better is untested.
- **Mend was too strong.** Healing half for 25 awen won 221 of 240 (92%). It
  now heals a third for 30.
- The bot does not use Dark, Haste or Fall, so their figures are a guess.
- These bots have opted in. The build's own survival check still plays
  without any of the three.

## Veterans and the Sparring Floor (M10)

Ranks come from fighting (half a point for each point of vigour taken) and
from waves seen out (15). 200 seeds of the Cairn each, traps and trades on:

| Ranks | Won |
| --- | --- |
| None at all | 110 (55%) |
| Earned, as the game plays | 121 (60%) |
| Everyone Proven from arrival | 169 (85%) |
| Everyone an Old Hand from arrival | 182 (91%) |

So a veteran is worth a good deal, but the Cairn is over before many are
made. They matter most to the next level, which two of them can join.

**The Sparring Floor does not pay for itself on the Cairn.** Gold is so tight
there that anything not spent on beds and food costs games. On the Cairn's
map with six waves, 150 seeds each, buying after the first wave:

| Floor | Won |
| --- | --- |
| None | 91 (61%) |
| 20g a tile, 3 experience a bout | 70 (47%) |
| 10g a tile, 6 a bout (as shipped) | 73 (49%) |
| Free floor, free bouts, 9 a bout | 96 (64%) |

It is priced at 10g and 6 a bout. It is for a hall with gold to spare, or for
raising somebody to bring along. Whether it earns its place on the later
levels is not known: the scripted steward can only build on the Cairn's map.

## Engines worth their gold (M10)

A second scripted steward, `src/sim/planner.ts`, buys a list in order and can
do so on any level. Two lists that cost the same, after the same opening:

- **Rooms only**: a Treasury of 3 and a Lair of 6 for the Gwyllgi, then a Lair
  of 9, a Treasury of 6 and a Hatchery of 3.
- **Mixed**: the same Treasury of 3 and Lair of 6, then boulder, pit, hoard,
  boulder, pit, bell.

240 seeds each, none of them used while tuning; the standard error is 3 points
at most.

| Level | Mixed | Rooms only |
| --- | --- | --- |
| The Cairn | 240 (100%) | 213 (89%) |
| The Fair Court | 221 (92%) | 197 (82%) |
| The Hunt Returns | 211 (88%) | 121 (50%) |

On the Seam and the Pool both plans won all 80 of 80, so those levels say
nothing about engines. The build played 16 to 24
seeds of three levels until #72, and now plays every level (see the top).

What about 100g of one thing buys on the Hunt Returns, on top of the Gwyllgi's
rooms. 24 seeds each, so only the large gaps mean anything:

| Bought | Won |
| --- | --- |
| Nothing | 4 |
| Snares | 11 |
| Pits | 12 |
| Snares and pits | 16 |
| Boulders | 20 |
| Boulders and pits | 23 |

- **Boulders were too good.** At 35g two or three of them beat every mixture,
  so they went to 40g and 14 damage, and pits to 15g.
- **The bell needed to do something to the mortals.** Two bells that only woke
  the hall did no better than none (18 of 72 against 20). Taking 30 nerve from
  mortals within 7 tiles brings that to 40. 40 nerve within 8 tiles won 58,
  which is too much for 50g. Two false hoards win 47.
- **The planner is not a person.** It places engines by rule and never moves a
  creature, so it says engines are worth buying, not how much.

## Doors (M10)

A mortal weighs a door at one step for every 3 points of its strength. Going
round one in plain rock costs him 11 steps more than walking through the gap,
so that is the most any door is worth in a single corridor. The oak door was
first 30 strength, which is 10 steps, and so did nearly the same job as the
iron one. At 20 it is 7: mortals break it, unless a detour is shorter than
that. Iron is 25, so they always go round.

The Hunt Returns, 48 seeds each, on top of the Gwyllgi's rooms:

| Bought | Price | Won |
| --- | --- | --- |
| Nothing | 0g | 5 |
| Three oak doors | 30g | 8 |
| Three iron doors | 90g | 19 |
| The six engines | 160g | 43 |
| Three oak doors, then the six engines | 190g | 35 |

Iron doors are worth having and engines are worth more. Oak doors bought first
delay the engines, and win less than the engines alone. The planner hangs a door at the
first gap outside the hall and never locks one, so what a person can do by
choosing the corridor or turning the key is not measured.

## Mortals with other business (M10)

The tomb-robber, the sapper and the harper replace levies, knights and priests
in the waves from the Seam on, so no wave is larger than it was. The scripted
steward does nothing special about any of them. 120 fresh seeds each:

| Level | Mixed | Rooms only |
| --- | --- | --- |
| The Fair Court | 118 (98%) | 119 (99%) |
| The Hunt Returns | 92 (77%) | 59 (49%) |

On 40 seeds the Seam and the Pool were still won every time by both plans.

**This corrects the Fair Court's row in the engines' table above.** Two old
faults were found on the way. A reliquary bearer who got to the Heart stood
there for ever: he does nothing to it, nothing of the hall's will touch him,
and the level could not end. The script counted those as lost. He now prays
for fifteen seconds, which costs the Heart fifteen, and leaves. And a mortal
who planned the same path twice cut its last step off twice, so he could stop
just short of the Heart and stay there. With both mended, engines make no
difference on the Fair Court, and the level is too easy for its place.

## Raiders with names (M10)

Amaethon comes in the Pool's last wave, Gwydion in the Fair Court's and Hafgan
in the Hunt's, each in place of somebody else. 120 fresh seeds each (60 of
another set for the Pool):

| Level | Mixed | Rooms only |
| --- | --- | --- |
| The Pool | 60 of 60 | |
| The Fair Court | 117 (98%) | 107 (89%) |
| The Hunt Returns | 72 (60%) | 47 (39%) |

The scripted steward has not read their pages. It never calls anyone off
Hafgan, never looks for footprints, and does not keep its dogs together, so
this is what they cost a steward who learns nothing. How much reading the page
is worth has not been measured. Gwydion struck the Heart for 6 at first, and
then the Fair Court (36 of 60) was harder than the Hunt after it; he strikes
for 4.

## Beds (M11)

Beds now decide how many creatures stay, the rooms and the seed decide which,
and wages go up a tenth for each creature past the sixth. The same scripted
plans again, on fresh seeds: 60 each on the Hunt (48 for the last row), 32 on
the others.

| Plan | The Cairn | The Fair Court | The Hunt Returns |
| --- | --- | --- | --- |
| Engines | 32 of 32 | 31 of 32 | 43 (72%) |
| More rooms | 32 of 32 | 29 of 32 | 46 (77%) |
| Neither | | 41 of 48 | 17 of 48 (35%) |

Engines used to beat rooms on the Hunt by twenty points. They no longer do:
three more beds are worth about as much as six engines, and the gap here is too
small to call. Either is worth far more than leaving the gold in the vault,
which is what the build checked until #72. Buying some of each (a
Lair of 7 or 8 and four or five engines) won 43 of 60 both ways, no better than
either alone. The rows were measured with wages rising a tenth; at a twentieth
the Hunt was 47 and 51.

## Eggs (M11)

A Hatchery tile holds four eggs and lays another in twelve seconds, sooner in a
larger room. A meal is one egg, or eight for the Afanc. The Hunt Returns again,
on the same 60 seeds as the table above:

| Plan | Before eggs | With eggs |
| --- | --- | --- |
| Engines (Hatchery of 2) | 43 (72%) | 38 (63%) |
| More rooms (Hatchery of 3) | 46 (77%) | 48 (80%) |
| Neither (Hatchery of 2) | 17 of 48 | 23 of 60 (38%) |

Two tiles do not quite feed six creatures through the last waves. A third tile
instead of the bell made no difference (37 of 60), so hunger does not explain
all of the gap between engines and rooms. That gap is for the retuning in #73.

## Cells (M11)

Engines on the Hunt Returns, 48 seeds, with and without two cells (40 gold)
bought before the engines. The first column is the seeds the numbers were tuned
on, the second a fresh set:

| Plan | Tuned on | Fresh |
| --- | --- | --- |
| No cells | 31 | 33 |
| Two cells, everyone ransomed | 32 | 37 |
| Two cells, everyone who will is persuaded | 35 | 33 |

So they are worth about their price here, and do not decide a game. The first
version halved the wins (38 of 60 to 19). Four things were wrong with it:

- Mortals who saw a friend taken alive did not lose heart, as they do when one
  dies, so half as many fled.
- The purse was only paid with the ransom. It is now dropped at once, and the
  ransom is extra.
- Coblynau fetched men from the middle of a fight, and before they had set the
  engines again.
- Two knights came for a lord. One does now.

## The Cauldron (M11)

More rooms on the Hunt Returns, 48 fresh seeds, with and without a Cauldron:

| Plan | Won |
| --- | --- |
| More rooms | 38 |
| The same, then a Cauldron (120 gold) | 34 |
| The same with a Cauldron from the start, for nothing | 36 |

Those are too close to tell apart. It does not pay for itself in the hands of
the scripted steward, who gains nothing from keeping a veteran's rank. It cost
that steward more games when it was dearer and slower (240 gold, 40 seconds
and 40 awen each), when bodies waiting their turn kept their beds, and when
Coblynau went into a fight to fetch them. What it should cost is for #73.

## Keeping the manual's promises (M11)

The Pwca can now shut its eyes, the Cantref Lord waits for a sleeper to wake and
leaves the Coblynau alone, and anyone who takes fright turns at once instead of
finishing the path he was on. That made the Hunt Returns easier. The same 48
seeds, before and after:

| Plan | Before | After |
| --- | --- | --- |
| Engines | 33 | 43 |
| More rooms | 38 | 44 |

It was not worked out how much each change is worth. The campaign is retuned
in #73, from here.

## A breath after each wave (M12)

A wave that is due now waits for the one before it to be cleared, for up to 45
seconds, and the hall then has at least 20 seconds to itself. A wave can be
called early, for half a gold a second, and the rest then come early too. 12
games each, the same seeds, for the plans it changed most on the Hunt Returns:

| Plan | Fixed clock | With a breath |
| --- | --- | --- |
| The opening, then nothing | 0 of 12 | 3 of 12 |
| Engines, no more rooms | 1 of 12 | 4 of 12 |
| More rooms | 10 of 12 | 12 of 12 |

- **Arawn has to be late when the last wave is.** With the Hunt at a fixed time,
  every plan won all 12: the breath put the fifth wave off until he was home,
  so a hall that killed slowly never met it.
- **Calling early is safe and pays a little.** The steward who calls every wave
  after the first won all 60 of its games, against 59 of 60 for the same
  steward who waits. The Cairn has the hall's gold up from 31 to 68.
- The Pool and the Seam did not change.

## Still open

- Run `task balance` after any change to a stat or a wave.

### The hall that does not end

Sandbox waves come from the seed for as long as the hall stands
(`src/data/endless.ts`). They start with two knights and a levy or two. After
that there are more of them, then other kinds, then two Gates at once from wave
6, a raider with a name every third wave from wave 8, and more vigour each wave
from wave 9. The gap between waves falls from 55 seconds to 32.

Eight seeds for each automatic steward, played until the Heart went out:

| Steward | Waves reached | Minutes |
|---|---|---|
| The opening and no more | 2 to 12 | 3 to 11 |
| Rooms | 9 to 16 | 8 to 13 |
| A person's pace | 12 to 20 | 11 to 15 |
| Hasty: calls waves early | 11 to 20 | 10 to 15 |
