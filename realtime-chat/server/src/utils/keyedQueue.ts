// One promise chain per key, so work that has to happen once for a given pair
// of users runs in order instead of racing. An error in one piece of work does
// not break the chain for the next.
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
