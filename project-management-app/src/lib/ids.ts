let counter = 0;

/**
 * A new id for a record the mock services keep in local storage.
 *
 * Date.now() on its own repeats: two records created in the same millisecond
 * (a double submit, or a script that creates several in a row) got one id, and
 * then updating or deleting one of them hit the other as well. The counter
 * keeps ids distinct inside a session; the timestamp keeps them distinct
 * across reloads, when the counter starts again at zero.
 */
export const createId = (prefix: string): string => {
  counter += 1;
  return `${prefix}-${Date.now()}-${counter}`;
};
