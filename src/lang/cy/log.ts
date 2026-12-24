import type { Part } from '../words.ts';

/** Yr hyn y mae’r neuadd yn ei ddweud wrth i bethau ddigwydd. See forms.ts for what `{who:the}` and `{who:r}` are. */
export const names: Part<'names'> = {
  full: '{name} {kind:called}',
  // After a vowel: "mae Dai y Coblyn"
  'full:r': ' {name} {kind:called}',
};

export const lists: Part<'lists'> = {
  or: '{a} neu {b:soft}',
  and: '{a}, {b}',
};

export const log: Part<'log'> = {
  start: 'Mae Arawn yn marchogaeth gyda’r Helfa. Chi sydd i gadw’r neuadd nes iddo ddychwelyd.',
  followed: 'Mae{who:r} wedi eich dilyn i lawr. Gradd: {rank}.',
  page: 'Gellir darllen tudalen arall yn y llawlyfr nawr: {who}.',
  notes: 'Mae nodiadau maes newydd yn y llawlyfr: {who}.',
  taskDone: 'Wedi’i wneud, fel y gofynnwyd: {task}',
  taskLost: 'Mae’n rhy hwyr i hynny nawr: {task}',
  ranked: 'Mae{who:r} wedi codi gradd: {rank}.',
  learned: 'Mae{who:r} wedi codi gradd: {rank}. {trait}',
  called: 'Rydych yn galw i fyny’r grisiau, ac maen nhw’n dod. Mae Arawn yn talu {gold} aur am yr amser a arbedwyd.',
  hornSpent: 'Mae’r corn yn peidio yng nghanol nodyn. Nid oes rhagor o arian ynddo.',
  hornWaits: 'Mae’r corn yn dal i ganu, ac yn dal i ddisgwyl ei dâl.',
  quiet: 'Mae’r grisiau’n dawel eto. Mae’r neuadd yn cyfrif ei chlwyfau a’i haur.',

  // Creaduriaid
  // Not "â {other}", which would have to be "ag" before a name that begins with a vowel.
  uneasy: {
    lair: 'Nid yw{who:r} am rannu Ffau gyda’r meirw, a bu{other:r} farw unwaith. Codwch ystafelloedd ar wahân iddyn nhw.',
    pool: 'Nid yw{who:r} am rannu Pwll gyda’r meirw, a bu{other:r} farw unwaith. Codwch ystafelloedd ar wahân iddyn nhw.',
  },
  growling: {
    lair: 'Chwyrnu yn y Ffau. Dau nad ydyn nhw’n cyd-dynnu: {who}, {other}. Codwch ystafelloedd ar wahân iddyn nhw.',
    pool: 'Chwyrnu yn y Pwll. Dau nad ydyn nhw’n cyd-dynnu: {who}, {other}. Codwch ystafelloedd ar wahân iddyn nhw.',
  },
  lulled: 'Mae{who:r} yn gorwedd i lawr i wrando, ac yn cysgu.',
  unfed: 'Heb ei fwydo, mae{who:r} wedi gadael i ymuno â’r helfa. Ni ddaw yn ôl.',
  noBed: { by: 'n', one: 'Mae rhywun heb wely. Gosodwch ragor o Ffau, neu bydd yn chwilio am neuadd arall.', other: 'Mae {n} heb wely. Gosodwch ragor o Ffau, neu byddan nhw’n chwilio am neuadd arall.' },
  homeless: 'Heb unman i orwedd, mae{who:r} wedi mynd.',
  intoPot: 'Mae{who:r} yn mynd i mewn i’r Pair.',
  outOfPot: 'Mae{who:r} yn dringo allan o’r Pair cystal ag erioed, ac yn dweud dim am y peth.',
  potGone: 'Mae’r Pair wedi mynd, a phwy bynnag oedd ynddo.',
  slain: 'Mae’r neuadd yn dawelach. Lladdwyd {who:the}.',
  slainKept: 'Mae’r neuadd yn dawelach. Lladdwyd {who:the}. Mae’r Pair ar gael, os bydd Coblyn yn gyflym.',
  freed: 'Mae{who:r} yn ei ysgwyd ei hun, ac yn ôl yn y neuadd.',
  unpaid: 'Heb ei dalu ddwywaith, mae{who:r} wedi mynd i chwilio am neuadd sy’n cadw ei gair.',
  payday: 'Diwrnod cyflog. Talwyd {paid} aur i drigolion y neuadd.',
  paydayShort: 'Diwrnod cyflog. Talwyd {paid} aur; mae {owed} yn ddyledus, ac mae’r rhai heb eu talu’n grwgnach.',
  paydaySoon: 'Diwrnod cyflog ymhen {n}s. Cyfanswm y cyflogau yw {bill} aur, ac mae {gold} yma.',
  lastEgg: 'Mae{who:r} wedi cael yr wy olaf yn y neuadd.',
  hungry: {
    bare: {
      by: 'n',
      '=0': 'Mae{who:r} yn llwgu, ac mae’r Ddeorfa’n wag. {seconds}s cyn iddo adael.',
      one: 'Mae{who:r} ac un arall yn llwgu, ac mae’r Ddeorfa’n wag. {seconds}s cyn y bydd yn gadael.',
      other: 'Mae{who:r} a {n} arall yn llwgu, ac mae’r Ddeorfa’n wag. {seconds}s cyn y bydd yn gadael.',
    },
    none: {
      by: 'n',
      '=0': 'Mae{who:r} yn llwgu, ac nid oes Deorfa. {seconds}s cyn iddo adael.',
      one: 'Mae{who:r} ac un arall yn llwgu, ac nid oes Deorfa. {seconds}s cyn y bydd yn gadael.',
      other: 'Mae{who:r} a {n} arall yn llwgu, ac nid oes Deorfa. {seconds}s cyn y bydd yn gadael.',
    },
    shut: {
      by: 'n',
      '=0': 'Mae{who:r} yn llwgu, ac ni all gyrraedd y Ddeorfa. {seconds}s cyn iddo adael.',
      one: 'Mae{who:r} ac un arall yn llwgu, ac ni all gyrraedd y Ddeorfa. {seconds}s cyn y bydd yn gadael.',
      other: 'Mae{who:r} a {n} arall yn llwgu, ac ni all gyrraedd y Ddeorfa. {seconds}s cyn y bydd yn gadael.',
    },
  },
  named: '{arrival} Mae’n ateb i’r enw {name}.',

  // Y Tylwyth Teg
  tegLeaves: 'Mae’r llysgennad yn ymgrymu, ac nid yw yno. Mae’r telerau, meddai, yn sefyll tan y tro nesaf.',
  tegStruck: 'Caiff y llysgennad ei daro, ac yn syml nid yw yno mwyach. Gwnaed nodyn o’r peth.',
  tegRobbed: 'Mae’r Pwca wedi codi rhywbeth o lawes y llysgennad. Mae’r llysgennad yn gadael heb air, sy’n waeth.',
  healed: 'Mae’r llysgennad yn dweud gair mewn iaith heb lafariaid, ac mae pob clwyf yn y neuadd yn cau.',
  warded: 'Mae’r llysgennad yn hongian rhywbeth bach ar y Porth. Nid â dim byd meidrol heibio iddo am {n} eiliad.',

  // Meidrolion
  wave: { by: 'n', one: 'Esgidiau ar y grisiau. Ton {wave}: un meidrolyn {where}.', other: 'Esgidiau ar y grisiau. Ton {wave}: {n} o feidrolion {where}.' },
  hardy: 'Mae’r rhain wedi clywed beth a ddaeth o’r lleill, ac wedi cael eu swper.',
  coming: 'Si ar y grisiau: mae{who:r} yn dod gyda’r don nesaf. Darllenwch ei dudalen.',
  atGate: 'Mae{who:r} wrth y Porth.',
  pockets: 'Mae{who:r} yn pocedu {gold} aur oddi ar y llawr. Fe’ch rhybuddiodd y llawlyfr.',
  images: 'Mae Gwydion yn dweud rhywbeth yng nghefn ei wddf, ac mae pedwar anifail ar y ffordd lle bu un dyn.',
  imagesOut: 'Roedd hwnnw yno. Mae’r lleill yn diffodd fel canhwyllau, ac mae Gwydion yn sefyll yn y neuadd â’i ffon.',
  hafganUp: 'Mae rhywun wedi’i daro eto. Mae Hafgan yn codi, ac mae’n holliach.',
  hafganDown: 'Mae Hafgan ar lawr, ac yn gofyn am gael ei orffen. Peidiwch. Cadwch bawb oddi arno am {n} eiliad.',
  robberRuns: 'Mae gan yr ysbeiliwr beddau {gold} aur yn ei sach ac mae’n rhedeg am y Porth.',
  harperLeaves: 'Mae’r telynor yn edrych o’i gwmpas, yn gweld nad oes neb ar ôl i ganu iddo, ac yn mynd adref.',
  amaethonRuns: 'Mae{who:r} gan Amaethon dan ei gesail, ac mae’n anelu am y Porth.',
  amaethonLeaves: 'Nid yw Amaethon yn gweld dim gwerth ei gario, ac mae’n mynd yn ôl i’w gae.',
  amaethonGone: 'Mae Amaethon wedi mynd i fyny’r grisiau, ac mae{who:r} dan ei gesail. Bu rhyfel am lai.',
  breaks: 'Mae{who:r} yn colli ei blwc. Mae’n rhedeg am y Porth.',
  bearerLeaves: 'Mae’r cludwr yn codi, yn brwsio’r llwch oddi ar ei bengliniau, ac yn mynd adref yn fodlon.',
  fled: 'Mae{who:r} wedi cael digon ac wedi mynd i fyny’r grisiau.',
  fledWith: 'Mae{who:r} wedi cael digon ac wedi mynd i fyny’r grisiau â {gold} o’ch aur.',
  prays: 'Mae’r cludwr wedi penlinio wrth y Galon ac wedi dechrau gweddïo, ac nid yw hi’n hoffi hynny.',
  strikes: 'Dur ar y Galon. Mae{who:r} wedi’i chyrraedd, ac mae’r neuadd yn crynu.',
  nearHeart: { by: 'n', one: 'Mae{who:r} 1 deilsen o’r Galon.', two: 'Mae{who:r} 2 deilsen o’r Galon.', other: 'Mae{who:r} {n} teilsen o’r Galon.' },
  huntHorns: 'Cyrn ar y grisiau. Nid cyrn meidrolion.',
  huntHome: 'Mae’r ffaglau’n troi’n wyn. Mae Arawn gartref, a’r Helfa gydag ef.',
  huntHounds: 'Mae Cŵn Annwn yn llifo i lawr y grisiau. Safwch o’r neilltu a gadewch iddyn nhw weithio.',

  // Carcharorion
  beaten: 'Mae{who:r} wedi’i drechu, ac mae cell iddo, os bydd Coblyn yn gyflym.',
  jailed: 'Mae{who:r} yn y celloedd. Gallwch ei bridwerthu, ei holi neu ei berswadio.',
  rescuer: 'Mae marchog gyda nhw nad yw yma am y Galon. Mae am gael ei arglwydd yn ôl.',
  talked: 'Mae{who:r} wedi siarad. Mae’r hyn a ddaw ar ôl y don nesaf wedi’i nodi gyda hi.',
  ransomed: 'Talwyd {gold} aur am ryddid {who:the}, ac fe’i harweinir i fyny’r grisiau â chwdyn am ei ben.',
  turned: 'Mae{who:r} yn dweud bod rhywbeth i’w ddweud dros y lle yma, ac yn codi ei bethau. Eich un chi yw nawr.',
  noFood: 'Nid oes bwyd i{who:r} yn y celloedd.',
  starved: 'Mae{who:r} wedi llwgu i farwolaeth yn y celloedd. Ni thalith neb amdano nawr.',
  sprung: 'Mae{by:r} wedi agor y gell, ac mae{who:r} allan.',
  cellSold: 'Rydych wedi gwerthu’r gell o gwmpas {who:the}. Mae allan.',
  dropped: 'Mae{who:r} wedi’i ollwng, ac ar ei draed eto.',

  // Drysau, dyfeisiau a’r gist
  doorHung: 'Mae’r Coblynau wedi gosod {it:the}. Aethon nhw drwyddo bedair gwaith i fod yn siŵr.',
  doorMended: 'Mae{it:r} wedi’i drwsio.',
  doorStruck: 'Bwyeill ar {it:the}.',
  doorDown: 'Mae{it:r} i lawr.',
  engineBuilt: 'Mae’r Coblynau wedi gorffen {it:the}. Syrpréis yw nawr.',
  engineSet: 'Mae{it:r} yn barod eto.',
  engineSmashed: 'Mae’r tyrchwr wedi tynnu{it:r} yn ddarnau. Rhaid ailosod.',
  pit: 'Mae{who:r} yn mynd i’r pydew hyd ei ganol, ac yn dod allan yn arafach.',
  snare: 'Mae haearn oer yn cau am ffêr {who:the}. Mae {n} eiliad yn amser hir.',
  bell: 'Mae{who:r} wedi canu ei gnul ei hun. Mae’r neuadd ar ei thraed, ac yn dod.',
  hoard: 'Mae{who:r} wedi dod o hyd i’r celc, ac yn llenwi ei bocedi â phlwm.',
  boulder: 'Mae’r lletem wedi’i chicio. Mae gan y clogfaen rywle i fynd.',
  boulderPit: { by: 'n', one: 'Mae’r clogfaen yn rhoi meidrolyn yn y pydew ac yn rholio ymlaen dros ei ben.', other: 'Mae’r clogfaen yn rhoi {n} o feidrolion yn y pydew ac yn rholio ymlaen dros eu pennau.' },
  spills: 'Mae {gold} aur yn llifo o’r gist doredig. Dylai rhywun godi hwnnw.',
};

export const gates: Part<'gates'> = {
  only: 'wrth y Porth',
  two: 'wrth ddau Borth',
  0: 'wrth Borth y gorllewin',
  1: 'wrth Borth y dwyrain',
  2: 'wrth y trydydd Porth',
  3: 'wrth y pedwerydd Porth',
};

export const deaths: Part<'deaths'> = {
  knight: 'Mae pluen y marchog yn y baw. Mae {gold} aur yn llifo o’i bwrs.',
  priest: 'Mae’r offeiriad crwydrol wedi peidio â siarad. Cafwyd {gold} aur yn ei sandal.',
  lord: 'Mae’r Arglwydd Cantref i lawr, ac mae cant o drefi ar werth yn sydyn. {gold} aur yn ei bwrs.',
  levy: 'Mae taeog yn syrthio, ac mae’r lleill yn cofio am eu ffermydd. {gold} aur a bilwg.',
  robber: 'Mae’r ysbeiliwr beddau i lawr, a’r sach gydag ef. Mae {gold} aur yn rholio ohoni.',
  sapper: 'Mae’r tyrchwr i lawr. Mae’n dawel iawn yn y graig. {gold} aur a chaib dda.',
  harper: 'Mae’r delyn yn taro’r llawr yn y cywair anghywir, ac mae’r neuadd yn deffro. {gold} aur.',
  hafgan: 'Nid oes neb yn cyffwrdd ag ef, ac mae Hafgan yn marw o’r un ergyd, fel yr oedd bob amser am wneud. {gold} aur. Un brenin sydd ar Annwn.',
  amaethon: 'Mae Amaethon i lawr, ymhell o’i aradr. {gold} aur.',
  gwydion: 'Mae Gwydion yn syrthio, a dim ond un ohono sydd. {gold} aur, a pheth ohono’n gaws llyffant.',
  relic: 'Mae cludwr y greirfa’n syrthio, a’r blwch gydag ef. Mae’r distawrwydd yn codi. {gold} aur.',
};

export const arrivals: Part<'arrivals'> = {
  coblyn: 'Curo y tu ôl i’r wythïen. Mae Coblyn wedi dod i fyny drwy’r Hudborth.',
  cwn: 'Udo, yna tawelwch. Mae un o Gŵn Annwn wedi llithro i mewn o’r Hudborth.',
  pwca: 'Mae dau lygad melyn fel lampau yn agor yn y tywyllwch. Mae Pwca wedi ymgartrefu yma.',
  gwyllgi: 'Mae rhywbeth cymaint â llo wedi gorwedd ar draws y coridor. Mae’r Gwyllgi yma.',
  ceffyl: 'Mae’r Pwll yn llonyddu, yna’n ei wagio ei hun tuag i fyny. Mae Ceffyl Dŵr yn ysgwyd y dŵr oddi arno.',
  afanc: 'Mae’r llawr yn crynu a’r waliau’n ailystyried. Mae’r Afanc wedi cyrraedd.',
  teg: 'Cwrteisi wrth yr Hudborth. Mae gan Lysgennad y Tylwyth Teg delerau, os oes gan y stiward funud.',
  knight: 'Esgidiau ar y grisiau. Mae Marchog Meidrol yn y neuadd.',
  priest: 'Salm, wedi’i chanu’n wael. Mae Offeiriad Crwydrol yn y neuadd.',
  lord: 'Baner, a dyn sy’n disgwyl i’r faner fod yn ddigon. Mae’r Arglwydd Cantref yn y neuadd.',
  levy: 'Canu ar y grisiau. Mae’r taeogion yn y neuadd, a heb sylwi eto.',
  robber: 'Esgidiau tawel ar y grisiau, a sach wag. Mae Ysbeiliwr Beddau yn y neuadd.',
  sapper: 'Mae rhywun yn curo ar y graig ac yn gwrando. Mae Tyrchwr yn y neuadd.',
  harper: 'Tri nodyn ar y grisiau, ac mae’r cŵn yn gorwedd i lawr. Mae Telynor yn y neuadd.',
  hafgan: 'Un o frenhinoedd Annwn, ac nid eich un chi. Mae Hafgan yn y neuadd.',
  amaethon: 'Ffermwr, yn bwrw golwg dros y stoc. Mae Amaethon fab Dôn yn y neuadd.',
  gwydion: 'Carnau ar y grisiau, a phawennau, a dim ond un pâr o draed. Mae Gwydion yn y neuadd.',
  relic: 'Mae distawrwydd yn cerdded i mewn. Mae cludwr y greirfa yn y neuadd.',
};
