/** Whether a line may be offered to be copied and run. */

/**
 * What a line has to run: lemonfiber itself, the end of one scheduled run by
 * its container's id, or the stack without lemonfiber.
 */
export type Runs = "own" | "stop" | "stack";

/** The shape of each, whole. */
const SHAPE: Readonly<Record<Runs, RegExp>> = {
  own: /^lemonfiber [A-Za-z0-9 ._/:-]+$/u,
  stop: /^docker stop [0-9a-f]{12,64}$/u,
  stack:
    /^docker compose --project-name [a-z0-9_-]+ --project-directory (\/[A-Za-z0-9._/-]+) --file \1\/compose\.generated\.yml --file \1\/compose\.labels\.yml(?: --profile [a-z0-9_-]+)+ up --detach --no-recreate(?: --pull never)?$/u,
};

/** Whether `line` may be offered to be copied and run as what `runs` names. */
export function isCopyable(line: string, runs: Runs = "own"): boolean {
  return SHAPE[runs].test(line);
}
