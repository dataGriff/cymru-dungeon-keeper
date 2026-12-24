/** What the hall says as things happen. `{who}` is a creature or a mortal, `{it}` something built. */
export const names = {
  /** Somebody with a name. */
  full: '{name} the {kind}',
};

export const lists = {
  or: '{a} or {b}',
  and: '{a}, {b}',
};

export const log = {
  start: 'Arawn rides with the Hunt. The hall is yours to keep until he returns.',
  followed: '{who}, {rank}, has followed you down.',
  page: 'The manual\'s page on the {who} is legible now.',
  notes: 'Field notes on the {who} have been added to the manual.',
  taskDone: 'Done, as asked: {task}',
  taskLost: 'That is past doing now: {task}',
  ranked: '{who} is {rank} now.',
  learned: '{who} is {rank} now. {trait}',
  called: 'You call up the stair, and they come. Arawn pays {gold} gold for the time saved.',
  hornSpent: 'The horn stops in the middle of a note. There is no more silver in it.',
  hornWaits: 'The horn is still sounding, and still wants paying.',
  quiet: 'The stair is quiet again. The hall counts its wounds and its gold.',

  // Creatures
  uneasy: {
    lair: '{who} does not care to share a Lair with {other}, who has been dead. Build them separate rooms.',
    pool: '{who} does not care to share a Pool with {other}, who has been dead. Build them separate rooms.',
  },
  growling: {
    lair: 'Growling in the Lair: {who} and {other} are not getting on. Build them separate rooms.',
    pool: 'Growling in the Pool: {who} and {other} are not getting on. Build them separate rooms.',
  },
  lulled: '{who} lies down to listen, and is asleep.',
  unfed: 'Unfed, {who} has left for the hunt. It will not return.',
  noBed: { by: 'n', one: 'Somebody has no bed. Lay more Lair, or they will find another hall.', other: '{n} have no bed. Lay more Lair, or they will find another hall.' },
  homeless: 'With nowhere to lie down, {who} has gone.',
  intoPot: '{who} goes into the Cauldron.',
  outOfPot: '{who} climbs out of the Cauldron as good as ever, and says nothing about it.',
  potGone: 'The Cauldron has gone, and whoever was in it.',
  slain: 'The hall is quieter. {who} has been slain.',
  slainKept: 'The hall is quieter. {who} has been slain. There is the Cauldron, if a Coblyn is quick.',
  freed: '{who} shakes itself and is back in the hall.',
  unpaid: 'Twice unpaid, {who} has gone to find a hall that keeps its word.',
  payday: 'Payday. {paid} gold paid to the hall\'s denizens.',
  paydayShort: 'Payday. {paid} gold paid; {owed} owed, and the unpaid are muttering.',
  paydaySoon: 'Payday in {n}s. The wages come to {bill} gold, and there is {gold}.',
  lastEgg: '{who} has had the last egg in the hall.',
  hungry: {
    bare: {
      by: 'n',
      '=0': '{who} is hungry, and the Hatchery is bare. {seconds}s before it leaves.',
      other: '{who} and {n} more are hungry, and the Hatchery is bare. {seconds}s before it leaves.',
    },
    none: {
      by: 'n',
      '=0': '{who} is hungry, and there is no Hatchery. {seconds}s before it leaves.',
      other: '{who} and {n} more are hungry, and there is no Hatchery. {seconds}s before it leaves.',
    },
    shut: {
      by: 'n',
      '=0': '{who} is hungry, and it cannot get to the Hatchery. {seconds}s before it leaves.',
      other: '{who} and {n} more are hungry, and it cannot get to the Hatchery. {seconds}s before it leaves.',
    },
  },
  named: '{arrival} It answers to {name}.',

  // The Fair Folk
  tegLeaves: 'The emissary bows, and is not there. The terms, it says, stand until next time.',
  tegStruck: 'The emissary is struck, and is simply not there any more. A note has been made.',
  tegRobbed: 'The Pwca has lifted something from the emissary\'s sleeve. The emissary leaves without a word, which is worse.',
  healed: 'The emissary says a word in a language with no vowels, and every wound in the hall closes.',
  warded: 'The emissary hangs something small on the Gate. Nothing mortal will pass it for {n} seconds.',

  // Mortals
  wave: { by: 'n', one: 'Boots on the stair. Wave {wave}: 1 mortal {where}.', other: 'Boots on the stair. Wave {wave}: {n} mortals {where}.' },
  hardy: 'These have heard what became of the others, and have had their supper.',
  coming: 'Word on the stair: {who} is coming with the next wave. Read his page.',
  atGate: '{who} is at the Gate.',
  pockets: 'The {who} pockets {gold} gold from the floor. The manual did warn you.',
  images: 'Gwydion says something in the back of his throat, and there are four beasts on the road where there was one man.',
  imagesOut: 'That one was there. The others go out like candles, and Gwydion is standing in the hall with his staff.',
  hafganUp: 'Somebody has struck him again. Hafgan gets up, and he is whole.',
  hafganDown: 'Hafgan is down, and asks to be finished. Do not. Keep everyone off him for {n} seconds.',
  robberRuns: 'The tomb-robber has {gold} gold in his sack and is running for the Gate.',
  harperLeaves: 'The harper looks round, finds nobody left to play for, and goes home.',
  amaethonRuns: 'Amaethon has {who} under his arm and is making for the Gate.',
  amaethonLeaves: 'Amaethon finds nothing worth the carrying, and goes back to his field.',
  amaethonGone: 'Amaethon is gone up the stair with {who} under his arm. There has been a war about less.',
  breaks: 'The {who}\'s nerve goes. He is running for the Gate.',
  bearerLeaves: 'The bearer gets up, dusts his knees, and goes home satisfied.',
  fled: 'The {who} has had enough and is gone up the stair.',
  fledWith: 'The {who} has had enough and is gone up the stair with {gold} of your gold.',
  prays: 'The bearer has knelt down by the Heart and begun to pray, and it does not like it.',
  strikes: 'Steel on the Heart. The {who} has reached it, and the hall shudders.',
  nearHeart: { by: 'n', one: 'The {who} is 1 tile from the Heart.', other: 'The {who} is {n} tiles from the Heart.' },
  huntHorns: 'Horns on the stair. Not mortal horns.',
  huntHome: 'The torches go white. Arawn is home, and the Hunt is with him.',
  huntHounds: 'The hounds of Annwn pour down the stair. Stand aside and let them work.',

  // Prisoners
  beaten: 'The {who} is beaten, and there is a cell for him, if a Coblyn is quick.',
  jailed: 'The {who} is in the cells. Ransom him, question him or talk him round.',
  rescuer: 'There is a knight with them who is not here for the Heart. He wants his lord back.',
  talked: 'The {who} has talked. What comes after the next wave is written up with it.',
  ransomed: '{gold} gold for the {who}, and he is led up the stair with a bag on his head.',
  turned: '{who} says there is something to be said for it down here, and picks up his things. He is yours.',
  noFood: 'There is nothing to feed the {who} in the cells.',
  starved: 'The {who} has starved in the cells. Nobody will pay for him now.',
  sprung: 'The {by} has the cell open, and the {who} is out.',
  cellSold: 'You have sold the cell from round the {who}. He is out.',
  dropped: 'The {who} has been dropped, and is up again.',

  // Doors, engines and the vault
  doorHung: 'The Coblynau have hung the {it:within}. They went through it four times to be sure.',
  doorMended: 'The {it:within} is mended.',
  doorStruck: 'Axes on the {it:within}.',
  doorDown: 'The {it:within} is down.',
  engineBuilt: 'The Coblynau have finished the {it:within}. It is now a surprise.',
  engineSet: 'The {it:within} is set again.',
  engineSmashed: 'The sapper has had the {it:within} to pieces. It wants setting again.',
  pit: 'The {who} goes into the pit to the waist, and comes out slower.',
  snare: 'Cold iron closes on the {who}\'s ankle. {n} seconds is a long time.',
  bell: 'The {who} has rung himself in. The hall is up, and coming.',
  hoard: 'The {who} has found the hoard, and is filling his pockets with lead.',
  boulder: 'The wedge is kicked. The boulder has somewhere to be.',
  boulderPit: { by: 'n', one: 'The boulder puts a mortal in the pit and rolls on over the top.', other: 'The boulder puts {n} mortals in the pit and rolls on over the top.' },
  spills: '{gold} gold spills from the broken vault. Someone should pick that up.',
};

/** Where a wave comes in, at the end of `log.wave`. */
export const gates = {
  only: 'at the Gate',
  two: 'at two Gates',
  0: 'at the west Gate',
  1: 'at the east Gate',
  2: 'at the third Gate',
  3: 'at the fourth Gate',
};

/** A mortal is dead, and what was in his purse. */
export const deaths = {
  knight: "The knight's plume is in the dirt. {gold} gold spills from his purse.",
  priest: 'The hedge-priest has stopped talking. {gold} gold found in his sandal.',
  lord: 'The Cantref Lord is down, and a hundred farms are suddenly for sale. {gold} gold in his purse.',
  levy: 'A levy falls, and the rest remember their farms. {gold} gold and a billhook.',
  robber: 'The tomb-robber is down, and the sack with him. {gold} gold rolls out of it.',
  sapper: 'The sapper is down. It is very quiet in the rock. {gold} gold and a good pick.',
  harper: 'The harp hits the floor in the wrong key, and the hall wakes up. {gold} gold.',
  hafgan: 'Nobody touches him, and Hafgan dies of the one blow, as he was always going to. {gold} gold. Annwn has one king.',
  amaethon: 'Amaethon is down, a long way from his plough. {gold} gold.',
  gwydion: 'Gwydion falls, and there is only the one of him. {gold} gold, some of which is toadstools.',
  relic: 'The reliquary bearer drops, and the box with him. The hush lifts. {gold} gold.',
};

/** Somebody is here who was not. */
export const arrivals = {
  coblyn: 'A tapping behind the seam. A Coblyn has come up through the portal.',
  cwn: 'Baying, then silence. A Cŵn Annwn has slunk in from the portal.',
  pwca: 'Two lamp-yellow eyes open in the dark. A Pwca has taken up residence.',
  gwyllgi: 'Something the size of a calf has lain down across the corridor. The Gwyllgi is here.',
  ceffyl: 'The Pool goes still, then empties itself upward. A Ceffyl Dŵr shakes the water off.',
  afanc: 'The floor shakes and the walls reconsider. The Afanc has arrived.',
  teg: 'A courtesy at the portal. An emissary of the Tylwyth Teg has terms, if the steward has a minute.',
  knight: 'Boots on the stair. A Mortal Knight is in the hall.',
  priest: 'A psalm, badly sung. A Hedge-Priest is in the hall.',
  lord: 'A banner, and a man who expects the banner to be enough. The Cantref Lord is in the hall.',
  levy: 'Singing on the stair. The levy is in the hall, and has not yet noticed.',
  robber: 'Soft shoes on the stair, and an empty sack. A Tomb-robber is in the hall.',
  sapper: 'Someone is knocking on the rock and listening. A Sapper is in the hall.',
  harper: 'Three notes on the stair, and the hounds lie down. A Harper is in the hall.',
  hafgan: 'A king of Annwn, and not yours. Hafgan is in the hall.',
  amaethon: 'A farmer, looking over the stock. Amaethon fab Dôn is in the hall.',
  gwydion: 'Hooves on the stair, and paws, and only one pair of feet. Gwydion is in the hall.',
  relic: 'A silence walks in. The reliquary bearer is in the hall.',
};
