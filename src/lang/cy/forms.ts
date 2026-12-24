/**
 * The forms a sentence can ask a name for:
 *
 *   {who}          Pwca
 *   {who:the}      y Pwca, and with a name of its own, Dai y Pwca
 *   {who:r}        the same after a vowel, with the space it needs: "mae{who:r}" is "mae’r Pwca" or "mae Dai y Pwca"
 *   {who:soft}     Bwca
 *   {who:called}   what comes after somebody's own name, where that is not the same as `the`
 */
export const forms = (the: string, soft: string, called = the): { 'name:the': string; 'name:r': string; 'name:soft': string; 'name:called': string } => ({
  'name:the': the,
  'name:r': /^yr? /.test(the) ? the.replace(/^yr? /, '’r ') : ` ${the}`,
  'name:soft': soft,
  'name:called': called,
});
