import type { en } from './en.ts';
import type { Message } from './say.ts';

type Deep<T> = T extends string | { by: string }
  ? Message
  : T extends readonly unknown[]
    ? { readonly [K in keyof T]: Deep<T[K]> }
    : { readonly [K in keyof T]?: Deep<T[K]> } & { readonly [form: `${string}:${string}`]: Message };
/** Another language's words: the same keys as the English, any of them left out, and as many forms of a word as it needs. */
export type Words = Deep<typeof en>;
/** One part of it, for a file that has only that. */
export type Part<K extends keyof typeof en> = Deep<(typeof en)[K]>;
