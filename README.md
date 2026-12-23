# Steward of Annwn

A Dungeon Keeper-style game in Welsh myth. Arawn, lord of Annwn, rides with the Wild Hunt and has left you the keys to his underground hall. Mortals have heard he is gone and come down the stair to strike the Heart. Keep it beating through a five-level campaign, from the Cairn to the night the Hunt returns.

Vite + TypeScript, plain Canvas 2D, no engine, no runtime dependencies. One static page, with a Tauri wrapper for the desktop.

## Screenshots

| The hall in play | The whole page |
| --- | --- |
| ![A wave arriving at the Cairn: hounds by the Heart, Coblynau digging, a knight in the corridor](docs/screenshots/hall.png) | ![The game with its HUD, toolbar and the manual panel](docs/screenshots/game.png) |

| The art, unlit (editor view) | The title | The sprite sheet |
| --- | --- | --- |
| ![Cellular stone, gold veins, flagstones, wall faces and water](docs/screenshots/editor.png) | ![The title screen with the box art](docs/screenshots/title.png) | ![Twelve figures, nine frames each](docs/screenshots/sprites.png) |

## Running it

Needs [mise](https://mise.jdx.dev) (or node 22 + [go-task](https://taskfile.dev) installed by hand).

```sh
mise install        # node + task, pinned in .mise.toml
task dev            # serve with hot reload
task check          # lint + test + bench + build (what CI runs)
task sprites        # re-render art/figures.json into public/sprites.png
task manual         # dist/manual.pdf and dist/reference-card.pdf from the game data
task play           # play the built game in a browser: touch, keyboard, saves
task visual         # compare screenshots with tests/visual
task box            # box front/back/spine, 3D mock and the title art (docs/box)
task desktop        # Tauri bundle for this platform (see docs/desktop.md)
task release        # zip the web build and push to itch.io with butler
task --list         # everything else
```

Open `?start=cairn` (or any level id) to skip the title screen, and
`?theme=contrast` or `?theme=hunt` to force a theme.

The **style guide** is at [`/styleguide.html`](styleguide.html) (served by
`task dev`, built by `task build`): every token, type size, button state,
the HUD, log and manual, every icon, figure, tile and engine, and a lit
scene, drawn with the game's own code. `docs/design.md` explains the system.

## Controls

| Action | How |
| --- | --- |
| Pick a tool | Toolbar buttons, or keys `G` Hand · `D` Dig · `L` Lair · `H` Hatchery · `T` Treasury · `P` Pool · `A` Sparring Floor · `X` Cells · `V` Cauldron · `I` Pit · `B` Boulder · `S` Snare · `K` Bell · `O` Hoard · `J` Oak door · `U` Iron door · `N` Horn · `Q` Mend · `W` Dark · `E` Haste · `F` Fall |
| Mark rock for digging | Dig tool: click or drag across rock. Right-click, or click a marked tile, to unmark. |
| Build a room | Room tool: click or drag on floor. Lair 15g, Hatchery 25g, Treasury 30g, Pool 40g, Sparring Floor 10g, Cells 20g (from the Pool on), Cauldron 120g for the whole of it (from the Fair Court on). Rooms are contiguous regions; bigger is better, and a large one does more. |
| Sell a room | Right-click it, or click it again with the same tool. Half back. |
| Hang a door | Oak or Iron in a gap one tile wide; a Coblyn hangs it. Click a hung one to lock or unlock it, right-click to sell it. |
| Lay an engine | Pit, Boulder, Snare, Bell or Hoard on floor; a Coblyn builds it. Click again to cancel a planned one or clear a spent one. |
| Move creatures yourself | Hand tool: click up to three to lift them, even out of a fight, then click a tile to set the last one down. Or drag. Right-click sets them all down. Not within two tiles of a mortal. |
| Sound the horn | Horn tool: click floor to plant it, or to move it. Click it again, or right-click anywhere, to take it up. |
| Speak a word | Mend, Dark or Fall, then click where it is wanted; Haste is spoken at once. The tool you had comes back afterwards. `Escape` or right-click thinks better of it. |
| Read about a creature | Dig or Hand tool: click it. Or use the tabs on the manual page. |
| Call the next wave | The button beside the wave clock, or `Y`. The sooner you call, the more gold it pays. Not in the first 20 seconds after a wave. |
| Pause, speed, restart | `Space`, `1` `2` `3`, `R` (asks first). You can still plan while paused. |
| See how somebody does | With Dig, click a creature: what it is doing, how hungry, tired and cross it is, its pay, and what would mend it. |
| Weigh the blows | Settings: `Numbers on blows and mending` shows how much each one took or gave back. `Reduce motion` turns off the lunges, the shake and the slow last kill. |
| Read the log | `All` opens it to full length, with the last two hundred lines and filters. A line about a place points it out on the board when clicked. Urgent ones carry a `!`. |
| See the mortals' way in | The trail button, or `.`. It also shows while you place an engine or a door. A cross is rock they would dig through. |
| Take back the last stroke | The bent arrow, or `Z`, within 20 seconds of beginning it. A room gives back all it cost, not the half a sale gives. |
| On a phone or tablet | One finger uses the tool; hold still for the right-click. Two fingers move the board and pinch it. `Whole hall` shows all of it, `Closer` goes back. The manual opens over the board, and the hall waits while it is read. Add it to the home screen from the browser's menu, and it plays with no network. |
| Keyboard-only | Focus the board: arrows move a cursor, `Enter` uses the tool, `Backspace` is the right-click. `C` and `M` find the next creature and mortal (`Shift` goes back) and keep up with them; with the Hand, `Enter` lifts a creature, `Enter` on a tile sets it down and `Backspace` sets them all down. |
| Touch | Tap to use the tool, drag to paint, press and hold for the right-click. |
| Make it easier or harder | The briefing asks what sort of year it is: quiet, common or bad. It says exactly what that does to the hall, and can be answered differently for the next one. The title marks which each hall has been kept in. |
| Learn the first hall | On a first game the Cairn teaches itself, one step at a time, and the first wave waits until two hounds are in. "I know all this" stops it; "Teach me again" on the title brings it back. |
| Save and load | The hall saves itself after each wave and whenever you leave the page; any key on the title continues it. The Hall menu has three more slots, and Export / Import use a file. |
| Fullscreen, timings | `F11`, `F3`. Settings has text size, board scale, reduced motion, steady torches and colour-blind safe bars. |
| Sound | The "Sound" button, then the Mixer. It must be a click; browsers insist. |

## How the hall works

- **Coblynau** dig what you mark. Gold seams leave a 25-gold pile that a Coblyn carries to a Treasury with room; gold on the floor is not yours, and a mortal who walks over it pockets it. They build traps, flee heroes, and are replaced from the Portal while fewer than three remain.
- **Denizens** arrive through the Portal every 7 seconds if the rooms are right (and the level allows them): **Cŵn Annwn** (Lair 4, Hatchery 2), **Pwca** (Lair 2, Treasury 2), **Gwyllgi** (Lair 6, Treasury 3), **Ceffyl Dŵr** (Pool 3, Lair 4), **Afanc** (Lair 9, Treasury 4, 300 gold), and the **Tylwyth Teg emissary** when the vault holds 150, with terms. Room sizes are the largest contiguous region. A Lair tile is a bed, and a Pool tile is one for a beast out of the water: beds decide how many creatures the hall can keep, and the rooms and the seed decide which. The Portal's tooltip says who may come next, or what they are waiting for. Past six creatures, each one more raises every wage by a tenth. A Hatchery tile holds four eggs and lays more, faster in a larger room; when it is bare, creatures wait and grumble, and then leave. They eat, sleep, squabble with creatures they dislike, draw wages on payday, and rush mortals. Starve or stiff them and they leave.
- **Veterans**: creatures have names, and learn by fighting and by seeing waves out. There are five ranks, shown as pips at their feet; each adds a tenth to vigour and blow, and the fourth brings a trait for the kind. On a **Sparring Floor** idle creatures practise as far as the third rank, a gold piece a bout. In the campaign, up to two with a rank can follow you to the next level.
- **Mortals** come through the Gates on the level's schedule: knights, priests who heal, the Cantref Lord who hunts your strongest creature, levies who break when the first dies, and the reliquary bearer near whom nothing of yours will fight. Three have business other than the Heart: the **tomb-robber** makes for the Treasury and runs with a sackful, the **sapper** walks straight through rock breaking doors and engines, and the **harper** holds the others' nerve and sings tired creatures to sleep. The next wave is shown above the board with a sign for what each is after. They have nerve; lose it and they run for the Gate. All but the sapper tunnel through rock at a quarter speed if you give them no corridor.
- **Raiders with names** come once each, announced a wave ahead, when their page in the manual opens. **Amaethon fab Dôn** carries off a creature he finds alone. **Gwydion** hides among three images of himself, and only he leaves footprints. **Hafgan** falls to one blow and is made whole by a second, so keep everyone off him until he dies. Each page says what the old story says and where the game has changed it.
- **Cells**: with one free, a beaten mortal lies where he fell for 30 seconds and a Coblyn carries him in alive. Beside the manual you decide whether to ransom him for gold, question him about the waves after next, or persuade him to serve the hall. He eats, and if no creature is guarding the cell a passing mortal will let him out. A Cantref Lord pays 150, and another knight comes for him.
- **The Cauldron** takes two tiles by two, and there is one to a hall. A Coblyn who gets to one of the hall's dead within a minute carries it there, and for 25 awen it climbs out 20 seconds later, whole and at its old rank. It doesn't bay, learn, draw pay or follow you to the next hall, the living dislike sharing a Lair with it, and it only comes back once.
- **The steward** has three means of taking a hand. The **Hand** lifts and carries creatures, who arrive dazed for a second. The **Horn** costs 3 gold every 5 seconds; creatures gather at it and fight only near it, except the hungry and the angry. **Words of power** are paid for in **awen**, which gathers by itself and faster in battle: Mend heals one creature, Dark shakes mortals' nerve, Haste doubles the Coblynau's work, Fall turns a floor tile back into rock. The campaign teaches them as it goes.
- **Doors** go in a one-tile gap. The hall walks through them unless they are locked, which does not stop the Afanc; mortals break them, walk round, or tunnel, whichever is quickest. A battered door is mended by the Coblynau for a few gold.
- **Engines**: a pit hurts and slows, a boulder rolls down a straight corridor, a cold iron snare holds, a passing bell wakes the hall and frightens mortals, and a false hoard draws the greedy. A sprung engine stays as a spent frame until a Coblyn sets it again for a few gold. They are worth more together: held or slowed mortals take half as much again from every blow, and a boulder knocks mortals into a pit.
- **Win** by clearing the schedule, or on the last level by holding until the Hunt returns. **Lose** when the Heart's 100 points reach zero.

## Layout

```
src/sim/      pure game logic, no DOM, covered by Vitest (incl. a scripted steward, save/load, sandbox)
src/render/   canvas drawing, sprite sheet + rectangle fallback (drawBeast), autotiles, coloured light map
src/ui/       title, briefing, HUD, toolbar, log, manual panel, overlay, editor, settings, audio and mixer
src/design/   tokens (every colour, size and font), themes, contrast and colour-vision checks
src/styles/   the stylesheet in @layers; tokens.css is generated from src/design
src/data/     bestiary.ts (every creature and trade), engines.ts (what each engine costs and does), steward.ts (hand, horn, words), veterans.ts (ranks, traits, names), waves.ts, levels.ts (the campaign), rooms.ts
art/          figures.json (creatures), pixels.json (every other pixel map), fonts/ (OFL);
              scripts/ renders the sheet, the manual, the box, the release
src-tauri/    the desktop wrapper
docs/         design (the design system), backlog, balance, performance, desktop, itch page, box art, devlog
src/main.ts   wiring and the game loop
src/styleguide.ts  the living style guide (styleguide.html)
```

`tests/play` plays the built game in a browser and `tests/visual` compares
screenshots; both run in CI. The unit tests run against `src/sim` (with a coverage gate of 80%), the design
system in `src/design` (tokens, contrast, fonts, art data) and board scaling, and a
pathfinding budget enforced by `task bench`. `docs/balance.md` records the
tuning passes. `task balance` plays every level with seven scripted plans and prints
how each does, and the build fails if a level drifts outside the range written
down for it in `src/sim/plans/`.

## Sound

The Sound button starts three detuned drones and the roof drips; the Mixer
below the toolbar has master, ambient, music and effects sliders. Hounds bay when
they take up a chase, quieter the closer they are; picks ring on stone;
the Heart tolls when struck; mortal footsteps are louder in open halls.
Blows sound of what struck and what was struck, and everything is placed left
to right as it is on the board.

The music (`src/ui/score.ts` is what is written, `src/ui/music.ts` plays it)
was written for this game and quotes no tune; there are no recordings. Its
layers share one clock and come and go with the hall: quiet, mortals on the
stair, a battle, the Heart in danger, the Hunt. There is a theme for the title,
and a cue for winning, for losing, and for each raider with a name, who is also
announced in the log. It keeps its own time whatever the speed, and stops with
a pause.

## Status

The backlog in `docs/backlog.md` (milestones M0–M7, tracked as GitHub
issues) is implemented. What could not be done from a build container is
noted in the docs: desktop bundles need the platform toolchains in
`docs/desktop.md`, the itch.io upload needs butler and credentials, and the
sprite sheet is generated from `art/figures.json` rather than drawn by hand.

## Next

- Hand-drawn sprites and tiles in the same sheet layout.
- Tile-layer caching if the F3 overlay shows tiles over budget on your machine.
- A grace period after a cleared wave, per `docs/balance.md`.
- Playtesting by humans, which no bot replaces.
