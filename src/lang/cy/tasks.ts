import type { Part } from '../words.ts';

/** Pethau y gellir eu gofyn gan neuadd heblaw ei chadw. */
export const tasks: Part<'tasks'> = {
  heart: { by: 'n', '=100': 'Ni chaiff y Galon ei tharo o gwbl.', other: 'Mae’r Galon yn cadw {n} o’i 100.' },
  losses: { by: 'n', '=0': 'Ni chollir yr un o greaduriaid y neuadd.', other: 'Ni chollir mwy na {n} o greaduriaid y neuadd.' },
  hoard: 'Mae {n} aur wrth law ar y diwedd.',
  taken: { by: 'n', one: 'Delir un meidrolyn yn fyw.', two: 'Delir dau feidrolyn yn fyw.', few: 'Delir tri meidrolyn yn fyw.', other: 'Delir {n} o feidrolion yn fyw.' },
  called: { by: 'n', one: 'Gelwir un don yn gynnar.', two: 'Gelwir dwy don yn gynnar.', few: 'Gelwir tair ton yn gynnar.', other: 'Gelwir {n} o donnau yn gynnar.' },
  company: { by: 'n', one: 'Mae un math o greadur yn y neuadd ar unwaith.', two: 'Mae dau fath o greadur yn y neuadd ar unwaith.', few: 'Mae tri math o greadur yn y neuadd ar unwaith.', '=4': 'Mae pedwar math o greadur yn y neuadd ar unwaith.', other: 'Mae {n} math o greadur yn y neuadd ar unwaith.' },
  vault: 'Nid oes neb yn cael ei law i mewn i’r Trysorlys.',
  hounds: 'Y cŵn yn unig sy’n llorio Arglwydd Cantref.',
  terms: 'Masnachir â’r llysgennad, heb ei ddigio o gwbl.',
  bare: 'Ni chodir yr un ddyfais.',
  king: 'Lleddir Hafgan, ac nid yw’n codi.',
  shrine: 'Nid yw cludwr y greirfa byth yn cyrraedd y Galon.',
};

export const honours: Part<'honours'> = {
  lower: { title: 'Stiward y Neuadd Isaf', text: 'Chi yw Stiward y Neuadd Isaf. Mae wedi’i ysgrifennu ar y sgrin deitl.' },
  light: { text: 'Gellir cael golau’r Helfa ei hun mewn unrhyw neuadd. Mae o dan Thema, yn Gosodiadau.' },
  warden: { title: 'Ceidwad y Grisiau', text: 'Chi yw Ceidwad y Grisiau.' },
  pen: { title: 'Pen Annwn', text: 'Chi yw Pen Annwn. Dywedwyd hynny am un meidrolyn arall, a chafodd yntau flwyddyn ohoni.' },
};

/** Not asked for by any of the Welsh above, which counts for itself: "dwy don", "dau feidrolyn". */
export const numbers: Part<'numbers'> = {
  Word: { 0: 'Dim', 1: 'Un', 2: 'Dau', 3: 'Tri', 4: 'Pedwar', 5: 'Pump', 6: 'Chwech', 7: 'Saith', 8: 'Wyth', 9: 'Naw', 10: 'Deg' },
};
