/**
 * Tiny DOM helper so the UI modules stay readable without a framework.
 *
 * Words can be given as they are, or as a function that says them. Those are
 * said again when the language is changed; anything that is drawn afresh as
 * the hall goes on can do with a string.
 */
import { onLang } from '../lang/say';

export type Words = string | (() => string);
type Slot = 'text' | 'title' | 'label';

const spoken = new WeakMap<Node, Partial<Record<Slot, () => string>>>();
const write = (node: Node, slot: Slot, text: string): void => {
  if (slot === 'text') node.textContent = text;
  else if (slot === 'title') (node as HTMLElement).title = text;
  else (node as HTMLElement).setAttribute('aria-label', text);
};
/** Give a node its text, its title or its label, and, if it was a function that said them, say them again in another language. */
export function tell(node: Node, slot: Slot, words: Words): void {
  const kept = { ...spoken.get(node) };
  if (typeof words === 'function') kept[slot] = words;
  else delete kept[slot];
  spoken.set(node, kept);
  write(node, slot, typeof words === 'function' ? words() : words);
}
onLang(() => {
  // Only what is on the page: whatever is off it for good is let go.
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  const nodes: Node[] = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  for (const node of nodes) for (const [slot, words] of Object.entries(spoken.get(node) ?? {})) write(node, slot as Slot, words());
});

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: { className?: string; text?: Words; title?: Words; label?: Words } = {},
  children: (Node | Words)[] = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (attrs.className) node.className = attrs.className;
  // With children after it, the text is a node of its own, so that it can change without them.
  const all = attrs.text !== undefined && children.length > 0 ? [attrs.text, ...children] : children;
  if (attrs.text !== undefined && children.length === 0) tell(node, 'text', attrs.text);
  if (attrs.title) tell(node, 'title', attrs.title);
  if (attrs.label !== undefined) tell(node, 'label', attrs.label);
  for (const c of all) {
    if (typeof c !== 'function') node.append(c);
    else {
      const text = document.createTextNode('');
      tell(text, 'text', c);
      node.append(text);
    }
  }
  return node;
}
