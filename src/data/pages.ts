/** Where each section of the hall's manual starts. A page for each entry, so a new creature moves everything after it. */
import { BESTIARY_ORDER, MANUAL_FIRST_PAGE } from './bestiary';
import { DOOR_ORDER } from './doors';
import { ENGINE_ORDER } from './engines';

/** The two rooms with pages of their own come straight after the mortals. */
export const MANUAL_ROOMS_FIRST_PAGE = MANUAL_FIRST_PAGE + BESTIARY_ORDER.length;
/** Five pages for what comes between: rooms, wages, and the like. */
export const MANUAL_ENGINES_FIRST_PAGE = MANUAL_FIRST_PAGE + BESTIARY_ORDER.length + 5;
export const MANUAL_DOORS_FIRST_PAGE = MANUAL_ENGINES_FIRST_PAGE + ENGINE_ORDER.length;
export const MANUAL_MEANS_FIRST_PAGE = MANUAL_DOORS_FIRST_PAGE + DOOR_ORDER.length;
