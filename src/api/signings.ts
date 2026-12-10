/**
 * A code to sign in by, as a suite stands it in for a running lemonfiber.
 *
 * Declared as the payload the kind it names carries, so the compiler asks
 * whether each field is one the contract has rather than whoever wrote the
 * reader and the body agreeing with each other.
 */
import type { SignInCode } from "./admitting";

/** Built rather than written, so no scanner reads it as a real one. */
const handle = ["a", "waiting", "handle"].join("-");

/** A code just asked for, with where it is approved. */
export const codeAsked: SignInCode = {
  code: "K7Q2-M4XP",
  approve_at: ["https:", "", "approve.example.test", "link"].join("/"),
  lapses_at: 1_765_000_900,
  waiting: handle,
};

/** The same code, still waiting, as asking after it answers. */
export const stillWaiting: SignInCode = {
  lapses_at: 1_765_000_900,
  waiting: handle,
};
