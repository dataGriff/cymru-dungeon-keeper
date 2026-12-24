/** What is built: rooms, engines and doors. */
export const rooms = {
  lair: {
    name: 'Lair',
    text: 'Straw on stone where the hall’s creatures sleep off their wounds; nothing arrives through the portal without a bed waiting, and creatures that dislike each other want beds in different rooms.',
    large: 'A Lair of 8 or more: a sleep mends twice as much.',
  },
  hatchery: {
    name: 'Hatchery',
    text: 'A warm pit of eggs that the creatures eat from when hunger takes them; a hall without one is a hall that empties itself back through the portal.',
    large: 'Four eggs to a tile and another in twelve seconds, sooner in a larger room; one is a meal. A Hatchery of 4 or more: a meal mends twice as much.',
  },
  treasury: {
    name: 'Treasury',
    text: 'The vault the Coblynau carry gold into, fifty a tile and more in a large room; gold left on the floor is merely gold a mortal has not yet pocketed.',
    large: 'A Treasury of 4 or more: each tile holds more, up to a hundred.',
  },
  pool: {
    name: 'Pool',
    text: 'Cold water in a cut stone basin for the beasts that came out of lakes; the Afanc and the Ceffyl Dŵr both want it, and would rather not share.',
    large: 'A Pool of 4 or more: a sleep in it mends twice as much.',
  },
  sparring: {
    name: 'Sparring Floor',
    text: 'Sand, a chalk ring and a straw man in a knight’s hat. Creatures with nothing better to do practise here, one to a tile, at a gold piece a bout. It teaches them as far as Proven and no further; the straw man does not hit back.',
    large: 'A Sparring Floor of 4 or more: each bout teaches half as much again.',
  },
  cells: {
    name: 'Cells',
    text: 'Straw, a bucket and a good lock. With one free, the Coblynau bring in beaten mortals alive, one to a tile, to be ransomed, questioned or talked round.',
    large: 'Cells of 4 or more: every one of those takes a third less time.',
  },
  cauldron: {
    name: 'Cauldron',
    text: 'The Pair Dadeni. The hall\'s dead are carried to it, and for awen it gives them back, whole and without a voice.',
    large: 'It is all of a piece, two tiles by two, and there is one to a hall.',
  },
};

export const roomPages = {
  cells: {
    name: 'The Cells',
    gloss: 'Straw, a bucket and a good lock.',
    flavour:
      'With a cell free, a beaten mortal drops his purse and lies where he fell for thirty seconds. If a Coblyn reaches him in that time he is carried to it alive. They will not go while another mortal is near him. A prisoner can be ransomed, questioned or persuaded, one thing at a time. He eats an egg every twenty-five seconds. Keep a creature within three tiles of the cell, or the next mortal to pass will let him out. A Cantref Lord is worth most, and one more knight will come for him with the next wave.',
    notes: [
      'Four cells together do everything in two thirds of the time.',
      'Lords and the bearers of relics will not be persuaded. The raiders with names cannot be held.',
      'A persuaded mortal stays with this hall. He will not follow you to the next.',
    ],
    figures: [
      ['Cost', '20g a tile'],
      ['Holds', 'One a tile'],
      ['Eats', 'Every {eats}s'],
    ],
  },
  cauldron: {
    name: 'The Cauldron',
    gloss: 'Y Pair Dadeni, the cauldron of rebirth.',
    flavour:
      'It stands on four tiles and there is only the one. Put a dead man in it today and tomorrow he will fight as well as he ever did, except that he will not be able to speak. The Coblynau carry the hall\'s fallen to it if they are quick. It is warmed by breath and not by wood, so it takes awen, and it takes them one at a time. What climbs out knows its work and its old bed. The others find that they would sooner sleep somewhere else.',
    notes: [
      'A body is no use after {cold} seconds. The Coblynau see to the engines and the gold first.',
      'The returned keep the rank they died with and never earn another. They do not bay, complain or draw pay, and they stay when you go.',
      'Give them a Lair of their own. It works once: nobody comes back twice.',
    ],
    figures: [
      ['Cost', '120g'],
      ['Awen', '{awen} each'],
      ['Takes', '{seconds}s each'],
    ],
    source:
      'The Second Branch of the Mabinogi. Bendigeidfran gives the cauldron to Matholwch, king of Ireland, to make up for an insult to his horses. When the two fall out over Branwen, the Irish use it to put their dead back in the field every night. Efnysien, whose insult it was, hides among the bodies, is thrown in alive, and stretches himself until it breaks in four, and his heart with it. The breath is from another cauldron, the one in the poem Preiddeu Annwn, which nine maidens keep warm with theirs.',
  },
};

export const engines = {
  pit: {
    name: 'Pit',
    'name:within': 'pit',
    gloss: 'A hole with opinions.',
    flavour:
      'Dug by the Coblynau in an evening and covered with a lattice of lath and loose earth. A mortal who steps on it goes down to the waist, loses his dignity and some blood, and climbs out slower than he went in. The lattice only fools people once. The hole goes on being a hole.',
    notes: [
      'Hurts and slows. A slowed mortal takes {more}% more from every blow.',
      'A boulder knocks mortals into any pit further along its run, even a broken one.',
      'Your own creatures know where it is. Mortals do not.',
    ],
    figures: [['Blow', '{damage}'], ['Slow', '{effect}s']],
    short: '{damage} damage and slows for {effect}s.',
  },
  boulder: {
    name: 'Boulder',
    'name:within': 'boulder',
    gloss: 'A round stone with somewhere to be.',
    flavour:
      'Rolled into place at the top of a straight corridor and held by a wedge the Coblynau know how to kick. When a mortal comes down the corridor the wedge goes and so does the stone. It does not stop for anyone. It also does not turn corners, which is worth remembering when laying corridors.',
    notes: [
      'Needs a straight run of floor; it rolls up to {effect} tiles.',
      'Hits everything mortal in its path once. Your creatures step aside; the mortals do not.',
      'Dig a pit five or six tiles down the run, and it will put them in it.',
    ],
    figures: [['Blow', '{damage}'], ['Reach', '{effect} tiles']],
    short: '{damage} damage, rolls {effect} tiles down a straight corridor, and knocks mortals into a pit on the way.',
  },
  snare: {
    name: 'Cold iron snare',
    'name:within': 'cold iron snare',
    gloss: 'Iron, and cold, and waiting.',
    flavour:
      "Fair Folk cannot abide cold iron and neither, it turns out, can a knight's ankle. The snare holds for a count of six, and in the hall six seconds is a long time to stand still. Lay it where the hounds can reach and they will do the rest. Do not lay it where the emissary walks.",
    notes: [
      'Holds one mortal fast. A held mortal takes {more}% more from every blow.',
      'It does no harm by itself. It wants company.',
      'The emissary will not forgive one.',
    ],
    figures: [['Hold', '{effect}s']],
    short: 'Holds one mortal for {effect}s; offends the Fair Folk.',
  },
  bell: {
    name: 'Passing bell',
    'name:within': 'passing bell',
    gloss: 'It tolls. You know the rest.',
    flavour:
      'Stolen from a chapel that had stopped using it, and hung on a cord across the corridor at the height of a shin. A mortal who trips the cord rings himself in. Everything in the hall with teeth hears it, gets out of bed, and comes to see who has died, or is about to.',
    notes: [
      'Wakes every creature within {range} tiles and brings it running.',
      'It is rung for the dying. Mortals within {dread} tiles lose some of their nerve.',
      'Unlike the horn, nobody refuses it: the hungry and the angry come too.',
    ],
    figures: [['Heard', '{range} tiles'], ['Tolls', '{effect}s']],
    short: 'Wakes creatures within {range} tiles and brings them running; mortals within {dread} lose nerve.',
  },
  hoard: {
    name: 'False hoard',
    'name:within': 'false hoard',
    gloss: 'All that glisters.',
    flavour:
      'A crate, a cloth, and forty lead slugs painted by a Coblyn with a real gift for it. Mortals who came down the stair for the glory of the thing will remember an errand when they see it. They fill both hands. It takes them a while to bite one, and longer to agree on whose idea it was.',
    notes: [
      'Draws knights, lords and levies who pass within {range} tiles and holds them there with their hands full.',
      'Priests are above such things, and the bearer has his hands full already.',
      'Nobody falls for it twice. Put it at the end of a boulder’s run.',
    ],
    figures: [['Seen', '{range} tiles'], ['Hold', '{effect}s']],
    short: 'Draws knights, lords and levies within {range} tiles and holds them for {effect}s, once each.',
  },
};

export const doors = {
  oak: {
    name: 'Oak door',
    'name:within': 'oak door',
    label: 'Oak',
    gloss: 'It opens for friends.',
    flavour:
      'Hung in an afternoon by Coblynau who measured the gap by lying down in it. The creatures of the hall know the trick of the latch. Mortals do not, and have never once tried it, and go straight to the axe. What you have bought is the time it takes them, and the noise.',
    notes: [
      'Goes in a gap one tile wide, with rock on both sides.',
      'Mortals break it unless there is a shorter way. It buys a few seconds, and they stand still for them.',
      'Coblynau mend it for a little gold when no mortal is near.',
    ],
    short: '{hp} strength. Mortals will usually break it.',
  },
  iron: {
    name: 'Iron-bound door',
    'name:within': 'iron-bound door',
    label: 'Iron',
    gloss: 'It makes an argument for the other corridor.',
    flavour:
      'Oak again, under as much iron as the hinges will carry. A mortal looks at it, looks at his axe, and thinks about the rest of the hall. If there is another way he takes it. If there is only rock he takes that, slowly, and you have a new corridor where you did not want one.',
    notes: [
      'Mortals go round by another corridor if there is one, so it chooses where they walk.',
      'With no other way and rock beside it, they will tunnel past, and the hole stays.',
      'Lock a door with another click and the hall’s creatures stop at it too, all but the Afanc. One locked away from the Hatchery will not wait for ever.',
    ],
    short: '{hp} strength. Mortals go round it if they can, by corridor or by rock.',
  },
};
