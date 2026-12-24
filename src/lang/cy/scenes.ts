import type { Part } from '../words.ts';

export const scene: Part<'scene'> = {
  next: 'Nesaf',
  skip: 'Hepgor (Esc)',
  goOn: 'I lawr â chi',
  account: 'Y cyfrif',
  back: 'Cau',
};

export const opening: Part<'opening'> = {
  label: 'Yr agoriad',
  hall: {
    line: 'O dan fryniau Dyfed mae gwlad arall, ac yn y wlad honno mae neuadd. Arawn yw’r brenin yno. Anaml y mae gartref.',
    shown: 'Neuadd garreg yng ngolau ffaglau. Mae’r Galon yn goch ar ei llwyfan, ac Arawn ar gefn ceffyl brithlwyd ymysg cŵn gwynion â chlustiau cochion.',
  },
  hunt: {
    line: 'Pan fydd y nosweithiau’n ymestyn mae’n marchogaeth allan gyda’r Helfa, ac yn mynd â phob ci sy’n gallu dal i fyny.', // "dal i fyny", or "cadw i fyny"?
    shown: 'Nos, a lleuad uwch y bryniau. Mae Arawn a’i gŵn yn carlamu ar hyd cefnen.',
  },
  keys: {
    line: 'Mae wedi gadael yr allweddi ar y Galon. Chi piau nhw nes iddo ddod adref. Doedd dim llawer o ddewis.',
    shown: 'Y Galon ar ei llwyfan, yn agos, a chylch o allweddi’n hongian drosti.',
  },
  quiet: {
    line: 'Mae neuadd heb ei brenin yn dawel iawn. Dyma’r math o dawelwch sy’n cario.', // Does quiet "carry" in Welsh?
    shown: 'Yr un neuadd heb neb ynddi. Mae’r ffaglau’n diffodd, a’r Galon yw’r unig olau.',
  },
  stair: {
    line: 'Mae rhywun i fyny’r bryn wedi ei glywed. Sŵn esgidiau ar y grisiau yw hwnna.',
    shown: 'Grisiau carreg hir, a golau dydd oer ar y brig. Mae marchog a thri arall yn dod i lawr.',
  },
};

export const map: Part<'map'> = {
  label: 'Y ffordd i lawr',
  halls: 'Y neuaddau',
  go: 'Paratoi',
  back: 'Yn ôl i’r map',
  way: {
    cairn: 'Mae’r drws o dan y drydedd garreg. Mae wedi bod o dan y drydedd garreg ers amser maith iawn.',
    seam: 'O dan y garnedd mae’r grisiau’n mynd yn eu blaen, ac yn culhau. Fesul llath y talwyd y Coblynau a’u torrodd.',
    pool: 'Mae’r grisiau nesaf yn wlyb o’r seithfed gris i lawr. Ni soniodd neb am hynny.',
    court: 'Heibio i’r dŵr mae cerddoriaeth, ac yn sydyn mae’r grisiau’n lân iawn. Nid yw hynny’n arwydd da.',
    hunt: 'Mae’r grisiau olaf yn ddigon llydan i geffylau. Fe’u torrwyd er mwyn i frenin ddod adref ar eu hyd.',
  },
};

export const home: Part<'home'> = {
  label: 'Arawn yn dod adref',
  horns: {
    line: 'Sŵn cyrn ar y grisiau yw hwnna, a’n cyrn ni ydyn nhw y tro hwn. Mae Arawn gartref, gyda phob ci a allai ddal i fyny.',
    shown: 'Mae’r neuadd dywyll yn llenwi â golau gwyn o’r grisiau. Mae cŵn yn rhedeg i mewn, yna Arawn ar ei geffyl, a’r ffaglau’n cynnau fesul un wrth iddo fynd heibio.',
  },
  heart: {
    well: 'Y Galon, yn agos, yn tywynnu, a’r cylch o allweddi’n dal i hongian drosti.',
    ill: 'Y Galon, yn agos, yn dal i dywynnu, ag ôl llafnau ar ei thraws a’r cylch o allweddi’n hongian drosti.',
  },
  came: 'Daeth {who:the} i lawr y grisiau olaf gyda chi, ac mae’n sefyll ychydig yn sythach.',
  fell: 'Mae Arawn yn holi wrth eu henwau am y rhai nad ydyn nhw yma: {names}. Rydych yn dweud wrtho. Mae’n cymryd ei amser dros bob un.',
  more: '{names}; a rhagor ({n})',
  hall: {
    came: 'Mae Arawn ar gefn ei geffyl yng ngolau’r ffaglau, a’r creaduriaid a ddaeth i lawr gyda chi yn rhes o’i flaen.',
    fell: 'Mae Arawn ar gefn ei geffyl yng ngolau’r ffaglau. Mae golau bach gwelw’n llosgi ar y llawr am bob creadur a syrthiodd.',
    both: 'Mae Arawn ar gefn ei geffyl yng ngolau’r ffaglau, a’r creaduriaid a ddaeth i lawr gyda chi yn rhes o’i flaen. Mae golau bach gwelw’n llosgi ar y llawr am bob un a syrthiodd.',
  },
  verdict: {
    still: 'Mae’r allweddi wedi mynd oddi ar y Galon. Mae’r cŵn yn gorwedd o gwmpas Arawn, a’ch llusern chi’n sefyll ar ei phen ei hun.',
    fair: 'Mae’r allweddi’n dal ar y Galon. Mae’r rhan fwyaf o’r cŵn yn gorwedd o gwmpas Arawn, ac un yn dod draw at eich llusern.',
    keeper: 'Mae’r allweddi’n dal ar y Galon. Mae’r cŵn yn codi oddi wrth Arawn ac yn dod draw at eich llusern.',
  },
};

export const dark: Part<'dark'> = {
  label: 'Arawn yn dod adref',
  horns: {
    line: 'Daw’r cyrn i lawr y grisiau, ychydig yn hwyr, i neuadd heb olau ynddi. Nid oes neb yn dweud dim. Na’r cŵn chwaith.',
    shown: 'Mae’r neuadd yn dywyll, a’r Galon yn llwyd. Daw golau gwyn i mewn o’r grisiau, gydag Arawn ar ei geffyl a’i gŵn yn cerdded y tu ôl iddo.',
  },
  again: {
    line: '“Mae hi wedi diffodd o’r blaen,” medd Arawn, a disgyn, ac anadlu arni. “Wedi diffodd yr oedd hi pan gefais i hi.” Mae’n hongian yr allweddi’n ôl lle’r oedden nhw.',
    shown: 'Y Galon, yn agos, yn llwyd ac yn oer. Daw golau coch i fyny ynddi, yn araf, nes ei bod yn tywynnu eto. Yna caiff y cylch o allweddi ei hongian drosti.',
  },
};
