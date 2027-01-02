/**
 * Being let in by a password or a code, for somebody who is not at the terminal.
 *
 * The per-run key answers one question — is this the machine's own operator —
 * and it answers it by having been printed on the terminal that started the
 * process. It is no use at all to somebody holding a phone, so there is a second
 * way in: a password, exchanged once for a session. What comes back travels in
 * the same header the per-run key does, so everything above here holds one thing
 * rather than two and every read is made the same way whichever way in was used.
 *
 * A member of a house whose accounts an outside service keeps has no password
 * the house knows, and signs in by a code that service approves instead.
 *
 * Both go to the door carrying no key. They are the endpoints this surface
 * reaches without one, since somebody holding a password or a code and nothing
 * else carries none by definition — which is why they are not made through
 * `./reached`, whose whole business is that the key travels by having been
 * written rather than by whoever wrote the request having remembered it.
 *
 * The status is read before the body is. `401` is the wrong pair and `403` is a
 * request this server will not answer at all, and the client package reads both
 * as the key being the wrong one — which is the right reading everywhere a key
 * is what was sent, and the wrong one here, where nothing was. So the pair is
 * read from the status alone and everything else is handed to the package, whose
 * business is what a status that is not a success means.
 *
 * A refusal says the pair was not recognised and does not say which half. Two
 * credentials open this door — the operator's own and a household member's, held
 * by the media server — and naming the one that failed would say which accounts
 * exist to whoever is guessing.
 *
 * Nothing is kept about when the session ends. The server refuses an expired
 * session exactly as it refuses a wrong one, and a page holding its own copy of
 * that moment would be a second opinion about who is admitted.
 */
import {
  DEFAULT_TIMEOUT_MS,
  address,
  isKind,
  malformed,
  parse,
  refusalIn,
  unreachable,
  type ByKind,
  type Problem,
  type Sending,
} from "@lemonfiber/sdk-ts";

/** Where a credential is exchanged for a session. */
const SESSION = "/api/session";

/** Where a code to sign in by is asked for, and finished. */
const SESSION_CODE = "/api/session/code";

/** The status a pair this run does not hold is answered with. */
const NOT_RECOGNISED = 401;

/** What reaching one running lemonfiber takes, before there is anything to carry. */
export interface Arriving {
  /** Where it is listening, as the page's own address. */
  readonly at: string;
  readonly sending: Sending;
}

/**
 * What somebody handed over at the door.
 *
 * The name is absent for the operator, whose password is lemonfiber's own. It is
 * present for a household member, whose account the media server holds — and the
 * two are told apart by lemonfiber rather than by this page, which is why one
 * form takes both and no setting chooses between them.
 */
export interface Offered {
  /** Who is signing in, where it is not the operator. */
  readonly name?: string | undefined;
  readonly password: string;
}

/** Let in, and what every request after this one carries. */
type Admitted = Extract<Arrived, { at: "admitted" }>;

/** Not let in, and why. */
type Declined = Extract<Arrived, { at: "declined" }>;

/** A code to sign in by, as lemonfiber answered it. */
export type SignInCode = ByKind["sign-in-code"]["data"];

/** What became of asking for a code, or asking whether it was approved. */
export type Coded =
  | Admitted
  | Declined
  /** The code waits on the member's approval. */
  | { readonly at: "waiting"; readonly code: SignInCode };

/** Asking for a code, or after the one waiting, handed to a screen so a story can answer it. */
export type SigningIn = (waiting?: string) => Promise<Coded>;

/** What became of one attempt at the door. */
export type Arrived =
  /**
   * Let in, and this is what every request after this one carries.
   *
   * The member is the household member the session is for, and absent for the
   * operator. It is lemonfiber's answer to who signed in, and what the page then
   * draws follows from it.
   */
  | {
      readonly at: "admitted";
      readonly token: string;
      readonly member: string | undefined;
    }
  /** No account here answers to that pair. */
  | { readonly at: "not-recognised" }
  /**
   * Not let in, and why. In lemonfiber's words, or in the client package's where
   * `unheard` says that no answer came or none that could be read.
   */
  | {
      readonly at: "declined";
      readonly said: string;
      readonly unheard?: true;
    };

/** Asking to be let in, handed to a screen so a story can answer it. */
export type Admitting = (offered: Offered) => Promise<Arrived>;

/** What one request at the door came back with, or why nothing did. */
type Answered =
  | { readonly at: "answered"; readonly status: number; readonly said: string }
  | Declined;

/** Nothing heard from lemonfiber, in the client package's words. */
function unheard(problem: Problem): Declined {
  return { at: "declined", said: problem.message, unheard: true };
}

/** What a status that is not a success says: lemonfiber's words, or none heard. */
function refused(status: number, body: string): Declined {
  const problem = refusalIn(status, body);
  return problem.kind === "unreachable" && problem.code === undefined
    ? unheard(problem)
    : { at: "declined", said: problem.message };
}

/** Post one body to the door, carrying no key. */
async function knocked(
  arriving: Arriving,
  path: string,
  body: unknown,
): Promise<Answered> {
  const where = address(arriving.at);
  if (!where.ok) return { at: "declined", said: where.problem.message };

  try {
    const answer = await arriving.sending(`${where.base}${path}`, {
      method: "POST",
      redirect: "error",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });
    return { at: "answered", status: answer.status, said: await answer.text() };
  } catch {
    return unheard(unreachable());
  }
}

/** The session a successful answer carries, or why it carries none. */
function admitted(said: string): Admitted | Declined {
  const read = parse(said);
  if (!read.ok) return unheard(read.problem);
  if (!isKind(read.value, "admission")) {
    return unheard(malformed());
  }
  const { token, member } = read.value.data;
  return { at: "admitted", token, member: member ?? undefined };
}

/**
 * Hand over a credential, and read what came back.
 */
export async function admitting(
  arriving: Arriving,
  offered: Offered,
): Promise<Arrived> {
  const given =
    offered.name === undefined
      ? { password: offered.password }
      : { name: offered.name, password: offered.password };

  const answer = await knocked(arriving, SESSION, given);
  if (answer.at === "declined") return answer;
  if (answer.status === NOT_RECOGNISED) return { at: "not-recognised" };
  if (answer.status < 200 || answer.status >= 300) {
    return refused(answer.status, answer.said);
  }
  return admitted(answer.said);
}

/**
 * Ask for a code to sign in by, or ask whether the one waiting was approved.
 *
 * Asked with nothing, the answer carries the code, where it is approved and
 * when it lapses. Asked with the handle it carried, the answer is the same
 * kind while the code waits, and a member's session once it was approved.
 * Every refusal, a lapsed or spent handle among them, is said in lemonfiber's
 * words, which is all a member is shown of it.
 */
export async function signingIn(
  arriving: Arriving,
  waiting?: string,
): Promise<Coded> {
  const answer = await knocked(
    arriving,
    SESSION_CODE,
    waiting === undefined ? {} : { waiting },
  );
  if (answer.at === "declined") return answer;
  if (answer.status < 200 || answer.status >= 300) {
    return refused(answer.status, answer.said);
  }
  const read = parse(answer.said);
  if (read.ok && isKind(read.value, "sign-in-code")) {
    return { at: "waiting", code: read.value.data };
  }
  return admitted(answer.said);
}
