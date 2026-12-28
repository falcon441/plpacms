export const MAX_WORDS = 100;

export const countWords = (text: string) => text.match(/\S+/g)?.length ?? 0;

/** Cuts off whatever comes after the last word allowed, so typing or pasting cannot go past it. */
export const limitWords = (text: string) =>
  countWords(text) <= MAX_WORDS ? text : new RegExp(`^\\s*(?:\\S+\\s+){${MAX_WORDS - 1}}\\S+`).exec(text)![0];
