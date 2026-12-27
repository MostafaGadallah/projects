// One promise chain per key. Two staff scanning the same ticket at the same
// moment otherwise open two interactive transactions on the same SQLite
// database and wait on each other until Prisma times them out (P1008).
const chains = new Map<string, Promise<unknown>>();

export const runInQueue = <T>(key: string, work: () => Promise<T>): Promise<T> => {
  const previous = chains.get(key) ?? Promise.resolve();
  const run = previous.then(work, work);
  chains.set(
    key,
    run.then(
      () => undefined,
      () => undefined
    )
  );
  return run;
};
