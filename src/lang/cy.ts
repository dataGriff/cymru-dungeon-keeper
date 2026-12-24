/**
 * Cymraeg: A DRAFT. A machine wrote what is here and no fluent speaker has
 * read it yet. It is here to be corrected, and players are not offered it.
 * Whatever is missing is said in English.
 *
 * It says "chi" to the player. Buttons are verb-nouns (Cadw, Dileu) and
 * instructions are commands (Cliciwch). Where a value goes in, the sentence
 * is built so that nothing in front of it would mutate it. "?" marks what the
 * draft was least sure of.
 */
import type { Words } from './words.ts';

/** Who wrote it or read it over. While this is empty the game does not offer Welsh. */
export const REVIEWED_BY = '';

// Said after what each room's tool does. The rooms differ in gender: "ei gwerthu" of a feminine one or of several, "ei werthu" of a masculine.
const sellsHer = ' De-gliciwch neu cliciwch eto i’w gwerthu am hanner y pris.';
const sellsHim = ' De-gliciwch neu cliciwch eto i’w werthu am hanner y pris.';

export const cy: Words = {
  // units.gold ('{n}g') is left in English: "a" for aur would be taken for awen. ?
  units: { seconds: '{n}s' },

  hud: {
    label: 'Cyflwr y neuadd',
    statusLabel: 'Y don nesaf neu feidrolion',
    call: 'Eu galw nawr +{gold} aur',
    callTip: 'Galw’r don nesaf nawr am {gold} aur. Po gyntaf y galwch, mwyaf yn y byd a gewch. (Y)',
    callLabel: 'Galw’r don nesaf nawr am {gold} aur, bysell Y',
    breath: 'Hoe yn gyntaf',
    breathTip: 'Caiff y neuadd lonydd am {n} eiliad ar ôl ton.',
    soon: 'Maen nhw’n dod',
    // "ar ôl" as in chasing; it could be read as "later than". ?
    comer: '{n} × {who}, ar ôl {after}',
    comers: '{n} × {who}, ar ôl {after}',
    // Gate is Porth here, so the Portal will want another word. ?
    bothGates: 'dau Borth',
    hardy: '+{n}% nerth',
    next: 'Y don nesaf',
    nextIs: 'Y don nesaf: {who}',
    waveIs: 'Ton {n}: {who}',
    wave: 'Ton {n}',
    waveOf: 'Ton {n}/{of}',
    awen: 'Awen {n}',
    vault: 'cist {banked}/{cap}',
    loose: '{n} ar lawr',
    gold: 'Aur {n}',
    heart: 'Calon {n}/100',
    beds: 'Creaduriaid: {kept}. Gwelyau: {used} o {all}. {bill} aur ar y diwrnod cyflog nesaf.',
    creatures: 'Creaduriaid: {kept}. Gwelyau: {used} o {all}',
    slain: 'Lladdwyd {n}',
    fled: 'Ffodd {n}',
    taken: 'Daliwyd {n}',
    paused: 'Wedi oedi',
    seed: 'hedyn {n}',
    place: '{hall}, {year:within}',
    mortals: 'Meidrolion yn y neuadd: {n}',
    hunt: 'Mae’r Helfa yma.',
    huntIn: 'Yr Helfa’n dychwelyd ymhen {n}s',
    waits: 'Mae’r don nesaf yn aros',
    nextIn: 'Y don nesaf: {n}s',
    quiet: 'Mae’r grisiau’n dawel.',
  },

  tools: {
    label: 'Offer y stiward',
    tip: '{label}. {hint} Bysell {key}.',
    tipGold: '{label} ({n} aur). {hint} Bysell {key}.',
    tipAwen: '{label} ({n} awen). {hint} Bysell {key}.',
    gold: ' aur',
    awen: ' awen',
    resting: ' nes y gellir ei ddweud',
    inHand: ' yn y llaw',
    // Dyfeisiau for engines: traps, a bell, a boulder. ?
    groups: { steward: 'Stiward', voice: 'Llais', doors: 'Drysau', rooms: 'Ystafelloedd', engines: 'Dyfeisiau', time: 'Amser', sound: 'Sain' },
    labels: {
      dig: 'Cloddio',
      lair: 'Ffau',
      hatchery: 'Deorfa',
      treasury: 'Trysorlys',
      pool: 'Pwll',
      sparring: 'Ymarfer',
      cells: 'Celloedd',
      cauldron: 'Pair',
      // Not Pwll, which is the Pool.
      pit: 'Pydew',
      boulder: 'Clogfaen',
      snare: 'Magl',
      bell: 'Cloch',
      // Celc is a hidden store; the game's is there to be seen. ?
      hoard: 'Celc',
    },
    hints: {
      hand: '{short} De-gliciwch i’w gosod i gyd i lawr.',
      horn: '{short} Cliciwch arno eto i’w godi.',
      word: '{name}: {short}',
      door: '{name}: {short} Cynlluniwch ddrws mewn bwlch un deilsen o led a bydd Coblyn yn ei osod. Cliciwch ar ddrws wedi’i osod i’w gloi neu ei ddatgloi; de-gliciwch i’w werthu.',
      // "Tanio" for an engine being sprung. ?
      engine: '{name}: {short} Cynlluniwch hi ar y llawr a bydd Coblyn yn ei hadeiladu; ar ôl iddi danio, bydd yn ei hailosod am {reset} aur. Cliciwch eto i ganslo un arfaethedig neu i glirio un sydd wedi tanio.',
      dig: 'Marciwch graig i’r Coblynau ei chloddio. Cliciwch neu llusgwch; de-gliciwch neu cliciwch eto i’w dad-farcio. Cliciwch ar greadur i weld sut mae’n dod ymlaen ac i ddarllen ei dudalen.',
      lair: `Paentiwch ar y llawr. Yma mae’r creaduriaid yn cysgu.${sellsHer}`,
      hatchery: `Paentiwch ar y llawr. Yma mae’r creaduriaid yn bwyta, un wy ar y tro, a gall y bwyd ddod i ben.${sellsHer}`,
      treasury: `Paentiwch ar y llawr. Mae’n dal eich aur; mae ystafelloedd mwy yn dal mwy ym mhob teilsen.${sellsHim}`,
      pool: `Paentiwch ar y llawr. Yma mae bwystfilod y dŵr yn gorffwys.${sellsHim}`,
      sparring: `Paentiwch ar y llawr. Yma mae creaduriaid segur yn ymarfer, am ddarn aur yr ornest, nes cyrraedd gradd {rank}.${sellsHer}`,
      cells: `Paentiwch ar y llawr. Caiff meidrolion a drechwyd eu cludo yma’n fyw, un i bob teilsen; gofynnir wrth ymyl y llawlyfr beth i’w wneud â nhw.${sellsHer}`,
      cauldron: `Gosodwch ef yn gyfan, ar ddwy deilsen wrth ddwy. Caiff meirw’r neuadd eu cludo ato, ac am awen dônt yn ôl heb lais. Un i bob neuadd.${sellsHim}`,
    },
    pause: 'Oedi, bysell y bylchwr',
    resume: 'Parhau, bysell y bylchwr',
    pauseTip: 'Oedi’r neuadd (bylchwr)',
    speedTip: 'Cyflymder {n}× ({n})',
    restart: 'Dechrau o’r newydd, bysell R',
    restartTip: 'Dechrau o’r newydd (R)',
    undo: 'Dad-wneud y weithred ddiwethaf, bysell Z',
    undoTip: 'Tynnu’r weithred ddiwethaf yn ôl (Z)',
    ways: 'Ffordd y meidrolion i mewn, bysell yr atalnod llawn',
    waysTip: 'Dangos ffordd y meidrolion i mewn o bob Porth (atalnod llawn). Mae croes yn dynodi craig y bydden nhw’n cloddio drwyddi. Mae’n ymddangos ohoni ei hun wrth i chi osod dyfais neu ddrws.',
    sound: { on: 'Ymlaen', off: 'I ffwrdd', isOn: 'Sain: ymlaen', isOff: 'Sain: i ffwrdd', tip: 'Sain: tri grŵn a tho’n diferu.' },
  },

  // Only what is on the buttons. The names of the words of power are Welsh in the English already.
  means: { hand: { label: 'Llaw' }, horn: { label: 'Corn' }, mend: { label: 'Iacháu' }, dark: { label: 'Tywyllu' }, haste: { label: 'Brysio' }, fall: { label: 'Cwympo' } },
  doors: { oak: { label: 'Derw' }, iron: { label: 'Haearn' } },

  menus: {
    hall: 'Neuadd',
    tasks: 'Tasgau',
    tasksOf: 'Tasgau {n}/{of}',
    tasksHint: 'Pethau a ofynnir yn ogystal â chadw’r neuadd. Maen nhw’n cyfrif pan gaiff y neuadd ei chadw, ac ni chollir dim o’u gadael.',
    taskNow: { open: 'Ddim eto', held: 'Iawn hyd yma', done: 'Wedi’i wneud', lost: 'Rhy hwyr' },
    manual: 'Llawlyfr',
    manualWanted: 'Llawlyfr!',
    manualWantedLabel: 'Llawlyfr: mae rhywun yn aros am eich gair',
    mixer: 'Cymysgydd',
    volume: 'Lefel sain: {what}',
    volumes: { master: 'Prif sain', ambient: 'Awyrgylch', music: 'Cerddoriaeth', sfx: 'Effeithiau' },
    settings: 'Gosodiadau',
  },

  settings: {
    language: 'Iaith',
    motion: 'Lleihau symudiad',
    flicker: 'Ffaglau llonydd (dim crynu)',
    bars: 'Bariau addas i bobl â dallineb lliw',
    numbers: 'Rhifau ar ergydion a gwella',
    theme: 'Thema',
    themes: { hall: 'Y neuadd', contrast: 'Cyferbyniad uchel', hunt: 'Yr Helfa' },
    text: 'Maint y testun',
    scale: 'Graddfa’r bwrdd',
    fit: 'Ffitio',
    hint: 'F11 sgrin lawn · F3 amseriadau fframiau · mae’r bysellau saeth yn symud y cyrchwr ar y bwrdd, Enter yn defnyddio’r offeryn, a Backspace yn gwneud gwaith de-glicio · mae C ac M yn canfod y creadur a’r meidrolyn nesaf, a Shift yn mynd yn ôl.',
  },

  saves: {
    auto: 'Cadw awtomatig',
    slot: 'Lle {n}',
    save: 'Cadw',
    saveTip: '{slot}: cadw’r neuadd hon yma',
    load: 'Llwytho',
    loadTip: '{slot}: mynd yn ôl i’r neuadd sydd yma',
    delete: 'Dileu',
    deleteTip: '{slot}: gwagio',
    export: 'Allforio',
    exportTip: 'Lawrlwytho’r neuadd hon fel ffeil',
    import: 'Mewnforio',
    importTip: 'Llwytho neuadd o ffeil',
    sure: 'Siŵr?',
    leaving: 'Mae hyn yn gadael y neuadd rydych chi ynddi. Pwyswch eto i fynd.',
    overwriting: '{slot}: pwyswch eto i gadw dros yr hyn sydd yma.',
    deleting: '{slot}: pwyswch eto i’w ddileu.',
    saved: '{slot}: wedi’i gadw.',
    loaded: 'Llwythwyd {hall}.',
    emptied: '{slot}: yn wag nawr.',
    refused: 'Gwrthododd y porwr ei gadw. Mae Allforio yn ei gadw mewn ffeil.',
    cannotRead: 'Ni ellir darllen y cofnod hwnnw.',
    is: '{slot}: {what}',
    empty: 'gwag',
    unreadable: 'annarllenadwy',
    wave: 'ton {n}',
    waveOf: 'ton {n} o {of}',
  },
};
