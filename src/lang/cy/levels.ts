import type { Part } from '../words.ts';

/** Y neuaddau: yr hyn a ddywedir cyn pob un, ac wedyn. */
export const levels: Part<'levels'> = {
  cairn: {
    name: 'Y Garnedd',
    briefing:
      'Mae’r neuadd o dan y garnedd yn fach, yn sych, ac wedi’i chloddio gan stiwardiaid gwell na chi. Mae Arawn wedi marchogaeth allan gyda’r Helfa ac wedi gadael yr allweddi ar y Galon. Mae tair ton o feidrolion wedi clywed. Cloddiwch, codwch Ffau a Deorfa i’r cŵn, cadwch y Galon, a darllenwch y llawlyfr.',
    lesson: 'Cŵn yn gyntaf. Yna aur. Yna ci i’r coridor.',
    ending: {
      won: { title: 'Mae’r neuadd yn sefyll.', text: 'Mae’r drydedd don wedi torri ar y cŵn ac mae’r grisiau’n dawel. Rhyfel bach mewn neuadd fach oedd hwn, a chi piau’r ddau o hyd. Pan fydd Arawn yn anfon i ofyn, dywedwch fod y tanau ynghynn.' },
      lost: { title: 'Trawyd y Galon.', text: 'Neuadd fach o dan fryn bach oedd hi, ac mae ychydig ffermwyr a marchog wedi’i diffodd. Mae’r llawlyfr wedi gweld stiwardiaid gwell yn gwneud yn waeth ar eu noson gyntaf, ac mae’n ddigon caredig i beidio â dweud pwy.' },
    },
  },
  seam: {
    name: 'Y Wythïen',
    briefing:
      'Mae’r neuadd hon yn dlawd. Gweithiwyd y graig yma gan yr hen Goblynau, a thenau yw’r hyn sydd ar ôl, felly rhaid cario pob darn i gist cyn iddo fod yn eiddo i chi, ac mae’r meidrolion yn gwybod y ffordd at bentwr cystal â chi. Codwch y Trysorlys yn gynnar a chadwch ef ger y Galon. Daw Pwca amdano, sy’n fath o gompliment, a daw dyn â sach, nad yw’n un.',
    lesson: 'Dim ond mewn cist y mae aur yn aur, ac mae Pwca’n ei gyfrif hefyd.',
    ending: {
      won: { title: 'Pob darn wedi’i gyfrif.', text: 'Mae’r olaf ohonyn nhw wedi mynd, a chi piau’r hyn sydd yn y gist, heblaw’r hyn a gyfrifodd y Pwca iddo’i hun. Dywedodd yr hen Goblynau nad oedd dim ar ôl yma oedd yn werth ei gloddio. Dylai rhywun ddweud wrthyn nhw.' },
      lost: { title: 'Mae’r lampau’n diffodd.', text: 'Ni fu erioed lawer o aur yn y graig hon, a nawr nid oes neb i’w gloddio. Roedd y meidrolion wedi disgwyl mwy, ac wedi dweud hynny wrth ei gilydd yr holl ffordd i fyny’r grisiau.' },
    },
  },
  pool: {
    name: 'Y Pwll',
    briefing:
      'Mae dŵr wedi dod o hyd i’r neuadd: dau bwll du, digon oer i dynnu’r croen oddi ar law, ac mae rhywbeth wedi bod yn rhoi trefn ar ei gwynion ar waelod y dyfnaf. Cloddiwch at y dŵr a bydd yr Afanc yn eich ystyried chi; gosodwch drydedd deilsen o Bwll a bydd y Ceffyl Dŵr yn ystyried yr Afanc. Mae arglwydd y cantref uwchben wedi dod i holi am y sŵn, ac mae wedi cyflogi mwynwr nad yw’n hoff o goridorau. Ac mae rhywun wedi gweld dyn mawr â mwd ar ei esgidiau, yn gofyn pa fath o gŵn sydd gennych.',
    lesson: 'Bwystfilod y dŵr, a’u barn am ei gilydd.',
    ending: {
      won: { title: 'Mae’r dŵr yn llonydd.', text: 'Daeth arglwydd y cantref ynghylch y sŵn, ac nid oes sŵn mwyach. Mae beth bynnag sydd ar waelod y pwll dyfnaf wedi gofyn am gadw pethau felly.' },
      lost: { title: 'Mae’r dŵr yn ei chadw.', text: 'Daeth dur o hyd i’r Galon, ac mae’r pyllau wedi codi dros y llawr i orchuddio’r hyn sydd ar ôl. Mae’r Afanc yn cyfansoddi rhywbeth am y peth, ac nid yw ef ei hun yn dod allan ohono’n wael.' },
    },
  },
  court: {
    name: 'Llys y Tylwyth Teg',
    briefing:
      'Mae’r Tylwyth Teg wedi dechrau cymryd diddordeb, ac nid yw hynny byth am ddim. Daw eu llysgennad pryd bynnag y bydd y gist yn werth ymweliad, a bydd yn gwerthu swyn gwarchod ar y Porth i chi, neu fendith ar y neuadd, am brisiau y mae’n eu hystyried yn deg. Yn y cyfamser mae’r meidrolion wedi dod o hyd i sant, neu ran o un. Ni wnaiff dim o’ch eiddo chi ymladd yn ymyl y blwch y caiff ei gario ynddo. Mae telynor gyda nhw hefyd, ac mae cŵn blinedig yn hoff o gerddoriaeth. Lladdwch y cludwr yn gyntaf, o’r tu allan i’r cylch, gwnewch yn siŵr fod pawb wedi cysgu, a pheidiwch â gadael i’r Pwca fynd yn agos at y llysgennad.',
    lesson: 'Telerau â’r Tylwyth Teg; distawrwydd crair.',
    ending: {
      won: { title: 'Cadwyd at y telerau.', text: 'Mae’r blwch a’r delyn ill dau wedi tewi, ac nid oes gan y cantref arglwydd ar ôl am eleni. Barnodd y Tylwyth Teg i’r cyfan gael ei wneud yn dda iawn, a byddan nhw’n dweud hynny am byth, a dyna’r drafferth gyda nhw.' },
      lost: { title: 'Mae’r Llys yn codi.', text: 'Diffoddodd y Galon ar ganol pennill. Roedd y Tylwyth Teg wedi gadael beth amser ynghynt, yn ôl eu harfer, ac wedi mynd â’r tywydd braf gyda nhw.' },
    },
  },
  hunt: {
    name: 'Yr Helfa’n Dychwelyd',
    briefing:
      'Mae gair wedi dod i lawr y grisiau o flaen y meidrolion: mae Arawn yn marchogaeth adref, a’r Helfa gydag ef, a byddan nhw wrth y Porth ymhen ychydig llai na phum munud. Mae pob arglwydd â dig a phob offeiriad â chrair wedi clywed yr un peth, ac yn bwriadu cyrraedd y Galon yn gyntaf, ac felly hefyd yr unig frenin yn Annwn nad Arawn yw. Nid oes rhaid i chi ennill. Rhaid i chi ddal. Pan fydd y cyrn yn canu, ewch o ffordd y cŵn.',
    lesson: 'Daliwch hyd nes y daw’r cyrn.',
    ending: {
      won: { title: 'Mae Arawn gartref.', text: 'Mae’r cyrn yn peidio. Mae’r olaf o’r meidrolion yn rhywle i fyny’r grisiau a’r cŵn ar ei ôl, ac mae Arawn, arglwydd Annwn, yn dod i lawr â’r barrug yn dal arno ac yn edrych o gwmpas ei neuadd.' },
      lost: { title: 'Daeth adref i hyn.', text: 'Roedd y cyrn eisoes ar y ffordd pan ddiffoddodd y Galon. Mae wedi ei hailgynnau, ac nid yw wedi gofyn am yr allweddi. Fe ddaw’r meidrolion yn ôl, a chithau hefyd, mae’n debyg.' },
    },
  },
  sandbox: {
    name: 'Blwch tywod {seed}',
    briefing: 'Neuadd na chloddiodd neb o fwriad. Hedyn {seed}. Nid yw’r tonnau’n peidio. Gwelwch am ba hyd y gallwch ei chadw.',
    lesson: 'Chwarae rhydd.',
  },
  day: {
    name: 'Neuadd {day}',
    briefing: 'Neuadd na chloddiodd neb o fwriad. Yr un yw hi i bawb heddiw, a bydd wedi mynd yfory. Nid yw’r tonnau’n peidio. Gwelwch am ba hyd y gallwch ei chadw.',
    lesson: 'Chwarae rhydd.',
  },
  siege: { name: 'Y Gwarchae', briefing: 'Chwarae rhydd yn y Pwll. Dau Borth, arglwyddi, a’r cludwr.', lesson: 'Popeth ar unwaith.' },
};

export const schedules: Part<'schedules'> = { cairn: 'Y Garnedd', siege: 'Y Gwarchae' };
