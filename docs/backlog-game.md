# Steward of Annwn — making it a better game

Format: as `docs/backlog.md`. Created as issues #53 to #84 with `scripts/create-issues.sh dataGriff/cymru-dungeon-keeper docs/backlog-game.md`. M14 was added later, as #113 to #115.

## What this is based on

A script played every campaign level twelve times (seeds 1000 to 1077). It digs around the Heart, builds rooms in a fixed order, and never reacts to anything: no hand, no traps, no trades. "Heart" is the average left at the end, out of 100.

| Level | Hatchery and Lair only | Lair, Hatchery, Treasury, then more | Treasury first |
| --- | --- | --- | --- |
| The Cairn | 0 of 12 | 12 of 12, Heart 94 | not run |
| The Seam | 0 of 12 | 0 of 12 | 12 of 12, Heart 100 |
| The Pool | 8 of 12, Heart 46 | 12 of 12, Heart 100 | not run |
| The Fair Court | 3 of 12, Heart 29 | 12 of 12, Heart 97 | not run |
| The Hunt Returns | 0 of 12 | 8 of 12, Heart 57 | not run |

- **The opening decides the level.** With the right build order, four of the five levels are won with the Heart almost untouched by a script that only builds and never reacts.
- **There is little to do in a fight.** The hand refuses a creature that is fighting, so once mortals arrive the steward mostly watches.
- **It stops growing.** The Portal will never send more than nine fighting creatures, and rooms beyond the arrival thresholds do little.
- **A quarter to a half of each level is quiet**, with no mortal in the hall.

A script is not a person. These numbers show what the rules reward, not whether the game is fun; a few human playtests should go alongside them.

## Suggested order

M9 first: it is small, and it is where players lose gold and progress. Then five issues do the most for the game: the Hand in battle, the hall's size limit, veterans, the scripted steward on every level, and the campaign retune that depends on it.

Milestones:
- M9 Mend the hall — bugs that cost players gold, progress or trust
- M10 A fight worth steering — something to decide while the mortals are in the hall
- M11 A hall that grows — reasons to keep building after the first three minutes
- M12 A campaign with a curve — levels that get harder, teach, differ and end
- M13 One more night — replay, feel, and more people able to play

---

## [M9] A long press on a phone builds a room, then sells it at a loss
labels: bug, ui
On touch, the press paints straight away and the long-press timer then applies the right-click action to the same tile (`pointerdown` in `src/main.ts`). With the Lair tool on empty floor, holding a finger down for 0.7s took the gold from 150 to 135 (built) to 142 (sold). A slow tap costs half the room and leaves nothing.

Acceptance
- A long press on touch does only the secondary action; a tap or a drag does only the primary one
- A slow tap on empty floor never costs gold and leaves nothing behind
- A Playwright test sends real touch events for tap, drag and long press with a room tool and with Dig

## [M9] The hall keeps running behind the "Give up the keys?" dialog
labels: bug, ui
Pressing R opens a dialog that covers the board, but the sim does not stop: the wave timer went from 39s to 36s while it was open. A player who hits R by accident in a fight can lose the Heart while reading the question.

Acceptance
- The sim is stopped while the restart dialog is open
- "Keep going" and Escape return to exactly the previous state: running if it was running, paused if it was paused
- A browser test covers both cases

## [M9] Loading a save from the Hall menu credits the wrong level
labels: bug, ui
Load and Import in the Hall menu replace the hall but leave `campaignIndex` as it was. Starting on the Cairn, loading a save of The Hunt Returns and winning it offers "Next: The Seam" and records progress for the Cairn. Loading from the title screen already does this correctly.

Acceptance
- Every way of adopting a saved hall works out the campaign index in one place
- Winning a loaded level records that level and offers the one after it
- Winning a loaded sandbox or editor hall changes no campaign progress
- The pause button shows the right state after a load

## [M9] A room can be painted over a trap
labels: bug, sim
`paintRoom` checks for floor but not for a trap, so a Lair can be painted on a planned or built engine and the trap stays underneath. `planTrap` refuses the reverse.

Acceptance
- Painting a room on a tile with a trap is refused, and the tooltip says why
- The tooltip on a trap names it and says whether it is planned or armed
- Sim tests cover planned and built traps

## [M9] Never lose a hall: autosave, several slots, and a way back to the title
labels: ui, infra
There is one save slot and it is manual. "Back to the title" reloads the page, and it is only offered once the hall is won or lost, so leaving mid-level means reloading and losing the hall. The sound switch and mixer levels are also forgotten on every reload.

Acceptance
- The hall autosaves at the end of each wave and when the tab is hidden; Continue on the title resumes it
- Three manual slots showing level, wave, time and date, each with a delete that asks first
- The pause screen offers "Back to the title", saving first
- Mixer levels persist; if sound was on, it comes back on the first click
- Saves made before this change still load

## [M9] The hand cannot pick up a creature from the keyboard
labels: ui, accessibility
The README promises keyboard-only play, but creatures can only be selected by pointer. With the Hand tool, Enter sends the creature already held and never picks one up, and the cursor's tooltip never describes a creature.

Acceptance
- With the Hand tool, Enter on a creature picks it up and opens its page; Enter on a tile sends it there; Backspace lets go
- A key cycles the cursor through the hall's creatures, and another through the mortals
- The tooltip describes the creature under the cursor, and a screen reader hears it
- A browser test plays pick up, move and drop with no pointer

## [M10] The hand works in battle: lift a creature and set it down
labels: design, sim, ui
This is the largest single gap. `nudge` refuses a creature that is chasing, retreating or fleeing, so in the one moment the steward has something urgent to do, the hand does nothing. Let the hand lift a creature out of anything and set it down elsewhere, as the genre expects.

Acceptance
- The Hand lifts any denizen, including a fighting or fleeing one, and holds up to three
- Creatures can be set down only on open floor or rooms the hall can reach, and not within two tiles of a mortal, so it cannot be used as a free ambush
- A creature set down is dazed for a second, and cannot be lifted again for a few
- A held creature does not eat, heal or draw pay, and cannot be hit
- Works with mouse, touch and keyboard, and is deterministic and saved
- The manual and reference card explain it

## [M10] A horn to rally the hall
labels: design, sim, ui, audio
Every creature charges the nearest mortal it sees, one at a time, wherever that is. Give the steward a horn to plant on a tile: hounds and beasts gather there and fight there until it is lifted.

Acceptance
- One horn at a time; planting it again moves it
- Creatures that hear it gather and hold within a few tiles, and fight anything that comes to them
- Temperament still shows: the Gwyllgi keeps to a corridor if one is near, the Pwca is late, and hungry or angry creatures may ignore it, with a visible sign that they have
- It costs a little gold for each few seconds it stands, so it is not left up all level
- The scripted steward can use it, and the balance notes record what it is worth

## [M10] Awen: a few words of power for the steward
labels: design, sim, ui, content
Awen is the old Welsh word for poetic inspiration. It gathers slowly at the Heart, faster while mortals are in the hall, and is spent on a small set of words that change a fight. This gives the steward a decision every few seconds that gold does not already cover.

Acceptance
- An awen meter in the HUD, with a cap; it is not bought with gold
- Four words to start: mend one creature; put out the lights around some mortals and shake their nerve; hurry the Coblynau; bring down loose rock on one tile and leave it as rock
- Bringing down rock is refused on an occupied tile, a room, the Portal, a Gate or the Heart
- Each word has a cost, a cooldown, an icon, a key, a sound, a manual entry and a sim test
- Words arrive one or two at a time across the campaign rather than all at once

## [M10] Veterans: creatures that learn, and have names
labels: design, sim, ui, content
A hound that has survived four waves is identical to one that just arrived, so losing it costs nothing but a wait at the Portal. Give creatures experience, ranks and names, and a reason to keep them alive.

Acceptance
- Experience for fighting and surviving; about five ranks, each adding some vigour and blow and one that adds a trait for its kind
- Each creature gets a Welsh name from a list per kind, shown in the tooltip, the log and its page
- Rank is readable on the board without relying on colour
- A new Sparring Floor room lets idle creatures train up to a middle rank, for gold
- In the campaign, up to two veterans can be brought to the next level
- Older saves load with everyone at the first rank

## [M10] Make the engines worth their gold
labels: design, sim
Traps lose to rooms at any price. In the scripted runs a steward who bought only traps killed about one mortal a game at best, and won nothing. One who bought rooms and traps, and traded with the emissary, never did better than rooms alone, and fell from 8 wins in 12 to none on The Hunt Returns. A pit costs 20 gold, does 8 damage to a 40-point knight, and is gone. The script places traps crudely, so a person would do better, but not by enough.

Acceptance
- Sprung engines stay as a spent frame that a Coblyn resets for a small fee
- Combinations pay: more damage to a mortal who is held or slowed, and a boulder knocks mortals into a pit
- Two engines that are not just damage, for example a bell that wakes nearby creatures and a false hoard that draws the greedy
- The scripted runs show a mixed plan beating a rooms-only plan of the same cost on at least three levels
- Prices, manual and reference card updated

## [M10] Doors and barricades, so the hall's shape matters
labels: design, sim, ui, art
The manual talks about corridors constantly, but the steward can only ever open the hall up: dug rock cannot be put back and nothing can be closed. Doors let a player choose where the fight happens.

Acceptance
- A wooden door and an iron-bound door, built by Coblynau in a one-tile gap; the hall's creatures pass, mortals must break them
- Doors can be locked, which stops the hall's creatures too
- Mortals weigh breaking a door against tunnelling or walking round, using the same path costs as today
- Doors can be repaired and sold, and show damage
- Pathfinding stays inside the budget in `docs/performance.md`

## [M10] Mortals who want something other than the Heart
labels: design, sim, content
Every mortal walks to the Heart, so one well-placed crowd of creatures answers every wave. Give some of them other business, so that a wave can threaten two places at once.

Acceptance
- A tomb-robber who goes for the Treasury, takes what he can carry and runs for the Gate; killing him returns it
- A sapper who tunnels at full speed by his own route and breaks doors and engines
- A harper whose song steadies other mortals' nerve and sends tired creatures to sleep
- The wave preview shows what each is after, not only who is coming
- Each has a manual page, a figure in `art/figures.json`, sounds and sim tests
- They are introduced one per level

## [M10] Named raiders from the old stories
labels: design, sim, content, art
The campaign's waves differ mainly in size. The stories already have people who came to Annwn to take something or to fight Arawn. Use them as set-piece encounters that need a different answer from the usual one.

- **Hafgan**, Arawn's rival for the kingship of Annwn. In the First Branch one blow fells him and a second makes him whole. Hitting him again after he falls restores him, so the steward has to pull the hounds off.
- **Amaethon fab Dôn**, who by tradition stole a dog, a lapwing and a roebuck from Arawn and began the Battle of the Trees. He is not there to fight; he takes one of your creatures and runs.
- **Gwydion**, his brother, an enchanter who conjures hounds and horses that are not there. The real one is the one that leaves footprints.

Acceptance
- Each has a rule the player can learn from the manual page and then use
- Each appears once in the campaign, announced a wave ahead
- Hafgan is beatable without the lifting hand, for example by leading creatures away with the horn or by keeping few near him
- The stories are checked against a published translation of the Mabinogion and the Triads, and the manual says where it has taken liberties

## [M11] Let the hall grow past nine creatures
labels: design, sim
`chooseArrival` caps each kind by a constant: three hounds, two Pwca, two Gwyllgi, one Ceffyl Dŵr and one Afanc. That is nine fighters at most, however large the hall. After the last threshold (a Lair of 9, a Treasury of 4) another room tile buys almost nothing, and gold has nowhere to go.

Acceptance
- Beds set the size of the hall: how many creatures stay depends on Lair and Pool tiles, not on fixed counts
- Which creature comes next depends on what the hall offers and who already lives there, weighted and seeded, so two halls grow differently
- Bigger rooms do something for every room type, not only the Treasury
- Wages rise with numbers, so a large hall has to earn its keep
- The HUD shows beds used and available, and the manual explains what would bring the next creature
- The tick stays inside the performance budget with a full hall

## [M11] A Hatchery that can run out
labels: design, sim, render
The manual says the Afanc "eats a Hatchery bare in a single sitting. Build two." In the sim nothing is ever eaten: two Hatchery tiles feed any number of creatures for ever.

Acceptance
- Each Hatchery tile holds a few eggs, which are eaten and come back over time, faster in a larger room
- The Afanc empties a small Hatchery at a sitting, as the manual says
- The board shows how full each tile is, and the tooltip gives the number
- Creatures that find it bare wait and grumble before they leave, and the log warns the steward in time to act
- The balance runs are repeated and `docs/balance.md` updated

## [M11] Cells: take mortals alive
labels: design, sim, ui, content, art
A mortal is worth only the coins he drops. Let the hall capture some, and then decide what to do with them.

Acceptance
- A Cells room; mortals who fall to low vigour can be taken by a Coblyn if there is a free cell, instead of dying
- Three things to do with a prisoner: ransom for gold later, question to reveal the next waves in full, or persuade to serve the hall
- Prisoners eat, and an unguarded cell can be opened by a rescue party
- The Cantref Lord's ransom is worth much more, and brings more trouble
- Prisoners are saved, shown in the tooltip, and covered by sim tests

## [M11] The Cauldron of Rebirth
labels: design, sim, content, art
In the Second Branch the Pair Dadeni gives back the dead, alive but unable to speak. It is a natural late-game room: expensive, powerful and with a price.

Acceptance
- An expensive 2 by 2 room, one to a hall, available late in the campaign
- Coblynau carry the hall's fallen to it, and they return in time at their old rank
- The returned are silent: no baying, no voice in the log, no further experience, and other creatures dislike sharing a Lair with them
- It needs fuel, in gold or awen, so it cannot run for ever
- The manual page tells the story and cites the Second Branch

## [M11] Make the creatures do what the manual says
labels: design, sim, content
The manual is the best thing in the game, and it makes promises the sim does not keep. Players who read it, as they are told to, are misled.

- The Pwca "closes its eyes and is simply not seen"; in play mortals always see it
- For the Afanc, "walls in its path become suggestions"; it walks round them like everyone else
- The Cantref Lord waits politely if your best creature is asleep; he does not
- The boulder "stays where it stops"; it disappears

Acceptance
- Each claim above is either true in the sim, with a test named after it, or rewritten
- Every page is reviewed the same way, with the list of claims and their tests kept in one test file
- The printed manual and reference card are regenerated

## [M12] Have the scripted steward play every level in CI
labels: test, sim, design
`src/sim/balance.test.ts` covers only the Cairn, using hard-coded coordinates. The other four levels have never been measured by anything in the repo. Everything else in this milestone needs numbers to work against.

Acceptance
- A steward that works on any map, reading the grid instead of using fixed positions
- Four or more plans: do nothing, rooms only, traps only, mixed, plus others as features arrive
- `task balance` prints a table per level and plan: wins, Heart left, creatures lost, gold unspent, share of the time that is quiet
- CI fails if a level drifts outside its agreed range; the full table runs in about a minute, with levels run in parallel
- `docs/balance.md` starts from the table in `docs/backlog-game.md`

## [M12] Retune the campaign so each level is harder than the last
labels: design, sim, content
Depends on the scripted steward playing every level.

The curve is not a curve. A steward with only a Lair and a Hatchery loses the first level every time and wins the third 8 times in 12. With the standard build order the Pool ends with the Heart at 100, while the Seam is never won: its 90 gold does not cover a Lair of 4 and a Hatchery of 2 (110), and with no Treasury nothing can be banked to recover.

Acceptance
- Doing nothing after the opening wins the Cairn most of the time, the Seam sometimes, and later levels rarely or never
- A plan that uses the hand, engines and trades has a clear and growing advantage from the Pool onwards
- No level can be lost for good in the first minute without the player being told why and offered something to do about it
- Each level's intended range is written down and enforced by the balance check
- At least three people who have not played before try the campaign, and what they did is recorded

## [M12] Call the next wave early, and a breath after each one
labels: design, sim, ui
Waves come on a fixed clock. For a strong hall that means long waits (48% of the Cairn is quiet in the scripted runs), and for a weak one it means the next wave lands on top of the last. `docs/balance.md` already asks for a grace period.

Acceptance
- A button and key to call the next wave now, paying more gold the earlier it is called
- At least 20 seconds between clearing a wave and the next one arriving
- Calling early never causes the grace to be skipped or a wave to be lost, and works with the Hunt's fixed ending
- The HUD shows what calling now would pay
- Sim tests cover both, including after save and load

## [M12] Teach the first hall
labels: ui, content, design
A new player gets a paragraph, nine tools, twelve manual tabs and forty seconds. The Cairn should teach by doing.

Acceptance
- On a first game the Cairn guides the player in order: mark rock, build a Lair, build a Hatchery, bank gold, meet a mortal, use the hand
- Each step waits for the player to do it, points at the thing on the board or toolbar, and is in the manual's voice
- The first wave does not come until the hounds have
- It can be skipped, does not repeat, and can be replayed from the title
- Works by pointer, touch and keyboard, and is announced to screen readers

## [M12] Three difficulties
labels: design, ui, sim
There is one setting, and the scripted runs suggest that most levels are either lost at once or won easily.

Acceptance
- Three named levels, chosen at the start of a campaign and changeable between halls
- They change waves, starting gold and grace, not hidden damage multipliers, and the menu says exactly what each does
- Progress is recorded for each difficulty
- The balance check covers all three on every level

## [M12] More to do than survive: optional tasks for each hall
labels: design, ui, content
Four of the five levels are won the same way, by clearing the waves. Give each hall optional tasks that ask for a different plan.

Acceptance
- Three tasks per level, for example: no Treasury broken into, a lord taken by the hounds alone, the emissary never offended, the Heart never struck
- Shown at the briefing, tracked in play, and reported at the end
- Tasks are data on the level and are checked by the sim, so the editor can use them too
- Completed tasks show on the level select and unlock something that is not power: manual pages, a theme, a title for the steward

## [M12] Tell the player how it ended
labels: ui, content
Every victory shows the same text: "The third wave is bones on the stair." That is wrong for the levels with four or five waves. Winning the last one, when Arawn comes home, gives the same card and a button to play again. The campaign has no ending.

Acceptance
- Each level has its own victory and defeat text, held with the level
- After the Hunt returns there is a proper ending: Arawn's verdict on the hall, which depends on how it was kept
- The end card reports the hall: time, mortals slain, fled and taken, creatures lost by name, gold earned and stolen
- On a defeat it says what went wrong and suggests one thing to try, from what happened in that game

## [M13] A sandbox where the waves really do not stop
labels: design, sim, ui
The sandbox briefing says "The waves do not stop." They stop after twelve, and the hall is won. Endless play is also the natural home for a score.

Acceptance
- Waves are generated from the seed for as long as the hall stands, and keep getting harder in more ways than number
- A score for time, waves and how well the hall was kept, with a local best list by seed
- A hall of the day: the same seed for everyone, taken from the date, with no server needed
- A result can be copied as a short text with the seed, and the seed can be typed in on the title
- Editor levels can use the endless schedule or one of their own, set in the editor

## [M13] Playable on a phone
labels: ui, render, accessibility
On a 412-pixel-wide phone each tile is under 11 CSS pixels across, far smaller than a fingertip, and the board uses about two thirds of the width. The toolbar, log and manual are stacked below it, so the page is twice the height of the screen.

Acceptance
- Pinch to zoom and two-finger pan, with tiles at least 32 CSS pixels at the closer zoom and art pixels still whole
- The board, HUD and tools fit on one screen with no page scrolling; the manual opens over the board
- One finger paints, with an undo for the last stroke
- Landscape and portrait both work
- Visual tests at phone and tablet sizes; the game can be installed to the home screen and played offline

## [M13] Know why: a creature's needs, and a log worth reading
labels: ui, design
The tooltip gives vigour, mood and gold carried, but not what a creature is doing or why it is unhappy. The log keeps forty lines and shows three, with no way to scroll back, and on a phone they are cut short.

Acceptance
- Selecting a creature shows what it is doing, hunger, tiredness, temper, pay owed, and what would improve its mood
- The log opens to full length, can be filtered, and marks urgent lines by more than colour
- A log line about a place points to it on the board when chosen
- Warnings come before the loss: hungry with no food, payday the vault cannot cover, a mortal near the Heart
- An overlay shows the mortals' expected route from each Gate, so engines can be placed on purpose

## [M13] Weight behind the blows
labels: render, audio, ui
Fights are hard to read at a glance: figures overlap and vigour bars drain. Make hits land.

Acceptance
- Small lunges and knock-back in the drawing only, never in the sim
- A short shake and flash when the Heart is struck, and a slow moment on the last kill of a level
- Damage and healing numbers in pixel type, off by default
- Hits sound different by who strikes and what is struck, and are placed left to right across the board
- Reduced motion turns off all shake and lunges; no flash repeats more than three times a second
- Render time stays inside the budget and visual tests stay stable

## [M13] A score for the hall
labels: audio
The sound is drones, drips and effects. A wave gets a horn and the Heart a bell, but the background is the same in a quiet hall and in a losing battle. Music that follows the fight would do a great deal for the mood.

Acceptance
- Layers that come and go with the state of the hall: quiet, mortals on the stair, battle, the Heart in danger, the Hunt
- Synthesised as now, or recordings with a licence kept in the repo; no copyrighted tunes
- A theme for the title and short cues for winning, losing and each named raider
- Its own slider in the mixer; every cue also has something visible
- Changes are smooth at 1, 2 and 3 times speed, and stop when the game is paused

## [M13] Chwarae yn Gymraeg: the whole game in Welsh
labels: content, ui, infra
A game about Annwn should be playable in Welsh. The text is spread through the sim, the data and the interface as English strings, some built by joining words together, which will not survive translation: Welsh mutates the start of words after many others.

Acceptance
- All player-facing text comes from language files; the sim logs a message key and its values, not a sentence
- Whole sentences per message, with room for mutated forms, plural forms and gender where needed
- Welsh and English can be switched in Settings with no reload, and the page's `lang` changes with them
- The Welsh is written or reviewed by a fluent speaker, not machine translated and shipped
- Fonts cover every Welsh letter, the longest strings fit, and visual tests run in both languages
- The manual and reference card are printed in both

# M14 The story, shown

The story is told on cards: a paragraph in the briefing, a paragraph at the end. Nothing opens the game, nothing happens between halls, and Arawn, whose hall it is, is never seen to leave it. These show it, using the figures, lighting and score there already are.

## [M14] An opening: Arawn rides, and leaves you the keys
labels: ui, render, content, audio
A new player goes from the title art and the install joke to a briefing card. The premise, that Arawn has gone with the Hunt and left a steward to mind his hall, is one line on the title.

Acceptance
- A short scene in pixel art before the first hall: Arawn and the hounds, the riding out, the keys left by the Heart, the quiet, and boots on the stair
- Seen once, the first time a player begins the campaign, and again from the title whenever it is asked for
- Moves on by itself or at a press; one key or button skips all of it, and it says which
- Held still under reduced motion, with no flash; every line is read out by a screen reader
- Drawn from the figures and the design tokens, at whole art pixels, on a phone and on a desktop
- Music from the score there is, and nothing told by sound alone
- Every word comes from the language files, in both languages, and fits in both

## [M14] The way down: a map between the halls
labels: ui, render, content
Winning a hall goes from one card to another. Nothing shows that the halls lie one below the next, or how far down the steward has come, and the story in a briefing shares its card with the tasks, the veterans and the sort of year.

Acceptance
- A cross-section of Annwn with the five halls in it, the ones held marked, the next one lit
- After a win the marker goes down to the next hall while a line or two of story is told
- The story and what is to be chosen (tasks, veterans, the sort of year) are two steps, and the second can be reached at once
- A hall can be picked from the map as it can from the list on the title
- One press skips it; still under reduced motion; works by keyboard and on a phone
- Every word in both languages

## [M14] Arawn comes home: an ending worth the last hall
labels: ui, render, content, audio
The Hunt comes in white light down the stair, and then the campaign ends on the same card as any other hall. Arawn's verdict is a paragraph.

Acceptance
- After the last hall, a scene: the Hunt is in, Arawn looks round his hall and says what he finds
- What he finds is what happened: it differs by verdict, and names a veteran who came all the way down and any who fell
- Losing the last hall has a short scene of its own, not a mock
- The account and its figures follow, as they do now
- Skippable, still under reduced motion, read out, in both languages
- Seen again from the title once it has been earned
