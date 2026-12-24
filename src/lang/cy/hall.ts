import type { Part } from '../words.ts';

/** Yr hyn y gall y neuadd ei ddweud amdani ei hun. */
export const portal: Part<'portal'> = {
  coblyn: 'mae Coblyn ar ei ffordd',
  next: 'nesaf: {who}',
  noBeds: 'ni ddaw neb heb wely. Gosodwch ragor o Ffau',
  nobody: 'nid oes neb arall yn dod',
  room: 'mae{who:r} am gael {one} o {n}',
  rooms: 'mae{who:r} am gael {one} o {n}, a hefyd {two} o {m}',
  gold: 'mae{who:r} am weld {gold} aur wrth law',
  only: 'mae{who:r} yma’n barod, a dim ond un sydd',
  larger: 'i ddenu{who:r}, rhaid cael mwy o le: {room}',
  beds: { by: 'n', one: 'mae{who:r} am gael gwely', other: 'mae{who:r} am gael {n} gwely’n wag' },
};

export const doing: Part<'doing'> = {
  inHand: 'Yn eich llaw',
  dazed: 'Yn dod ato’i hun',
  held: 'Yn sownd',
  idle: 'Yn sefyllian',
  wander: 'Yn bwrw golwg o gwmpas',
  dig: 'Yn cloddio',
  gather: 'Yn mynd i godi aur',
  carry: 'Yn cario aur i’r Trysorlys',
  flee: 'Yn rhedeg i ffwrdd',
  toFood: 'Yn mynd i fwyta',
  eat: 'Yn bwyta',
  toBed: 'Yn mynd i orwedd',
  sleep: 'Yn cysgu',
  chase: 'Yn ymladd',
  toHeart: 'Yn anelu am y Galon',
  toHoard: 'Yn anelu am gelc',
  toBell: 'Yn ateb y gloch',
  toVault: 'Yn anelu am y Trysorlys',
  rob: 'Yn ysbeilio’r Trysorlys',
  escape: 'Yn rhedeg am y Porth',
  smash: 'Yn torri rhywbeth',
  lulled: 'Yn cysgu, i sŵn telyn',
  felled: 'Ar lawr, ac yn gofyn am gael ei orffen',
  downed: 'Wedi’i drechu, ac yn aros i gael ei gludo',
  toFallen: 'Yn mynd i nôl y meirw',
  toCauldron: 'Yn cludo’r meirw i’r Pair',
  toDowned: 'Yn mynd i nôl carcharor',
  toCell: 'Yn cludo carcharor i gell',
  toPrisoner: 'Yn anelu am y celloedd',
  unlock: 'Yn torri cell ar agor',
  toQuarry: 'Ar ôl rhywun arbennig',
  snatch: 'Yn mynd â rhywun i ffwrdd',
  strike: 'Yn taro’r Galon',
  hold: 'Yn cadw ei bellter',
  rally: 'Yn ateb y corn',
  retreat: 'Yn cylchu, i ddod i mewn eto',
  leave: 'Yn gadael',
  toSpar: 'Yn mynd i ymarfer',
  spar: 'Yn ymarfer',
  build: 'Yn adeiladu',
};

export const pay: Part<'pay'> = {
  none: 'Nid yw’n codi cyflog',
  due: '{gold} aur ymhen {n}s',
  missed: { by: 'missed', one: '{gold} aur ymhen {n}s. Collwyd un diwrnod cyflog', other: '{gold} aur ymhen {n}s. Diwrnodau cyflog a gollwyd: {missed}' },
};

export const mend: Part<'mend'> = {
  noHatchery: 'Gosodwch Ddeorfa, am {gold} aur y deilsen.',
  noEggs: 'Mae’r wyau i gyd wedi’u bwyta. Gosodwch ragor o Ddeorfa, neu arhoswch amdanyn nhw.',
  noWayToFood: 'Ni all gyrraedd y Ddeorfa. Datglowch ddrws, neu cloddiwch ffordd iddo.',
  food: 'Mae’n llwglyd, ac mae bwyd iddo.',
  noLair: 'Gosodwch Ffau, am {gold} aur y deilsen.',
  noWayToBed: 'Ni all gyrraedd ei wely. Datglowch ddrws, neu cloddiwch ffordd iddo.',
  bed: 'Mae’n flinedig, ac mae gwely iddo.',
  fewBeds: 'Nid oes digon o welyau i bawb. Gosodwch ragor o Ffau.',
  afraid: 'Mae wedi’i anafu, ac mae meidrolyn yn ei ymyl. Codwch ef oddi yno â’r Llaw, neu anfonwch gymorth.',
  unpaid: 'Ni chafodd ei dalu. Sicrhewch fod {gold} aur yn y neuadd erbyn y diwrnod cyflog, neu bydd yn mynd.',
  company: 'Ni all oddef {who:the}. Codwch ystafelloedd ar wahân iddyn nhw.',
  temper: 'Bydd pryd neu gwsg yn tawelu ei dymer.',
  hurt: 'Mae wedi’i anafu. Bydd pryd, cwsg neu amser yn ei wella.',
};

export const advice: Part<'advice'> = {
  sell: 'Rhaid i aur gael cist, ac nid oes gennych {vault} aur i godi un. De-gliciwch ar ystafell i’w gwerthu am hanner y pris, gosodwch Drysorlys, a chloddiwch y gwythiennau.',
  call: 'Rhaid i aur gael cist, ac nid oes gennych {vault} aur i godi un. Galwch y don nesaf yn gynnar, a bydd Arawn yn talu {gold} aur i chi.',
  restart: 'Rhaid i aur gael cist, ac nid oes gennych {vault} aur i godi un. Dechreuwch o’r newydd ag R, a gosodwch y Trysorlys yn gyntaf.',
  nobody: 'Nid oes neb i ymladd dros y neuadd hon. Meddai’r Hudborth: {says}.',
};

export const account: Part<'account'> = {
  kept: 'Cadwyd y neuadd am',
  slain: 'Meidrolion a laddwyd',
  fled: 'Meidrolion a ffodd',
  taken: 'Meidrolion a ddaliwyd yn fyw',
  earned: 'Aur a enillwyd',
  stolen: 'Aur a ddygwyd',
  lost: 'Creaduriaid a gollwyd',
  lostCoblynau: { by: 'coblynau', one: '{n}, ac 1 Coblyn', other: '{n}, a hefyd {coblynau} o Goblynau' },
};
export const fates: Part<'fates'> = {
  slain: '{who}: lladdwyd',
  unpaid: '{who}: gadawodd heb ei dalu',
  unfed: '{who}: gadawodd yn llwgu',
  homeless: '{who}: gadawodd o ddiffyg gwely',
  taken: '{who}: fe’i cipiwyd',
};
export const lasted: Part<'lasted'> = {
  seconds: '{n} eiliad',
  minutes: '{m} mun {s} eil',
};

export const score: Part<'score'> = {
  waves: { by: 'n', one: '{n} don wedi’i goroesi', other: '{n} o donnau wedi’u goroesi' },
  time: 'Cadwyd am {time}',
  clean: '{n} heb gyffwrdd â’r Galon',
  whole: '{n} heb golli neb',
};
export const share: Part<'share'> = {
  text: 'Steward of Annwn · {hall}\n{points} o bwyntiau · {waves} o donnau · {time}\nHedyn {seed}',
  day: 'Neuadd y dydd, {day}',
  sandbox: 'Blwch tywod',
};
