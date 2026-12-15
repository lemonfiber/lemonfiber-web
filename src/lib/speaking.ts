/**
 * When a member's page says it is in use: as it opens, each time it is shown
 * again, and a day after it last said so while it stays open.
 *
 * The page says it and its worker never does, so the grant to play a browser
 * plays on holds while the page is used and lapses once it is not.
 */
import { A_DAY, A_SECOND } from "./instant";

/** How long an open page goes before it says it is in use again, in milliseconds. */
export const SPEAKING_EVERY = A_DAY * A_SECOND;

/**
 * Say the page is in use now, each time it is shown again, and a day after
 * each time it said so while it stays open. Answers what stops it.
 */
export function speaking(
  say: () => void,
  every: number = SPEAKING_EVERY,
): () => void {
  let next: ReturnType<typeof globalThis.setTimeout> | undefined;
  const spoke = (): void => {
    globalThis.clearTimeout(next);
    say();
    next = globalThis.setTimeout(spoke, every);
  };
  const shown = (): void => {
    if (document.visibilityState === "visible") spoke();
  };

  spoke();
  document.addEventListener("visibilitychange", shown);
  return () => {
    globalThis.clearTimeout(next);
    document.removeEventListener("visibilitychange", shown);
  };
}
