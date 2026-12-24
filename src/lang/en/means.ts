/** What the steward does in person, and what is done with prisoners. */
export const means = {
  hand: {
    name: 'The Hand',
    label: 'Hand',
    gloss: 'Yours. Arawn left you the use of it.',
    flavour:
      'A steward may pick up anything that sleeps under this roof, out of its bed, its dinner or the middle of a fight, and put it down where it is wanted. Nobody enjoys it. They arrive with their ears ringing and stand about for a moment wondering which way they were facing, and a mortal who is quick can make something of that.',
    notes: [
      'Holds three. The last one lifted is the first set down; right-click sets them all down together.',
      'Only onto floor or a room the hall can walk to, and never within two tiles of a mortal.',
      'A creature in the hand does not eat, heal or draw pay, and cannot be hit. Set down, it is dazed for a second and will not be lifted again for four.',
    ],
    figures: [
      ['Holds', '3'],
      ['Daze', '{daze}s'],
      ['Again', '{settle}s'],
      ['Cost', 'None'],
    ],
    short: 'Lift a creature, even out of a fight, and set it down. Holds three. Not within two tiles of a mortal.',
  },
  horn: {
    name: 'The Horn',
    label: 'Horn',
    gloss: 'One long note, and everything with teeth looks up.',
    flavour:
      "It is not Arawn's horn; he took that one. It is the one that hung behind it, and the hounds are polite enough not to say so. Plant it in the floor and it goes on sounding by itself, and what hears it will come and stand near it and fight there, and nowhere else, until you take it up again. It is bound in silver and the silver wears.",
    notes: [
      '{cost} gold for every {seconds} seconds it stands. Take it up when the stair is quiet.',
      'A creature on its way to the horn will not stop to fight. That makes it a way out as well as a way in.',
      'The Gwyllgi will stand in a corridor if there is one near. The Pwca comes when it is ready. The hungry eat first, and the angry do not come at all.',
    ],
    figures: [
      ['Cost', '{cost}g / {seconds}s'],
      ['Holds', '{hold} tiles'],
    ],
    short: 'Creatures gather at it and fight only there. {cost} gold every {seconds} seconds.',
  },
  mend: {
    name: 'Iachâd',
    label: 'Mend',
    gloss: 'Healing. Said quietly, close to the ear.',
    flavour:
      'The first word any steward is trusted with, because it is hard to do harm with it. The wound closes from the inside, which is a peculiar thing to watch, and the creature gives you a look as if you had been the one to open it.',
    notes: ['Gives one creature back a third of its full vigour, in a fight or out of it.', 'Speak it near a crowd and it finds the worst hurt.'],
    figures: [['Awen', '{cost}'], ['Rest', '{cooldown}s'], ['Mends', 'A third']],
    short: 'One creature gets a third of its vigour back.',
  },
  dark: {
    name: 'Tywyllwch',
    label: 'Dark',
    gloss: 'Darkness. Torches take it personally.',
    flavour:
      'Every light the mortals carry goes out at once, and so does every light the hall had been showing them out of courtesy. They are brave men, on the whole, but they were brave at the top of the stair, where they could see their own feet.',
    notes: [
      'Shakes every mortal within {radius} tiles at once, and goes on shaking any who stay in it for {seconds} seconds.',
      'It breaks nerve, not bones. Use it when their friends have already begun to fall.',
      'The Heart keeps its own light.',
    ],
    figures: [['Awen', '{cost}'], ['Rest', '{cooldown}s'], ['Reach', '{radius} tiles'], ['Lasts', '{seconds}s']],
    short: 'Puts out the lights around mortals within {radius} tiles and shakes their nerve.',
  },
  haste: {
    name: 'Brys',
    label: 'Haste',
    gloss: 'Hurry. The Coblynau know the word and resent it.',
    flavour:
      'There is no polite form. Every Coblyn in the hall hears it at once, says something in the old tongue about the steward’s mother, and then digs, carries and builds as though the roof were coming down, which in their experience it generally is.',
    notes: ['Coblynau walk, dig and build at twice the pace for {seconds} seconds.', 'It needs no aiming. They also run away twice as fast.'],
    figures: [['Awen', '{cost}'], ['Rest', '{cooldown}s'], ['Lasts', '{seconds}s']],
    short: 'Coblynau work twice as fast for {seconds} seconds.',
  },
  fall: {
    name: 'Cwymp',
    label: 'Fall',
    gloss: 'A fall of rock. Stand somewhere else.',
    flavour:
      'The roof has been wanting to do this for years. One tile of it comes down and is a wall again, as solid as the day before the Coblynau got at it. Mortals will dig through in their own time, or go round by a way you like better. The Coblynau will want to know whether you mean them to dig it all out again.',
    notes: [
      'Turns one tile of open floor back into rock. Dig it out again whenever you like.',
      'It will not fall on anything: not a creature, a mortal, a room, an engine, gold or the horn.',
      'Mortals tunnel at a quarter pace, and weigh the digging against the walk.',
    ],
    figures: [['Awen', '{cost}'], ['Rest', '{cooldown}s'], ['Size', '1 tile']],
    short: 'One empty floor tile becomes rock again.',
  },
};

export const plans = {
  ransom: {
    label: 'Ransom',
    doing: 'The money is on its way',
    text: 'His family pays in half a minute, and he goes home.',
  },
  question: {
    label: 'Question',
    doing: 'Talking',
    text: 'He tells you what is in the two waves after the next. He stays.',
  },
  persuade: {
    label: 'Persuade',
    doing: 'Coming round to it',
    text: 'He comes round to it, and fights for the hall. He will want a bed, a wage and his dinner.',
  },
};
