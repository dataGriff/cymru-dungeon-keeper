import type { Part } from '../words.ts';

/** Beth yw gwaith pob meidrolyn. */
export const roles: Part<'roles'> = {
  knight: 'Y rheng flaen: mae’n cerdded at y Galon ac yn ei tharo.',
  priest: 'Y meddyg: mae’n iacháu marchogion, ac yn ofni’r Afanc.',
  lord: 'Yr ornestwr: mae’n hela eich creadur cryfaf.',
  levy: 'Y dorf: niferus a gwan; mae’n torri pan fydd y cyntaf farw.',
  relic: 'Y distawrwydd: ni wnaiff dim ymladd yn ei ymyl. Lladdwch ef yn gyntaf.',
  robber: 'Y lleidr: mae’n mynd am y Trysorlys ac yn rhedeg â’r hyn a gymer.',
  sapper: 'Y mwynwr: yn syth drwy’r graig, gan dorri drysau a dyfeisiau.',
  harper: 'Y gân: mae’n sadio’r lleill, ac yn suo creaduriaid blinedig i gysgu.',
  amaethon: 'Yr herwr: mae’n dwyn un o’ch creaduriaid, os daw o hyd iddo ar ei ben ei hun.',
  gwydion: 'Y dewin: mae’n cuddio ymhlith rhithiau ohono’i hun. Chwiliwch am olion traed.',
  hafgan: 'Y brenin: mae un ergyd yn ei lorio, ac ail un yn ei wneud yn holliach.',
};

/** Wedi "nod:", yn y don nesaf. */
export const after: Part<'after'> = {
  knight: { text: 'y Galon' },
  priest: { text: 'y Galon' },
  lord: { text: 'eich creadur cryfaf' },
  levy: { text: 'y Galon' },
  relic: { text: 'y Galon' },
  robber: { text: 'y Trysorlys' },
  sapper: { text: 'eich drysau a’ch dyfeisiau, yna’r Galon' },
  harper: { text: 'cwsg eich creaduriaid' },
  amaethon: { text: 'un o’ch creaduriaid' },
  gwydion: { text: 'y Galon' },
  hafgan: { text: 'y Galon' },
};
