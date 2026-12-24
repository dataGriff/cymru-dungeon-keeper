import type { Part } from '../words.ts';

export const scene: Part<'scene'> = {
  next: 'Nesaf',
  skip: 'Hepgor (Esc)',
  goOn: 'I lawr â chi',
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
