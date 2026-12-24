/** What each mortal is for. */
export const roles = {
  knight: 'The line: walks to the Heart and strikes it.',
  priest: 'The medic: heals knights, fears the Afanc.',
  lord: 'The duelist: hunts your strongest creature.',
  levy: 'The crowd: many and weak; breaks when the first dies.',
  relic: 'The hush: nothing near him will fight. Kill him first.',
  robber: 'The thief: goes for the Treasury and runs with what he takes.',
  sapper: 'The miner: straight through the rock, breaking doors and engines.',
  harper: 'The song: steadies the others, and sends tired creatures to sleep.',
  amaethon: 'The reiver: carries off one of your creatures, if he finds it alone.',
  gwydion: 'The enchanter: hides among images of himself. Look for footprints.',
  hafgan: 'The king: one blow fells him, and a second makes him whole.',
};

/** What each is after, beside his figure in the next wave. */
export const after = {
  knight: { text: 'the Heart' },
  priest: { text: 'the Heart' },
  lord: { text: 'your strongest creature' },
  levy: { text: 'the Heart' },
  relic: { text: 'the Heart' },
  robber: { text: 'the Treasury' },
  sapper: { text: 'your doors and engines, then the Heart' },
  harper: { text: 'your creatures\' sleep' },
  amaethon: { text: 'one of your creatures' },
  gwydion: { text: 'the Heart' },
  hafgan: { text: 'the Heart' },
};
