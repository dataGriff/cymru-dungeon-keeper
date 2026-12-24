import type { Part } from '../words.ts';

/** Yr hyn a ddywedir pan gaiff neuadd ei chadw, neu beidio. */
export const endings: Part<'endings'> = {
  plain: {
    won: {
      title: 'Mae’r neuadd yn sefyll.',
      text: 'Mae’r olaf ohonyn nhw’n esgyrn neu wedi mynd, ac mae’r Galon yn dal i guro. Pan ddaw Arawn adref bydd y tanau ynghynn, y cŵn wedi’u bwydo, a stiward yno sydd wedi dysgu peidio â chyfrif y Trysorlys.',
    },
    lost: {
      title: 'Trawyd y Galon.',
      text: 'Daeth dur o hyd i’r Galon, ac mae’r gaeaf hir uwchben yn dod i ben. Islaw, mae’r ffaglau’n diffodd fesul un. Bydd y meidrolion yn adrodd hyn yn hanes dewr. Mae’r llawlyfr yn ei gofnodi’n wers am goridorau.',
    },
  },
  spent: {
    title: 'Ni wnaethon nhw beidio.',
    text: 'Nid oes neb erioed wedi cadw neuadd am byth, ac ni ofynnodd neb i chi ddweud pa mor hir y byddai. Mae wedi’i ysgrifennu i lawr, gyda’r rhif, a gellir ei ddangos i’r stiward nesaf.',
  },
};

export const blame: Part<'blame'> = {
  nobody: { why: 'Ni ddaeth neb erioed i ymladd dros y neuadd hon.', try: 'Cyn dim arall, gosodwch Ffau o 4 a Deorfa o 2. Am hynny y mae’r cŵn yn aros.' },
  unpaid: { why: 'Creaduriaid a adawodd am na chawson nhw eu talu: {n}.', try: 'Cadwch Drysorlys ger y gwythiennau, a gadewch ddigon ynddo ar gyfer y diwrnod cyflog cyn i chi adeiladu.' },
  unfed: { why: 'Creaduriaid a adawodd yn llwgu: {n}.', try: 'Gosodwch deilsen arall o Ddeorfa am bob rhyw dri chreadur.' },
  homeless: { why: 'Creaduriaid a adawodd o ddiffyg gwely: {n}.', try: 'Gosodwch ragor o Ffau cyn gwerthu dim ohoni.' },
  robbed: { why: 'Aeth {n} aur i fyny’r grisiau ym mhocedi pobl eraill.', try: 'Rhowch ddrws ar y ffordd i’r Trysorlys, a gosodwch rywun o’i flaen pan gaiff y don ei galw.' },
  prayed: { why: 'Gweddïodd cludwr y greirfa nes i’r Galon ddiffodd, ac nid âi dim yn agos ato.', try: 'Lladdwch ef cyn iddo gyrraedd, o’r tu allan i’r distawrwydd: nid yw clogfaen i lawr coridor yn hidio am saint.' },
  few: { why: { by: 'n', one: 'Ni fu erioed fwy nag un creadur yma ar unwaith i ymladd dros y Galon.', other: 'Ni fu erioed fwy na {n} o greaduriaid yma ar unwaith i ymladd dros y Galon.' }, try: 'Gosodwch Ffau fwy, a darllenwch y llinell wrth yr Hudborth: mae’n dweud pwy fyddai’n dod, ac am beth.' },
  hoarded: { why: 'Roedd {n} aur wrth law pan ddiffoddodd y Galon.', try: 'Nid yw aur yn cadw neb allan. Gwariwch ef cyn y don nesaf: dyfais yn y coridor, neu ystafell fwy.' },
  slain: { why: 'Creaduriaid y neuadd a laddwyd: {n}.', try: 'Gadewch i’r rhai sydd wedi’u hanafu gysgu, a defnyddiwch y Llaw i ddod â’r rhai sydd wedi gorffwys i’r frwydr gyda’i gilydd.' },
  broken: { why: 'Aethon nhw heibio i bawb.', try: 'Cloddiwch un coridor hir iddyn nhw ddod ar ei hyd, a rhowch ddyfais ynddo.' },
};

export const noticed: Part<'noticed'> = {
  heart: { well: 'Prin fod marc ar y Galon, ac mae’n rhoi ei law arni am dipyn.', ill: 'Mae’n edrych ar y Galon am gryn amser, ac ar y marciau sydd arni.' },
  hounds: { well: 'Mae’n galw creaduriaid y neuadd wrth eu henwau, ac mae bron pob un yn ateb.', ill: 'Mae’n galw creaduriaid y neuadd wrth eu henwau. Nid yw {n} ohonyn nhw’n ateb.' },
  gold: { well: 'Nid yw’n holi am y Trysorlys, ac nid oes dim i’w ddweud wrtho.', ill: 'Mae’n gofyn i ble’r aeth {n} aur, ac yn cael gwybod.' },
  court: { well: 'Nid yw’r Tylwyth Teg wedi anfon cwyn, ac mae’n sôn am hynny ddwywaith.', ill: 'Mae llythyr oddi wrth y Tylwyth Teg. Mae’n ei ddarllen ac yn ei gadw.' },
  king: { well: 'Mae’n holi am Hafgan, ac yn nodio: un ergyd, a dim mwy.', ill: 'Mae Hafgan wedi dianc i fyny’r grisiau, a bydd rhaid ei gyfarfod wrth y rhyd eto.' },
};

export const verdicts: Part<'verdicts'> = {
  still: { rank: 'Neuadd, o hyd', text: '“Mae hi yma,” medd Arawn, “ac rydych chithau. Deuthum adref i lai.” Mae’n cymryd yr allweddi’n ôl, ac yn eu cyfrif.' },
  fair: { rank: 'Stiward teg', text: '“Fe wna hyn y tro,” medd Arawn, ac yn Annwn fe ddywedir hynny ryw ddwywaith y ganrif. Mae’n gofyn am yr allweddi’n ôl, ac yna nid yw’n eu cymryd.' },
  keeper: { rank: 'Ceidwad Annwn', text: '“Bûm flwyddyn yn neuadd gŵr arall unwaith,” medd Arawn, “a bu yntau flwyddyn yn f’un i, ac roedd wedi’i chadw’n well pan ddeuthum adref. Ni feddyliais y dywedwn hynny eto.” Mae’n gadael yr allweddi i chi, ac atoch chi y daw’r cŵn yn gyntaf.' },
};
