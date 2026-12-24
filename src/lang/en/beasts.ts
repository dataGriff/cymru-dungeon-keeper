/** The creatures and the mortals. */
export const beasts = {
  coblyn: {
    name: 'Coblyn',
    gloss: 'Coblynau, the knockers of the mine.',
    flavour:
      "Small, wiry, and perpetually indignant, the Coblyn is the oldest tenant of any Welsh dark. Miners once heard them tapping behind the seam and followed the sound to gold or to ruin, depending on the Coblyn's mood. They dig tirelessly for a steward who leaves them unbothered, and they are the only creatures here who will carry gold without pocketing it.",
    notes: [
      'Digs any rock you mark. Gold seams pay 25 a tile.',
      'Flees heroes rather than fight. Replaced from the portal only when fewer than three remain.',
      'Will not use a Lair. Sleeps standing, in the rock.',
    ],
  },
  cwn: {
    name: 'Cŵn Annwn',
    gloss: "The hounds of Arawn's hunt.",
    flavour:
      'White as milk with ears the colour of a fresh wound, the Cŵn Annwn run ahead of the Wild Hunt and are heard before they are seen. Their cry grows quieter as they close, so that the loudest baying means safety and silence means teeth. They are loyal in the way that weather is loyal: reliably, and to no one in particular.',
    notes: [
      'Arrives once you have a Lair of 4 tiles and a Hatchery of 2.',
      'Eats often. A starving hound will leave for the hunt and not return.',
      'Rushes the nearest mortal on sight. Keep your Lair between the Gate and the Heart.',
    ],
  },
  pwca: {
    name: 'Pwca',
    gloss: 'A changeling spirit of ill repute.',
    flavour:
      'The Pwca is whatever shape inconveniences you most. In the hall it keeps the form of a thin, long-fingered thing with two lamp-yellow eyes, which it closes when it wishes not to be seen, and then it is simply not seen. It fights by being somewhere else, then by being exactly where the blade was a moment ago.',
    notes: [
      'Arrives once you have a Lair of 2 and a Treasury of 2.',
      'Fast and fragile. Struck, it shuts its eyes, and no mortal can find it for two and a half seconds. Then it must keep them open for eight.',
      'Skims a coin from the Treasury now and then. The manual recommends you do not count.',
    ],
  },
  afanc: {
    name: 'Afanc',
    gloss: 'The beast of the deep lake.',
    flavour:
      'Something between a beaver, a crocodile, and a bad decision, the Afanc was dragged from Llyn Barfog by oxen and chained in a mountain pool, where it has been composing its grievances ever since. It does not so much attack as arrive. Locked doors in its path become suggestions.',
    notes: [
      'Arrives once you have a Lair of 9 tiles, a Treasury of 4, and 300 gold on hand.',
      'Slow. Position it near the Heart and let the mortals come to it.',
      'Eats eight eggs at a sitting, which is a small Hatchery bare. Build two.',
    ],
  },
  gwyllgi: {
    name: 'Gwyllgi',
    gloss: 'The black dog of the crossroads.',
    flavour:
      'Where two roads meet there is a dog, and the dog is the size of a calf, and its eyes are the colour of a forge. The Gwyllgi does not hunt; it waits. Travellers who meet it describe a long silence and then nothing, because the ones who describe it are the ones it let pass. In the hall it chooses a corridor and becomes part of it. It is slower to anger than the hounds and a great deal harder to move once angered.',
    notes: [
      'Arrives once you have a Lair of 6 and a Treasury of 3.',
      'Holds the road: takes half damage standing in a corridor. Give it one.',
      'Slow to anger. It will not leave its post for a mortal more than four tiles off.',
    ],
  },
  ceffyl: {
    name: 'Ceffyl Dŵr',
    gloss: 'The water horse that is not a horse.',
    flavour:
      'It comes up out of the Pool grey and dripping and lets you believe it is a horse for as long as it takes you to climb on. Then it is in the air, then it is mist, and the rider is somewhere else entirely. In the hall it is lightning in a corridor: it hits once, hard, and is gone before the blade comes round. It will share a Pool with the Afanc with very bad grace.',
    notes: [
      'Arrives once you have a Pool of 3 and a Lair of 4.',
      'Charges, strikes, breaks off. Long corridors suit it; so does a second Pool.',
      'Dislikes the Afanc. Two Pools, or one of them sulks.',
    ],
  },
  teg: {
    name: 'Tylwyth Teg emissary',
    gloss: 'An envoy of the Fair Folk, with terms.',
    flavour:
      'They come when the vault is full enough to be interesting, dressed in a courtesy so complete it is a kind of weapon. The emissary wants nothing, it says, and then names a price. Its gold is real, its healing is real, and its wards hold until exactly when it said they would. Do not strike it. Do not let the Pwca near it. It keeps a list, and the list is long, and the Fair Folk live a very long time.',
    notes: [
      'Arrives when the vault holds 150 gold, and stays about a minute.',
      'Trades gold for healing or a ward on the Gate. The card in the manual has the terms.',
      'Leaves offended if struck, or if anything is lifted from its sleeve. Keep the Pwca elsewhere.',
    ],
  },
  knight: {
    name: 'Mortal Knight',
    gloss: 'A hero of men, armoured and sure.',
    flavour:
      'He has heard that Arawn is away and that the hall below the cairn holds treasure and a Heart that, if struck, will end the long winter of his people. Both rumours are true. He arrives in good steel with a red plume and a face that has never once doubted the plan, and he will walk through solid rock, slowly, if the steward is foolish enough to give him no other road.',
    notes: [
      'Enters at the Gate each wave. Walks to the Heart and strikes it.',
      'Tunnels through rock at a quarter speed. A long open corridor is a gift to him; a maze is not.',
      'Drops gold on death, which your Coblynau will gather.',
    ],
  },
  priest: {
    name: 'Hedge-Priest',
    gloss: 'A wandering holy man with a nail-studded staff.',
    flavour:
      'Barefoot, loud, and entirely certain, the hedge-priest comes to cleanse the hall and bless whatever is left. His staff was a fence-post until recently. He is not a strong fighter but he is a persistent one, and he keeps walking while others are still deciding whether to be afraid.',
    notes: [
      'Weak alone, dangerous in company. He comes with the second wave, and never by himself.',
      'Heals a nearby knight a little each second. Kill the priest first.',
      'Frightened by the Afanc; will not approach it.',
    ],
  },
  lord: {
    name: 'Cantref Lord',
    gloss: 'A lord of a hundred farms, come to collect.',
    flavour:
      'He holds a cantref above and intends to hold one below. He is slow, heavy, and used to doors being opened for him, which the hall does not do, so he opens them with his shield. He does not waste himself on Coblynau. He walks straight at whatever in the hall looks most like a rival and settles the matter there, and if the hall\'s best creature is sleeping he will wait politely until it wakes.',
    notes: [
      'Goes for your strongest creature, not the nearest. Let the hounds soften him first.',
      'Heavily armoured and slow. Pits and snares were made for him.',
      "Drops a lord's purse: 60 gold. Worth the trouble.",
    ],
  },
  levy: {
    name: 'Cwrw-drunk Levy',
    gloss: 'A farmhand with a billhook and three pints in him.',
    flavour:
      'The lord brought twenty of them and nineteen are still deciding. They come down the stair singing, because they were told the hall was empty, and they stop singing at roughly the same moment. Alone, a levy is nothing. In a crowd he is nothing multiplied, until the first of them dies, at which point the arithmetic reverses and the whole crowd remembers it has a farm to get back to.',
    notes: [
      'Weak, cheap, and many. Few waves bring only one.',
      'Panics when the first levy falls; the rest run for the Gate. Kill one loudly.',
      'Drops six gold and a billhook nobody wants.',
    ],
  },
  relic: {
    name: "Saint's Reliquary bearer",
    gloss: 'A finger-bone in a box, and the man who carries it.',
    flavour:
      "The box is silver and the bone is a saint's, or so the man was told, and it makes no difference to the hall whether it is true: near the relic, the hall's creatures cannot bring themselves to bite. The bearer has no weapon and does not need one. He walks to the Heart with his eyes shut, and everything that should stop him stands aside and watches.",
    notes: [
      'No creature within two and a half tiles of him will fight. An engine is not a creature.',
      'If he reaches the Heart he prays there for fifteen seconds, which costs it fifteen, and goes home satisfied.',
      "Stop him with something that does not bite: a boulder, or a pit on his way. He carries 20 gold.",
    ],
  },
  robber: {
    name: 'Tomb-robber',
    gloss: 'He has done this before, to better graves.',
    flavour:
      'He has a sack, a good pair of shoes, and no quarrel with anyone. Prophecy bores him. The Heart is somebody else\'s business; he has asked which way the vault is, and he listened to the answer. While the knights are being heroic at one end of the hall he is at the other end, counting quietly, and by the time the shouting stops he is halfway up the stair with your payday over his shoulder.',
    notes: [
      'Goes for the Treasury and not the Heart. Takes up to 60 gold and runs for the Gate.',
      'He does not stop to fight. Kill him and everything he took falls where he does.',
      'With nothing in the vault he makes do with the Heart. A false hoard fools him too.',
    ],
  },
  sapper: {
    name: 'Sapper',
    gloss: 'A miner, hired by the yard.',
    flavour:
      'He learned his trade in the lead mines, where the roof was also trying to kill him, and he does not see why he should use your corridor. He puts his ear to the rock, nods, and goes through it at a walk. He has taken apart better engines than yours, and he will do yours on the way, whistling. The Coblynau watch him with something close to longing.',
    notes: [
      'Walks through rock as fast as floor, straight for the Heart. He leaves a tunnel, and the others will use it.',
      'Goes out of his way to break any door or engine within three tiles. A broken engine must be set again.',
      'He is a poor fighter with his back turned. Keep something by the Heart.',
    ],
  },
  harper: {
    name: 'Harper',
    gloss: 'Three strains: one to weep, one to laugh, one to sleep.',
    flavour:
      'Every lord keeps a harper and most of them are sorry. This one is good. He plays the men down the stair and they forget that they are frightened, and he plays the hounds down on to their paws, one after another, with their eyes still open. He carries no weapon. He has noticed that nobody who has heard him right through has ever raised the matter.',
    notes: [
      'No mortal within four tiles of him loses his nerve, and one who has lost it finds it again.',
      'Your creatures within four tiles fall asleep if they are tired. One that has had its nap does not hear him; a blow wakes one that has not.',
      'Keeps to the back of the crowd. Alone, he goes home.',
    ],
  },
  amaethon: {
    name: 'Amaethon fab Dôn',
    gloss: 'The ploughman, who has been here before.',
    flavour:
      'He has forearms like gateposts and an eye for a good animal. He came to Annwn once and went home with a deer, a dog and a bird that were not his, and there was a war over it, and he will tell you it was worth it for the dog. He has no interest in the Heart. He walks down the row as if it were market day, stops at the one he likes, and has it under his arm before it has decided whether to bite.',
    notes: [
      'He is here for one of your creatures, dogs first. He puts it under his arm and runs for the Gate.',
      'He will only take one that is alone, with none of its fellows within two tiles. Keep them together: a horn will do it.',
      'He never strikes a blow. Kill him before the Gate and he drops what he took, unhurt.',
    ],
    source:
      "Lady Charlotte Guest's notes to the Mabinogion give a white roebuck and a whelp, brought out of Annwn by Amathaon ab Don, as the cause of the Battle of the Trees. A Triad has a bitch, a hind and a lapwing. That he would come back for more, and settle for a Pwca, is ours.",
  },
  gwydion: {
    name: 'Gwydion fab Dôn',
    gloss: 'The best teller of tales in the world, and see where it gets you.',
    flavour:
      'He once bought a herd of pigs with horses and greyhounds that had been toadstools that morning and were toadstools again by the next. The pigs were from Annwn, so he feels he knows the place. You will see four fine beasts on the road, bridled in gold. Your hounds will see them too. Three of them are not there, and the fourth is Gwydion, walking quietly to the Heart while everybody bites the air.',
    notes: [
      'Three of the four are not there. The real one is the one that leaves footprints.',
      'Strike the real one and the others go out. In fifteen seconds he does it again.',
      'A creature needs three blows to see through an image. Images do no harm, and no engine is fooled by them.',
    ],
    source:
      'In the Fourth Branch he makes twelve horses and twelve greyhounds, and gilded shields from fungus, and trades them to Pryderi for his pigs, knowing they will only last the day. The pigs had been a gift from Arawn. He used the trick to cheat a man and not to hide in it, and the footprints are ours.',
  },
  hafgan: {
    name: 'Hafgan',
    gloss: 'The other king of Annwn.',
    flavour:
      'He and Arawn have been at war every year for longer than there have been years, and he has heard that the house is empty. One blow will put him on the floor. He will look up at whoever did it and ask, very reasonably, to be finished off, and this is the only trick he has, and it has worked on everybody but one. Leave him. Turn your back. It is the hardest thing you will ever ask of a dog.',
    notes: [
      'When he falls, leave him alone for six seconds and he dies. Strike him again and he gets up whole.',
      'Whoever fells him knows better. The others do not, so get them away: lift them, or plant the horn somewhere else.',
      'A creature that has raised him once does not do it twice. It is the slow way to learn.',
    ],
    source:
      'In the First Branch Arawn warns Pwyll to strike his enemy once and no more, since after a second blow he fights the next day as well as ever. Pwyll strikes, is asked to complete his work, and will not. There it is a duel between two men and the cure takes a night. Here it is quicker, and he comes to the house.',
  },
};

/** What the emissary sells. */
export const trades = {
  heal: {
    label: 'A blessing on the hall',
    text: 'Every creature of the hall is made whole. 40 gold.',
  },
  ward: {
    label: 'A ward on the Gate',
    text: 'No mortal passes the Gate for thirty seconds. 60 gold.',
  },
};

/** At the foot of every page. */
export const footnote =
  'From the manual. Keep this page open while you play; the hall does not forgive a steward who cannot tell a hound from a hound of men.';
