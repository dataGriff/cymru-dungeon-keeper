import type { Part } from '../words.ts';
import { forms } from './forms.ts';

/** Y creaduriaid a’r meidrolion. */
export const beasts: Part<'beasts'> = {
  coblyn: {
    name: 'Coblyn',
    ...forms('y Coblyn', 'Goblyn'),
    gloss: 'Y Coblynau, cnocwyr y gloddfa.',
    flavour:
      'Bach, gwydn a dig o hyd: y Coblyn yw tenant hynaf pob tywyllwch yng Nghymru. Byddai’r mwynwyr gynt yn eu clywed yn curo y tu ôl i’r wythïen, ac yn dilyn y sŵn at aur neu at ddistryw, yn ôl hwyl y Coblyn. Maen nhw’n cloddio’n ddiflino i stiward sy’n gadael llonydd iddyn nhw, a nhw yw’r unig greaduriaid yma a wnaiff gario aur heb ei bocedu.',
    notes: [
      'Mae’n cloddio unrhyw graig a farciwch. Mae gwythïen aur yn talu 25 y deilsen.',
      'Mae’n ffoi rhag arwyr yn hytrach nag ymladd. Ni ddaw un newydd drwy’r Hudborth oni bai bod llai na thri ar ôl.',
      'Nid yw’n defnyddio Ffau. Mae’n cysgu ar ei draed, yn y graig.',
    ],
  },
  // The name is of the pack. One of them is "un o Gŵn Annwn", and "Gelert o Gŵn Annwn".
  cwn: {
    name: 'Cŵn Annwn',
    ...forms('un o Gŵn Annwn', 'Gŵn Annwn', 'o Gŵn Annwn'),
    gloss: 'Helgwn Arawn.',
    flavour:
      'Yn wyn fel llaeth, a’u clustiau yr un lliw â chlwyf newydd, mae Cŵn Annwn yn rhedeg o flaen yr Helfa Wyllt, ac fe’u clywir cyn eu gweld. Mae eu cri’n tawelu wrth iddyn nhw nesáu, felly mae’r udo uchaf yn golygu diogelwch, a’r tawelwch yn golygu dannedd. Maen nhw’n ffyddlon yn y ffordd y mae’r tywydd yn ffyddlon: yn ddi-ffael, ac i neb yn arbennig.',
    notes: [
      'Mae’n cyrraedd pan fydd gennych Ffau o 4 teilsen a Deorfa o 2.',
      'Mae’n bwyta’n aml. Bydd ci sy’n llwgu yn gadael i ymuno â’r helfa, ac ni ddaw yn ôl.',
      'Mae’n rhuthro at y meidrolyn agosaf a wêl. Cadwch eich Ffau rhwng y Porth a’r Galon.',
    ],
  },
  pwca: {
    name: 'Pwca',
    ...forms('y Pwca', 'Bwca'),
    gloss: 'Ysbryd cyfnewidiol, drwg ei enw.',
    flavour:
      'Y Pwca yw pa ffurf bynnag sydd fwyaf anghyfleus i chi. Yn y neuadd mae’n cadw at ffurf rhywbeth tenau, hirfys, â dau lygad melyn fel lampau. Mae’n eu cau pan nad yw am gael ei weld, ac yna, yn syml, nid oes neb yn ei weld. Mae’n ymladd drwy fod yn rhywle arall, ac wedyn drwy fod yn union lle’r oedd y llafn eiliad ynghynt.',
    notes: [
      'Mae’n cyrraedd pan fydd gennych Ffau o 2 a Thrysorlys o 2.',
      'Cyflym a brau. O’i daro, mae’n cau ei lygaid, ac ni all yr un meidrolyn ddod o hyd iddo am ddwy eiliad a hanner. Wedyn rhaid iddo eu cadw ar agor am wyth.',
      'Mae’n dwyn darn o aur o’r Trysorlys bob hyn a hyn. Mae’r llawlyfr yn argymell nad ydych yn cyfrif.',
    ],
  },
  afanc: {
    name: 'Afanc',
    ...forms('yr Afanc', 'Afanc'),
    gloss: 'Bwystfil y llyn dwfn.',
    flavour:
      'Rhywbeth rhwng llostlydan, crocodeil a phenderfyniad gwael yw’r Afanc. Fe’i llusgwyd o Lyn Barfog gan ychen a’i gadwyno mewn pwll yn y mynyddoedd, ac yno y bu byth ers hynny yn rhoi trefn ar ei gwynion. Nid ymosod y mae, yn gymaint â chyrraedd. Awgrym yn unig yw drws clo ar ei ffordd.',
    notes: [
      'Mae’n cyrraedd pan fydd gennych Ffau o 9 teilsen, Trysorlys o 4, a 300 aur wrth law.',
      'Araf. Gosodwch ef ger y Galon a gadewch i’r meidrolion ddod ato.',
      'Mae’n bwyta wyth wy ar y tro, sy’n ddigon i wagio Deorfa fach. Codwch ddwy.',
    ],
  },
  gwyllgi: {
    name: 'Gwyllgi',
    ...forms('y Gwyllgi', 'Wyllgi'),
    gloss: 'Ci du y groesffordd.',
    flavour:
      'Lle mae dwy ffordd yn cwrdd mae ci, ac mae’r ci cymaint â llo, a’i lygaid yr un lliw â gefail. Nid hela y mae’r Gwyllgi; aros y mae. Mae teithwyr a’i cyfarfu yn sôn am dawelwch hir ac yna am ddim byd, oherwydd y rhai sy’n sôn amdano yw’r rhai y gadawodd iddyn nhw fynd heibio. Yn y neuadd mae’n dewis coridor ac yn mynd yn rhan ohono. Mae’n arafach na’r cŵn eraill i wylltio, ac yn llawer anoddach ei symud ar ôl iddo wneud.',
    notes: [
      'Mae’n cyrraedd pan fydd gennych Ffau o 6 a Thrysorlys o 3.',
      'Mae’n dal y ffordd: hanner pob ergyd a deimla wrth sefyll mewn coridor. Rhowch un iddo.',
      'Araf i wylltio. Ni fydd yn gadael ei le ar gyfer meidrolyn sydd fwy na phedair teilsen i ffwrdd.',
    ],
  },
  ceffyl: {
    name: 'Ceffyl Dŵr',
    ...forms('y Ceffyl Dŵr', 'Geffyl Dŵr'),
    gloss: 'Y ceffyl o’r dŵr nad yw’n geffyl.',
    flavour:
      'Daw i fyny o’r Pwll yn llwyd ac yn diferu, a gadael i chi gredu mai ceffyl yw hyd nes y byddwch ar ei gefn. Yna mae yn yr awyr, yna mae’n niwl, ac mae’r marchog yn rhywle arall yn llwyr. Yn y neuadd, mellten mewn coridor yw: mae’n taro unwaith, yn galed, ac wedi mynd cyn i’r llafn droi. Mae’n fodlon rhannu Pwll â’r Afanc, ond yn anfoesgar iawn.',
    notes: [
      'Mae’n cyrraedd pan fydd gennych Bwll o 3 a Ffau o 4.',
      'Mae’n rhuthro, yn taro ac yn cilio. Mae coridorau hir yn ei siwtio, ac felly hefyd ail Bwll.',
      'Nid yw’n hoffi’r Afanc. Dau Bwll, neu bydd un ohonyn nhw’n pwdu.',
    ],
  },
  teg: {
    name: 'Llysgennad y Tylwyth Teg',
    ...forms('Llysgennad y Tylwyth Teg', 'Lysgennad y Tylwyth Teg'),
    gloss: 'Cennad y Tylwyth Teg, â thelerau.',
    flavour:
      'Maen nhw’n dod pan fydd y gist yn ddigon llawn i fod yn ddiddorol, wedi’u gwisgo mewn cwrteisi mor gyflawn nes ei fod yn fath o arf. Nid yw’r llysgennad am gael dim, meddai, ac yna mae’n enwi pris. Mae ei aur yn aur go iawn, mae ei iacháu’n iacháu go iawn, ac mae ei swynion yn dal hyd yr union eiliad a addawodd. Peidiwch â’i daro. Peidiwch â gadael i’r Pwca fynd yn agos ato. Mae’n cadw rhestr, ac mae’r rhestr yn hir, ac mae’r Tylwyth Teg yn byw am amser maith iawn.',
    notes: [
      'Mae’n cyrraedd pan fydd 150 aur yn y gist, ac yn aros am ryw funud.',
      'Mae’n cyfnewid aur am iacháu neu am swyn gwarchod ar y Porth. Mae’r telerau ar y cerdyn yn y llawlyfr.',
      'Mae’n gadael yn ddig os caiff ei daro, neu os caiff rhywbeth ei godi o’i lawes. Cadwch y Pwca yn rhywle arall.',
    ],
  },
  knight: {
    name: 'Marchog Meidrol',
    ...forms('y Marchog Meidrol', 'Farchog Meidrol'),
    gloss: 'Arwr ymhlith dynion, arfog a sicr.',
    flavour:
      'Mae wedi clywed bod Arawn i ffwrdd, a bod y neuadd o dan y garnedd yn dal trysor, a Chalon a fydd, o’i tharo, yn rhoi terfyn ar aeaf hir ei bobl. Mae’r ddau si’n wir. Mae’n cyrraedd mewn dur da, â phluen goch, ac wyneb nad yw erioed wedi amau’r cynllun, ac fe gerdda drwy graig solet, yn araf, os yw’r stiward yn ddigon ffôl i beidio â rhoi ffordd arall iddo.',
    notes: [
      'Daw i mewn drwy’r Porth ym mhob ton. Mae’n cerdded at y Galon ac yn ei tharo.',
      'Mae’n twnelu drwy graig ar chwarter cyflymder. Mae coridor hir agored yn anrheg iddo; nid felly ddrysfa.',
      'Mae’n gollwng aur wrth farw, a bydd eich Coblynau’n ei gasglu.',
    ],
  },
  // A hedge-priest: unlicensed, and on the road. ?
  priest: {
    name: 'Offeiriad Crwydrol',
    ...forms('yr Offeiriad Crwydrol', 'Offeiriad Crwydrol'),
    gloss: 'Gŵr sanctaidd ar grwydr, â ffon yn llawn hoelion.',
    flavour:
      'Yn droednoeth, yn uchel ei gloch ac yn gwbl sicr, daw’r offeiriad crwydrol i lanhau’r neuadd a bendithio beth bynnag sydd ar ôl. Postyn ffens oedd ei ffon tan yn ddiweddar. Nid yw’n ymladdwr cryf, ond mae’n un dyfal, ac mae’n dal i gerdded tra bo eraill yn dal i benderfynu a ddylen nhw ofni.',
    notes: [
      'Gwan ar ei ben ei hun, peryglus mewn cwmni. Daw gyda’r ail don, a byth ar ei ben ei hun.',
      'Mae’n iacháu ychydig ar farchog gerllaw bob eiliad. Lladdwch yr offeiriad yn gyntaf.',
      'Mae ofn yr Afanc arno; nid aiff yn agos ato.',
    ],
  },
  lord: {
    name: 'Arglwydd Cantref',
    ...forms('yr Arglwydd Cantref', 'Arglwydd Cantref'),
    gloss: 'Arglwydd ar gant o drefi, wedi dod i gasglu.',
    flavour:
      'Mae’n dal cantref uwchben ac yn bwriadu dal un islaw. Mae’n araf, yn drwm, ac yn gyfarwydd â chael drysau wedi’u hagor iddo. Nid yw’r neuadd yn gwneud hynny, felly mae’n eu hagor â’i darian. Nid yw’n gwastraffu ei amser ar Goblynau. Mae’n cerdded yn syth at beth bynnag yn y neuadd sydd debycaf i gystadleuydd ac yn setlo’r mater yno, ac os yw creadur gorau’r neuadd yn cysgu, bydd yn aros yn gwrtais nes iddo ddeffro.',
    notes: [
      'Mae’n mynd am eich creadur cryfaf, nid am yr agosaf. Gadewch i’r cŵn ei wanhau yn gyntaf.',
      'Arfwisg drom, a chamau araf. Ar ei gyfer ef y gwnaed pydewau a maglau.',
      'Mae’n gollwng pwrs arglwydd: 60 aur. Mae’n werth y drafferth.',
    ],
  },
  // A levy is a farmhand called up to fight. A taeog was bound to the land, and to his lord. ?
  levy: {
    name: 'Taeog Meddw',
    ...forms('y Taeog Meddw', 'Daeog Meddw'),
    gloss: 'Gwas fferm â bilwg, a thri pheint o gwrw ynddo.',
    flavour:
      'Daeth yr arglwydd ag ugain ohonyn nhw, ac mae pedwar ar bymtheg yn dal i benderfynu. Maen nhw’n dod i lawr y grisiau dan ganu, am iddyn nhw gael clywed bod y neuadd yn wag, ac yn peidio â chanu ar yr un eiliad, fwy neu lai. Ar ei ben ei hun, nid yw taeog yn ddim. Mewn torf mae’n ddim wedi’i luosi, nes i’r cyntaf ohonyn nhw farw. Bryd hynny mae’r syms yn troi o chwith, ac mae’r dorf gyfan yn cofio bod ganddi fferm i fynd yn ôl iddi.',
    notes: [
      'Gwan, rhad a niferus. Prin yw’r tonnau nad ydynt yn dod â mwy nag un.',
      'Mae’n dychryn pan syrth y taeog cyntaf; mae’r lleill yn rhedeg am y Porth. Lladdwch un yn swnllyd.',
      'Mae’n gollwng chwe darn o aur a bilwg nad oes neb am ei gael.',
    ],
  },
  relic: {
    name: 'Cludwr Creirfa',
    ...forms('y Cludwr Creirfa', 'Gludwr Creirfa'),
    gloss: 'Asgwrn bys mewn blwch, a’r dyn sy’n ei gario.',
    flavour:
      'Arian yw’r blwch, ac asgwrn sant yw’r asgwrn, neu dyna a ddywedwyd wrth y dyn. Nid yw’n gwneud gwahaniaeth i’r neuadd a yw’n wir: yn ymyl y crair, ni all creaduriaid y neuadd yn eu byw frathu. Nid oes gan y cludwr arf, ac nid oes arno angen un. Mae’n cerdded at y Galon â’i lygaid ynghau, ac mae popeth a ddylai ei rwystro yn camu o’r neilltu ac yn gwylio.',
    notes: [
      'Ni wnaiff yr un creadur o fewn dwy deilsen a hanner iddo ymladd. Nid creadur yw dyfais.',
      'Os cyrhaedda’r Galon mae’n gweddïo yno am bymtheg eiliad, sy’n costio pymtheg iddi, ac yn mynd adref yn fodlon.',
      'Rhwystrwch ef â rhywbeth nad yw’n brathu: clogfaen, neu bydew ar ei ffordd. Mae’n cario 20 aur.',
    ],
  },
  robber: {
    name: 'Ysbeiliwr Beddau',
    ...forms('yr Ysbeiliwr Beddau', 'Ysbeiliwr Beddau'),
    gloss: 'Mae wedi gwneud hyn o’r blaen, i feddau gwell.',
    flavour:
      'Mae ganddo sach, pâr da o esgidiau, a dim cweryl â neb. Mae proffwydoliaeth yn ei ddiflasu. Busnes rhywun arall yw’r Galon; mae wedi gofyn ble mae’r gist, ac fe wrandawodd ar yr ateb. Tra bo’r marchogion yn arwrol yn y naill ben i’r neuadd mae ef yn y pen arall, yn cyfrif yn dawel, ac erbyn i’r gweiddi beidio mae hanner ffordd i fyny’r grisiau â’ch diwrnod cyflog dros ei ysgwydd.',
    notes: [
      'Mae’n mynd am y Trysorlys ac nid am y Galon. Mae’n cymryd hyd at 60 aur ac yn rhedeg am y Porth.',
      'Nid yw’n aros i ymladd. Lladdwch ef, a bydd popeth a gymerodd yn syrthio lle mae’n syrthio.',
      'Os nad oes dim yn y gist mae’n bodloni ar y Galon. Mae celc ffug yn ei dwyllo yntau hefyd.',
    ],
  },
  // Tyrchwr: one who burrows. It is also a mole-catcher. ?
  sapper: {
    name: 'Tyrchwr',
    ...forms('y Tyrchwr', 'Dyrchwr'),
    gloss: 'Mwynwr, wedi’i gyflogi fesul llathen.',
    flavour:
      'Dysgodd ei grefft yn y mwynfeydd plwm, lle’r oedd y to hefyd yn ceisio ei ladd, ac nid yw’n gweld pam y dylai ddefnyddio eich coridor chi. Mae’n rhoi ei glust ar y graig, yn nodio, ac yn mynd drwyddi ar gyflymder cerdded. Mae wedi datgymalu dyfeisiau gwell na’ch rhai chi, a bydd yn gwneud eich rhai chi ar y ffordd, dan chwibanu. Mae’r Coblynau’n ei wylio â rhywbeth tebyg iawn i hiraeth.',
    notes: [
      'Mae’n cerdded drwy graig mor gyflym â thros lawr, yn syth am y Galon. Mae’n gadael twnnel, a bydd y lleill yn ei ddefnyddio.',
      'Mae’n mynd o’i ffordd i dorri unrhyw ddrws neu ddyfais o fewn tair teilsen. Rhaid ailosod dyfais sydd wedi torri.',
      'Ymladdwr gwael yw, â’i gefn wedi’i droi. Cadwch rywbeth wrth y Galon.',
    ],
  },
  harper: {
    name: 'Telynor',
    ...forms('y Telynor', 'Delynor'),
    gloss: 'Tair cainc: un i wylo, un i chwerthin, un i gysgu.',
    flavour:
      'Mae pob arglwydd yn cadw telynor, ac mae’r rhan fwyaf ohonyn nhw’n edifar. Mae hwn yn un da. Mae’n canu’r dynion i lawr y grisiau, ac maen nhw’n anghofio bod ofn arnyn nhw, ac mae’n canu’r cŵn i lawr ar eu pawennau, y naill ar ôl y llall, a’u llygaid yn dal ar agor. Nid yw’n cario arf. Mae wedi sylwi nad oes neb a’i clywodd hyd y diwedd wedi codi’r mater erioed.',
    notes: [
      'Nid oes yr un meidrolyn o fewn pedair teilsen iddo yn colli ei blwc, ac mae’r un sydd wedi’i golli yn dod o hyd iddo eto.',
      'Mae eich creaduriaid o fewn pedair teilsen yn syrthio i gysgu os ydyn nhw’n flinedig. Nid yw un sydd wedi cael ei gyntun yn ei glywed; mae ergyd yn deffro un nad yw wedi’i gael.',
      'Mae’n cadw at gefn y dorf. Ar ei ben ei hun, mae’n mynd adref.',
    ],
  },
  amaethon: {
    name: 'Amaethon fab Dôn',
    ...forms('Amaethon fab Dôn', 'Amaethon fab Dôn'),
    gloss: 'Yr aradwr, sydd wedi bod yma o’r blaen.',
    flavour:
      'Mae ganddo freichiau fel pyst giât a llygad am anifail da. Daeth i Annwn unwaith a mynd adref â charw, ci ac aderyn nad oedden nhw’n eiddo iddo, a bu rhyfel o’r herwydd, ac fe ddywed wrthych ei bod yn werth y cyfan er mwyn y ci. Nid oes ganddo ddiddordeb yn y Galon. Mae’n cerdded ar hyd y rhes fel petai’n ddiwrnod marchnad, yn aros wrth yr un y mae’n ei hoffi, a’i gael dan ei gesail cyn iddo benderfynu a yw am frathu.',
    notes: [
      'Mae yma am un o’ch creaduriaid, a chŵn yn gyntaf. Mae’n ei roi dan ei gesail ac yn rhedeg am y Porth.',
      'Dim ond un sydd ar ei ben ei hun a gymer, heb yr un o’i gymdeithion o fewn dwy deilsen. Cadwch nhw gyda’i gilydd: fe wna corn y tro.',
      'Nid yw byth yn taro ergyd. Lladdwch ef cyn y Porth ac mae’n gollwng yr hyn a gymerodd, yn ddianaf.',
    ],
    source:
      'Mae nodiadau’r Arglwyddes Charlotte Guest i’r Mabinogion yn rhoi iwrch gwyn a chenau, a ddygwyd o Annwn gan Amathaon ab Don, yn achos Cad Goddau. Mewn Triawd ceir gast, ewig a chornchwiglen. Ein syniad ni yw y deuai’n ôl am ragor, a bodloni ar Bwca.',
  },
  gwydion: {
    name: 'Gwydion fab Dôn',
    ...forms('Gwydion fab Dôn', 'Gwydion fab Dôn'),
    gloss: 'Y cyfarwydd gorau yn y byd, a gwelwch i ble mae hynny’n arwain.',
    flavour:
      'Prynodd genfaint o foch unwaith â cheffylau a milgwn a oedd yn gaws llyffant y bore hwnnw, ac a oedd yn gaws llyffant eto erbyn y bore wedyn. O Annwn y daeth y moch, felly mae’n teimlo ei fod yn adnabod y lle. Fe welwch bedwar anifail gwych ar y ffordd, â ffrwynau aur. Bydd eich cŵn yn eu gweld hefyd. Nid yw tri ohonyn nhw yno, a’r pedwerydd yw Gwydion, yn cerdded yn dawel at y Galon tra bo pawb yn brathu’r awyr.',
    notes: [
      'Nid yw tri o’r pedwar yno. Yr un go iawn yw’r un sy’n gadael olion traed.',
      'Trewch yr un go iawn ac mae’r lleill yn diffodd. Ymhen pymtheg eiliad mae’n gwneud hynny eto.',
      'Mae ar greadur angen tair ergyd i weld drwy rith. Nid yw rhithiau’n gwneud niwed, ac nid ydynt yn twyllo’r un ddyfais.',
    ],
    source:
      'Yn y Bedwaredd Gainc mae’n llunio deuddeg ceffyl a deuddeg milgi, a thariannau euraid o gaws llyffant, ac yn eu cyfnewid â Phryderi am ei foch, gan wybod na fyddan nhw’n para ond am ddiwrnod. Rhodd gan Arawn oedd y moch. I dwyllo dyn y defnyddiodd y tric, ac nid i guddio ynddo, a ni biau’r olion traed.',
  },
  hafgan: {
    name: 'Hafgan',
    ...forms('Hafgan', 'Hafgan'),
    gloss: 'Brenin arall Annwn.',
    flavour:
      'Mae ef ac Arawn wedi bod yn rhyfela bob blwyddyn ers cyn bod blynyddoedd, ac mae wedi clywed bod y tŷ’n wag. Bydd un ergyd yn ei roi ar lawr. Bydd yn edrych i fyny ar bwy bynnag a’i trawodd ac yn gofyn, yn rhesymol iawn, am gael ei orffen. Dyna’r unig dric sydd ganddo, ac mae wedi gweithio ar bawb ond un. Gadewch ef. Trowch eich cefn. Dyma’r peth anoddaf a ofynnwch chi byth i gi.',
    notes: [
      'Pan syrth, gadewch lonydd iddo am chwe eiliad ac mae’n marw. Trewch ef eto ac mae’n codi’n holliach.',
      'Mae pwy bynnag a’i trawodd i lawr yn gwybod yn well. Nid yw’r lleill, felly symudwch nhw: codwch nhw, neu gosodwch y corn yn rhywle arall.',
      'Nid yw creadur a’i cododd unwaith yn gwneud hynny ddwywaith. Dyna’r ffordd araf o ddysgu.',
    ],
    source:
      'Yn y Gainc Gyntaf mae Arawn yn rhybuddio Pwyll i daro ei elyn unwaith a dim mwy, oherwydd ar ôl ail ergyd mae’n ymladd drannoeth cystal ag erioed. Mae Pwyll yn taro, gofynnir iddo orffen ei waith, ac ni wna. Gornest rhwng dau ddyn sydd yno, ac mae’r gwella’n cymryd noson. Yma mae’n gynt, ac mae’n dod i’r tŷ.',
  },
};

/** Yr hyn y mae’r llysgennad yn ei werthu. */
export const trades: Part<'trades'> = {
  heal: { label: 'Bendith ar y neuadd', text: 'Caiff pob creadur yn y neuadd ei wneud yn holliach. 40 aur.' },
  ward: { label: 'Swyn gwarchod ar y Porth', text: 'Nid oes yr un meidrolyn yn mynd drwy’r Porth am ddeg eiliad ar hugain. 60 aur.' },
};

export const footnote =
  'O’r llawlyfr. Cadwch y dudalen hon ar agor wrth chwarae; nid yw’r neuadd yn maddau i stiward na all wahaniaethu rhwng ci Annwn a chi o ddyn.';
