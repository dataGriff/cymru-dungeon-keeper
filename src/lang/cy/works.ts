import type { Part } from '../words.ts';
import { forms } from './forms.ts';

/** Yr hyn a adeiledir: ystafelloedd, dyfeisiau a drysau. */
export const rooms: Part<'rooms'> = {
  lair: {
    name: 'Ffau',
    text: 'Gwellt ar garreg, lle mae creaduriaid y neuadd yn cysgu nes i’w clwyfau wella; ni ddaw dim drwy’r Hudborth heb fod gwely’n aros amdano, ac mae creaduriaid nad ydyn nhw’n hoffi ei gilydd am gael gwelyau mewn ystafelloedd gwahanol.',
    large: 'Ffau o 8 neu fwy: mae cwsg yn gwella dwywaith cymaint.',
  },
  hatchery: {
    name: 'Deorfa',
    text: 'Pwll cynnes o wyau y mae’r creaduriaid yn bwyta ohono pan ddaw newyn arnyn nhw; neuadd sy’n gwagio’n ôl drwy’r Hudborth yw neuadd heb un.',
    large: 'Pedwar wy i bob teilsen ac un arall ymhen deuddeg eiliad, neu’n gynt mewn ystafell fwy; mae un yn bryd. Deorfa o 4 neu fwy: mae pryd yn gwella dwywaith cymaint.',
  },
  treasury: {
    name: 'Trysorlys',
    text: 'Y gist y mae’r Coblynau’n cario aur iddi, hanner cant y deilsen a mwy mewn ystafell fawr; nid yw aur ar lawr yn ddim ond aur nad oes meidrolyn wedi’i bocedu eto.',
    large: 'Trysorlys o 4 neu fwy: mae pob teilsen yn dal mwy, hyd at gant.',
  },
  pool: {
    name: 'Pwll',
    text: 'Dŵr oer mewn basn o garreg nadd ar gyfer y bwystfilod a ddaeth o lynnoedd; mae’r Afanc a’r Ceffyl Dŵr ill dau am ei gael, a byddai’n well ganddyn nhw beidio â rhannu.',
    large: 'Pwll o 4 neu fwy: mae cwsg ynddo’n gwella dwywaith cymaint.',
  },
  sparring: {
    name: 'Llawr Ymarfer',
    text: 'Tywod, cylch o sialc a dyn gwellt mewn het marchog. Mae creaduriaid heb ddim gwell i’w wneud yn ymarfer yma, un i bob teilsen, am ddarn aur yr ornest. Mae’n eu dysgu hyd at radd Profedig a dim pellach; nid yw’r dyn gwellt yn taro’n ôl.',
    large: 'Llawr Ymarfer o 4 neu fwy: mae pob gornest yn dysgu hanner cymaint eto.',
  },
  cells: {
    name: 'Celloedd',
    text: 'Gwellt, bwced a chlo da. Os oes un yn wag, mae’r Coblynau’n dod â meidrolion a drechwyd i mewn yn fyw, un i bob teilsen, i gael eu pridwerthu, eu holi neu eu perswadio.',
    large: 'Celloedd o 4 neu fwy: mae pob un o’r pethau hynny’n cymryd traean yn llai o amser.',
  },
  cauldron: {
    name: 'Pair',
    text: 'Y Pair Dadeni. Caiff meirw’r neuadd eu cludo ato, ac am awen mae’n eu rhoi’n ôl, yn gyfan a heb lais.',
    large: 'Un darn yw, dwy deilsen wrth ddwy, ac mae un i bob neuadd.',
  },
};

export const roomPages: Part<'roomPages'> = {
  cells: {
    name: 'Y Celloedd',
    gloss: 'Gwellt, bwced a chlo da.',
    flavour:
      'Os oes cell yn wag, mae meidrolyn a drechwyd yn gollwng ei bwrs ac yn gorwedd lle syrthiodd am ddeg eiliad ar hugain. Os bydd Coblyn yn ei gyrraedd yn yr amser hwnnw, caiff ei gludo iddi’n fyw. Ni fyddan nhw’n mynd tra bo meidrolyn arall yn ei ymyl. Gellir pridwerthu carcharor, ei holi neu ei berswadio, un peth ar y tro. Mae’n bwyta wy bob pum eiliad ar hugain. Cadwch greadur o fewn tair teilsen i’r gell, neu bydd y meidrolyn nesaf i fynd heibio yn ei ollwng yn rhydd. Arglwydd Cantref sy’n werth fwyaf, a daw un marchog yn fwy i’w nôl gyda’r don nesaf.',
    notes: [
      'Mae pedair cell gyda’i gilydd yn gwneud popeth mewn dwy ran o dair o’r amser.',
      'Ni ellir perswadio arglwyddi na chludwyr creiriau. Ni ellir dal yr ysbeilwyr sydd ag enwau.',
      'Mae meidrolyn a berswadiwyd yn aros gyda’r neuadd hon. Ni fydd yn eich dilyn i’r nesaf.',
    ],
    figures: [['Cost', '20 aur y deilsen'], ['Dal', 'Un y deilsen'], ['Bwyta', 'Bob {eats}s']],
  },
  cauldron: {
    name: 'Y Pair',
    gloss: 'Y Pair Dadeni, sy’n rhoi’r meirw’n ôl.',
    flavour:
      'Mae’n sefyll ar bedair teilsen, a dim ond un sydd. Rhowch ddyn marw ynddo heddiw ac yfory bydd yn ymladd cystal ag y gwnaeth erioed, ond na fydd yn gallu siarad. Mae’r Coblynau’n cludo meirw’r neuadd ato os ydyn nhw’n gyflym. Anadl sy’n ei gynhesu, ac nid coed, felly awen y mae’n ei gymryd, ac mae’n eu cymryd fesul un. Mae’r hyn a ddringa allan yn gwybod ei waith a’i hen wely. Mae’r lleill yn gweld y byddai’n well ganddyn nhw gysgu yn rhywle arall.',
    notes: [
      'Nid yw corff yn dda i ddim ar ôl {cold} eiliad. Mae’r Coblynau’n gweld at y dyfeisiau a’r aur yn gyntaf.',
      'Mae’r rhai a ddychwelodd yn cadw’r radd oedd ganddyn nhw wrth farw, ac nid ydynt byth yn ennill un arall. Nid ydynt yn udo, yn cwyno nac yn codi cyflog, ac maen nhw’n aros pan ewch chi.',
      'Rhowch eu Ffau eu hunain iddyn nhw. Unwaith y mae’n gweithio: ni ddaw neb yn ôl ddwywaith.',
    ],
    figures: [['Cost', '120 aur'], ['Awen', '{awen} yr un'], ['Cymryd', '{seconds}s yr un']],
    source:
      'Ail Gainc y Mabinogi. Mae Bendigeidfran yn rhoi’r pair i Fatholwch, brenin Iwerddon, yn iawn am sarhad ar ei feirch. Pan aiff yn ddrwg rhwng y ddau o achos Branwen, mae’r Gwyddelod yn ei ddefnyddio i roi eu meirw’n ôl ar y maes bob nos. Mae Efnysien, a wnaeth y sarhad, yn cuddio ymhlith y cyrff, yn cael ei daflu i mewn yn fyw, ac yn ymestyn nes i’r pair dorri’n bedwar darn, a’i galon yntau gydag ef. O bair arall y daw’r anadl, yr un yn y gerdd Preiddeu Annwn, y mae naw morwyn yn ei gadw’n gynnes â’u hanadl hwy.',
  },
};

export const engines: Part<'engines'> = {
  pit: {
    name: 'Pydew',
    'name:within': 'pydew',
    ...forms('y pydew', 'bydew'),
    gloss: 'Twll ag iddo farn ar bethau.',
    flavour:
      'Wedi’i gloddio gan y Coblynau mewn noson a’i orchuddio â dellt a phridd rhydd. Mae meidrolyn sy’n camu arno’n mynd i lawr hyd ei ganol, yn colli ei urddas a pheth gwaed, ac yn dringo allan yn arafach nag yr aeth i mewn. Dim ond unwaith y mae’r dellt yn twyllo pobl. Mae’r twll yn dal i fod yn dwll.',
    notes: [
      'Mae’n anafu ac yn arafu. Mae meidrolyn sydd wedi’i arafu’n dioddef {more}% yn fwy o bob ergyd.',
      'Mae clogfaen yn bwrw meidrolion i unrhyw bydew ymhellach ar ei daith, hyd yn oed un sydd wedi torri.',
      'Mae eich creaduriaid eich hun yn gwybod ble mae. Nid felly’r meidrolion.',
    ],
    figures: [['Ergyd', '{damage}'], ['Arafu', '{effect}s']],
    short: '{damage} o niwed, ac mae’n arafu am {effect}s.',
  },
  boulder: {
    name: 'Clogfaen',
    'name:within': 'clogfaen',
    ...forms('y clogfaen', 'glogfaen'),
    gloss: 'Carreg gron â rhywle i fynd.',
    flavour:
      'Wedi’i rolio i’w le ym mhen coridor syth a’i ddal gan letem y gŵyr y Coblynau sut i’w chicio. Pan ddaw meidrolyn i lawr y coridor mae’r lletem yn mynd, a’r garreg hefyd. Nid yw’n aros i neb. Nid yw’n troi corneli chwaith, sy’n werth ei gofio wrth osod coridorau.',
    notes: [
      'Mae arno angen rhediad syth o lawr; mae’n rholio hyd at {effect} o deils.',
      'Mae’n taro popeth meidrol ar ei lwybr unwaith. Mae eich creaduriaid yn camu o’r neilltu; nid felly’r meidrolion.',
      'Cloddiwch bydew bum neu chwe theilsen i lawr y rhediad, a bydd yn eu rhoi ynddo.',
    ],
    figures: [['Ergyd', '{damage}'], ['Cyrraedd', '{effect} teilsen']],
    short: '{damage} o niwed; mae’n rholio {effect} o deils i lawr coridor syth, ac yn bwrw meidrolion i bydew ar y ffordd.',
  },
  snare: {
    name: 'Magl haearn oer',
    'name:within': 'magl haearn oer',
    ...forms('y fagl haearn oer', 'fagl haearn oer'),
    gloss: 'Haearn, ac oer, ac yn aros.',
    flavour:
      'Ni all y Tylwyth Teg oddef haearn oer, ac ni all ffêr marchog chwaith, fel mae’n digwydd. Mae’r fagl yn dal tra cyfrir i chwech, ac yn y neuadd mae chwe eiliad yn amser hir i sefyll yn llonydd. Gosodwch hi lle gall y cŵn ei chyrraedd, ac fe wnân nhw’r gweddill. Peidiwch â’i gosod lle mae’r llysgennad yn cerdded.',
    notes: [
      'Mae’n dal un meidrolyn yn sownd. Mae meidrolyn sydd wedi’i ddal yn dioddef {more}% yn fwy o bob ergyd.',
      'Nid yw’n gwneud niwed ar ei phen ei hun. Mae am gael cwmni.',
      'Ni fydd y llysgennad yn maddau un.',
    ],
    figures: [['Dal', '{effect}s']],
    short: 'Mae’n dal un meidrolyn am {effect}s, ac yn digio’r Tylwyth Teg.',
  },
  bell: {
    name: 'Cloch gnul',
    'name:within': 'cloch gnul',
    ...forms('y gloch gnul', 'gloch gnul'),
    gloss: 'Mae’n canu. Fe wyddoch y gweddill.',
    flavour:
      'Wedi’i dwyn o gapel nad oedd yn ei defnyddio mwyach, a’i hongian ar gortyn ar draws y coridor ar uchder crimog. Mae meidrolyn sy’n baglu dros y cortyn yn canu ei gnul ei hun. Mae popeth yn y neuadd sydd â dannedd yn ei chlywed, yn codi o’r gwely, ac yn dod i weld pwy sydd wedi marw, neu ar fin gwneud.',
    notes: [
      'Mae’n deffro pob creadur o fewn {range} o deils ac yn dod ag ef ar redeg.',
      'I’r rhai sy’n marw y caiff ei chanu. Mae meidrolion o fewn {dread} o deils yn colli rhywfaint o’u plwc.',
      'Yn wahanol i’r corn, nid oes neb yn ei gwrthod: daw’r newynog a’r dig hefyd.',
    ],
    figures: [['Clywir', '{range} teilsen'], ['Canu', '{effect}s']],
    short: 'Mae’n deffro creaduriaid o fewn {range} o deils a’u galw ar redeg; mae meidrolion o fewn {dread} yn colli plwc.',
  },
  hoard: {
    name: 'Celc ffug',
    'name:within': 'celc ffug',
    ...forms('y celc ffug', 'gelc ffug'),
    gloss: 'Nid aur yw popeth melyn.',
    flavour:
      'Cawell, lliain, a deugain talp o blwm wedi’u peintio gan Goblyn â gwir ddawn at y gwaith. Bydd meidrolion a ddaeth i lawr y grisiau er mwyn gogoniant y peth yn cofio am neges pan welan nhw ef. Maen nhw’n llenwi eu dwy law. Mae’n cymryd tipyn iddyn nhw frathu un, a mwy na hynny i gytuno syniad pwy oedd hyn.',
    notes: [
      'Mae’n denu marchogion, arglwyddi a thaeogion sy’n mynd heibio o fewn {range} o deils, ac yn eu dal yno â’u dwylo’n llawn.',
      'Mae offeiriaid uwchlaw pethau o’r fath, ac mae dwylo’r cludwr yn llawn yn barod.',
      'Ni chaiff neb ei dwyllo ddwywaith. Rhowch ef ym mhen draw rhediad clogfaen.',
    ],
    figures: [['Gwelir', '{range} teilsen'], ['Dal', '{effect}s']],
    short: 'Mae’n denu marchogion, arglwyddi a thaeogion o fewn {range} o deils ac yn eu dal am {effect}s, unwaith yr un.',
  },
};

export const doors: Part<'doors'> = {
  oak: {
    name: 'Drws derw',
    'name:within': 'drws derw',
    ...forms('y drws derw', 'ddrws derw'),
    label: 'Derw',
    gloss: 'Mae’n agor i ffrindiau.',
    flavour:
      'Wedi’i osod mewn prynhawn gan Goblynau a fesurodd y bwlch drwy orwedd ynddo. Mae creaduriaid y neuadd yn deall tric y glicied. Nid yw’r meidrolion, ac nid ydynt erioed wedi rhoi cynnig arni; maen nhw’n mynd yn syth at y fwyell. Yr hyn a brynoch yw’r amser a gymer iddyn nhw, a’r sŵn.',
    notes: [
      'Mae’n mynd mewn bwlch un deilsen o led, â chraig ar y ddwy ochr.',
      'Mae meidrolion yn ei dorri oni bai bod ffordd fyrrach. Mae’n prynu ychydig eiliadau, ac maen nhw’n sefyll yn llonydd amdanyn nhw.',
      'Mae Coblynau’n ei drwsio am ychydig aur pan nad oes meidrolyn yn agos.',
    ],
    short: 'Cryfder {hp}. Bydd meidrolion yn ei dorri gan amlaf.',
  },
  iron: {
    name: 'Drws â rhwymau haearn',
    'name:within': 'drws â rhwymau haearn',
    ...forms('y drws â rhwymau haearn', 'ddrws â rhwymau haearn'),
    label: 'Haearn',
    gloss: 'Mae’n dadlau o blaid y coridor arall.',
    flavour:
      'Derw eto, o dan gymaint o haearn ag y gall y colfachau ei ddal. Mae meidrolyn yn edrych arno, yn edrych ar ei fwyell, ac yn meddwl am weddill y neuadd. Os oes ffordd arall, mae’n ei chymryd. Os nad oes ond craig, mae’n cymryd honno, yn araf, ac mae gennych goridor newydd lle nad oeddech am gael un.',
    notes: [
      'Mae meidrolion yn mynd heibio ar hyd coridor arall os oes un, felly ef sy’n dewis ble maen nhw’n cerdded.',
      'Heb ffordd arall, ac â chraig wrth ei ymyl, byddan nhw’n twnelu heibio, ac mae’r twll yn aros.',
      'Clowch ddrws â chlic arall, a bydd creaduriaid y neuadd yn stopio wrtho hefyd, i gyd ond yr Afanc. Ni fydd un sydd wedi’i gloi allan o’r Ddeorfa yn aros am byth.',
    ],
    short: 'Cryfder {hp}. Mae meidrolion yn mynd heibio iddo os gallan nhw, ar hyd coridor neu drwy graig.',
  },
};
