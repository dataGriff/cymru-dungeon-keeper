import type { Part } from '../words.ts';

/** Yr hyn y mae’r stiward yn ei wneud ei hun, a’r hyn a wneir â charcharorion. */
export const means: Part<'means'> = {
  hand: {
    name: 'Y Llaw',
    label: 'Llaw',
    gloss: 'Eich un chi. Gadawodd Arawn hi i chi ei defnyddio.',
    flavour:
      'Caiff stiward godi unrhyw beth sy’n cysgu o dan y to hwn, o’i wely, o’i ginio neu o ganol ymladd, a’i roi i lawr lle mae ei angen. Nid oes neb yn mwynhau hynny. Maen nhw’n cyrraedd â’u clustiau’n canu ac yn sefyllian am eiliad gan geisio cofio pa ffordd roedden nhw’n wynebu, a gall meidrolyn cyflym fanteisio ar hynny.',
    notes: [
      'Mae’n dal tri. Yr un olaf a godwyd yw’r cyntaf i’w osod i lawr; mae de-glicio yn eu gosod i gyd gyda’i gilydd.',
      'Dim ond ar lawr neu ystafell y gall y neuadd gerdded iddi, a byth o fewn dwy deilsen i feidrolyn.',
      'Nid yw creadur yn y llaw yn bwyta, yn gwella nac yn codi cyflog, ac ni ellir ei daro. O’i osod i lawr, mae’n syfrdan am eiliad, ac ni fydd yn gadael i neb ei godi eto am bedair.',
    ],
    figures: [['Dal', '3'], ['Syfrdan', '{daze}s'], ['Eto', '{settle}s'], ['Cost', 'Dim']],
    short: 'Codwch greadur, hyd yn oed o ganol ymladd, a’i osod i lawr. Mae’n dal tri. Nid o fewn dwy deilsen i feidrolyn.',
  },
  horn: {
    name: 'Y Corn',
    label: 'Corn',
    gloss: 'Un nodyn hir, ac mae popeth â dannedd yn codi ei ben.',
    flavour:
      'Nid corn Arawn yw hwn; aeth ef â hwnnw. Hwn yw’r un oedd yn hongian y tu ôl iddo, ac mae’r cŵn yn ddigon cwrtais i beidio â dweud. Gosodwch ef yn y llawr ac mae’n dal i ganu ar ei ben ei hun, a bydd yr hyn sy’n ei glywed yn dod i sefyll yn ei ymyl ac yn ymladd yno, ac yn unman arall, nes i chi ei godi eto. Mae rhwymau arian amdano, ac mae’r arian yn treulio.',
    notes: [
      '{cost} aur am bob {seconds} eiliad y mae’n sefyll. Codwch ef pan fydd y grisiau’n dawel.',
      'Ni fydd creadur ar ei ffordd at y corn yn aros i ymladd. Mae hynny’n ei wneud yn ffordd allan yn ogystal â ffordd i mewn.',
      'Bydd y Gwyllgi’n sefyll mewn coridor os oes un yn agos. Daw’r Pwca pan fydd yn barod. Mae’r newynog yn bwyta’n gyntaf, ac nid yw’r dig yn dod o gwbl.',
    ],
    figures: [['Cost', '{cost} aur / {seconds}s'], ['Dal', '{hold} teilsen']],
    short: 'Mae creaduriaid yn ymgasglu ato ac yn ymladd yno’n unig. {cost} aur bob {seconds} eiliad.',
  },
  mend: {
    name: 'Iachâd',
    label: 'Iacháu',
    gloss: 'Gwella. I’w ddweud yn dawel, yn agos at y glust.',
    flavour:
      'Y gair cyntaf yr ymddiriedir ynddo i unrhyw stiward, oherwydd mae’n anodd gwneud drwg ag ef. Mae’r clwyf yn cau o’r tu mewn, sy’n beth rhyfedd i’w wylio, ac mae’r creadur yn edrych arnoch fel petai chi oedd wedi’i agor.',
    notes: ['Mae’n rhoi traean o’i nerth llawn yn ôl i un creadur, wrth ymladd neu beidio.', 'Dywedwch ef yn ymyl torf ac mae’n dod o hyd i’r un sydd wedi’i anafu waethaf.'],
    figures: [['Awen', '{cost}'], ['Gorffwys', '{cooldown}s'], ['Gwella', 'Traean']],
    short: 'Mae un creadur yn cael traean o’i nerth yn ôl.',
  },
  dark: {
    name: 'Tywyllwch',
    label: 'Tywyllu',
    gloss: 'Tywyllwch. Mae ffaglau’n ei gymryd yn bersonol.',
    flavour:
      'Mae pob golau y mae’r meidrolion yn ei gario yn diffodd ar unwaith, a phob golau y bu’r neuadd yn ei ddangos iddyn nhw o ran cwrteisi. Dynion dewr ydyn nhw, at ei gilydd, ond dewr oedden nhw ym mhen y grisiau, lle gallen nhw weld eu traed eu hunain.',
    notes: [
      'Mae’n ysgwyd pob meidrolyn o fewn {radius} o deils ar unwaith, ac yn dal i ysgwyd y rhai sy’n aros ynddo am {seconds} eiliad.',
      'Torri plwc y mae, nid esgyrn. Defnyddiwch ef pan fydd eu cyfeillion eisoes wedi dechrau syrthio.',
      'Mae’r Galon yn cadw ei golau ei hun.',
    ],
    figures: [['Awen', '{cost}'], ['Gorffwys', '{cooldown}s'], ['Cyrraedd', '{radius} teilsen'], ['Para', '{seconds}s']],
    short: 'Mae’n diffodd y goleuadau o gwmpas meidrolion o fewn {radius} o deils ac yn ysgwyd eu plwc.',
  },
  haste: {
    name: 'Brys',
    label: 'Brysio',
    gloss: 'Hastiwch. Mae’r Coblynau’n gwybod y gair, ac yn ei gasáu.',
    flavour:
      'Nid oes ffurf gwrtais arno. Mae pob Coblyn yn y neuadd yn ei glywed ar unwaith, yn dweud rhywbeth yn yr hen iaith am fam y stiward, ac yna’n cloddio, yn cario ac yn adeiladu fel petai’r to ar fin dod i lawr, ac yn eu profiad nhw mae hynny’n wir gan amlaf.',
    notes: ['Mae Coblynau’n cerdded, yn cloddio ac yn adeiladu ddwywaith mor gyflym am {seconds} eiliad.', 'Nid oes angen ei anelu. Maen nhw hefyd yn rhedeg i ffwrdd ddwywaith mor gyflym.'],
    figures: [['Awen', '{cost}'], ['Gorffwys', '{cooldown}s'], ['Para', '{seconds}s']],
    short: 'Mae Coblynau’n gweithio ddwywaith mor gyflym am {seconds} eiliad.',
  },
  fall: {
    name: 'Cwymp',
    label: 'Cwympo',
    gloss: 'Cwymp creigiau. Safwch yn rhywle arall.',
    flavour:
      'Mae’r to wedi bod yn ysu am wneud hyn ers blynyddoedd. Daw un deilsen ohono i lawr a bod yn wal eto, mor solet â’r diwrnod cyn i’r Coblynau gael gafael arni. Bydd meidrolion yn cloddio drwodd yn eu hamser eu hunain, neu’n mynd heibio ar hyd ffordd sy’n well gennych chi. Bydd y Coblynau am wybod a ydych yn disgwyl iddyn nhw ei chloddio i gyd allan eto.',
    notes: [
      'Mae’n troi un deilsen o lawr agored yn ôl yn graig. Cloddiwch hi allan eto pryd bynnag y mynnwch.',
      'Ni wnaiff syrthio ar ddim: na chreadur, na meidrolyn, nac ystafell, na dyfais, nac aur, na’r corn.',
      'Mae meidrolion yn twnelu ar chwarter cyflymder, ac yn pwyso’r cloddio yn erbyn y cerdded.',
    ],
    figures: [['Awen', '{cost}'], ['Gorffwys', '{cooldown}s'], ['Maint', '1 deilsen']],
    short: 'Mae un deilsen wag o lawr yn troi’n graig eto.',
  },
};

export const plans: Part<'plans'> = {
  ransom: { label: 'Pridwerthu', doing: 'Mae’r arian ar ei ffordd', text: 'Mae ei deulu’n talu ymhen hanner munud, ac mae’n mynd adref.' },
  question: { label: 'Holi', doing: 'Yn siarad', text: 'Mae’n dweud wrthych beth sydd yn y ddwy don ar ôl y nesaf. Mae’n aros.' },
  persuade: { label: 'Perswadio', doing: 'Yn dod i weld y peth', text: 'Mae’n dod i weld y peth, ac yn ymladd dros y neuadd. Bydd am gael gwely, cyflog a’i ginio.' },
};
