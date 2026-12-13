/**
 * Asking one running lemonfiber for something, and listening to it.
 *
 * Everything the surface knows arrives through here, and everything here arrives
 * through the client package: transport, the envelope, the wire version and the
 * stream are its concerns, and a second implementation of any of them in this
 * repository would be a surface that had learned something on its own.
 */
import {
  DEFAULT_TIMEOUT_MS,
  address,
  Client,
  follow,
  isKind,
  malformed,
  parse,
  refusalIn,
  refused,
  TOKEN_HEADER,
  unreachable,
  type Arrival,
  type ByKind,
  type DocumentRead,
  type Fetching,
  type Kind,
  type Problem,
  type Reading,
  type ReadAnswer,
  type ReadQuery,
  type Sending,
} from "@lemonfiber/sdk-ts";
import type { Logged } from "../lib/wire";
import type { Authenticating } from "./webauthn";
import type { Subscribing } from "./webpush";

/**
 * Where the stream is served.
 *
 * Stated here because the client package exposes the path to follow but not the
 * path itself, and the address it is joined to comes from the same package.
 */
const STREAM = "/api/events";

/** Where the scrollback is served. */
const SCROLLBACK = "/api/logs";

/** What reaching one running lemonfiber takes. */
export interface Reaching {
  /** Where it is listening, as the page's own address. */
  readonly at: string;
  /** The key it printed when it started serving. */
  readonly token: string;
  readonly sending: Sending;
  readonly fetching: Fetching;
  /** This browser's authenticator, handed to the operator's console alone, where it has one. */
  readonly authenticating?: Authenticating | undefined;
  /** This browser's push manager, where it has one and the screen may subscribe it. */
  readonly subscribing?: Subscribing | undefined;
}

/** What a reader on the console is handed: where to ask, and what a refused key asks for. */
export interface Handing {
  /** Where to ask, as the console holds it now. */
  readonly reaching: () => Reaching;
  /** What a refusal of the key asks for. */
  readonly onrefused: () => void;
}

/** The client this run is reached through, or why none could be opened. */
export function opened(reaching: Reaching): Reading<Client> {
  const opening = Client.at({
    url: reaching.at,
    token: reaching.token,
    sending: reaching.sending,
  });
  return opening.ok
    ? { ok: true, value: opening.client }
    : { ok: false, problem: opening.problem };
}

/**
 * One read's answer, narrowed to the payload the kind it names carries.
 *
 * The read is named as the contract lists it, and the client package refuses an
 * answer of a kind the contract does not list for that read. A read listed with
 * more than one kind is narrowed further here, to the one this screen draws: the
 * generated types are what know which payload goes with which kind, and a
 * payload read under the wrong one is fields with changed meanings.
 *
 * A read that narrows by a question is given one, in the parameters the contract
 * lists for it. The client package builds the query, so a value carrying a space
 * or an ampersand is one parameter rather than two.
 */
export async function asked<
  N extends DocumentRead,
  K extends ReadAnswer<N>["kind"],
>(
  reaching: Reaching,
  read: N,
  kind: K,
  query?: ReadQuery[N],
): Promise<Reading<ByKind[K]["data"]>> {
  const client = opened(reaching);
  if (!client.ok) return client;

  const reading = await client.value.read(
    read,
    query === undefined ? undefined : { query },
  );
  if (!reading.ok) return { ok: false, problem: reading.problem };
  if (!isKind(reading.value, kind)) return { ok: false, problem: malformed() };

  return { ok: true, value: reading.value.data };
}

/** The stream, opened, or why it could not be. */
export type Watching =
  | { readonly ok: true; readonly arrivals: AsyncGenerator<Arrival> }
  | { readonly ok: false; readonly problem: Problem };

/**
 * Open the stream and hand back what arrives on it.
 *
 * The signal is what says the screen has been put away: following reopens a
 * broken stream a few times before it gives up, and a screen nobody is looking
 * at any more must not be one of the reasons it tries again.
 */
export function watching(reaching: Reaching, signal: AbortSignal): Watching {
  const where = address(reaching.at);
  if (!where.ok) return { ok: false, problem: where.problem };

  return {
    ok: true,
    arrivals: follow({
      url: `${where.base}${STREAM}`,
      token: reaching.token,
      fetching: reaching.fetching,
      signal,
    }),
  };
}

/** One thing the stream said under one kind, as against a break in it. */
export type Heard<K extends Kind> = Extract<Arrival, { kind: K }>;

/**
 * Whether an arrival carries the payload the kind it names carries.
 *
 * One stream carries every kind the server has anything to say about, so what
 * arrived has to be sorted before it is read: the generated types are what know
 * which payload goes with which kind, and a payload read under the wrong one is
 * fields with changed meanings. A break in the stream, and an event that could
 * not be read, carry no payload at all and are never one of these.
 */
export function carrying<K extends Kind>(
  arrival: Arrival,
  kind: K,
): arrival is Heard<K> {
  return (
    (arrival.at === "live" || arrival.at === "stale") && arrival.kind === kind
  );
}

/**
 * Whether an answer says the key this page is using is not the one expected.
 *
 * A run mints a key once, so a refusal is not something to retry — it is the
 * page holding a key from a run that has ended, and the only way out is to be
 * given the current one.
 */
export function turnedAway(...answers: readonly Reading<unknown>[]): boolean {
  return answers.some(
    (answer) => !answer.ok && answer.problem.kind === "refused",
  );
}

/**
 * Every line the services have said lately.
 *
 * The scrollback is the one read that is not one document. A stream has no last
 * element to close a document with, so lemonfiber answers it the way its own
 * machine-readable output does: one envelope per line. `Client.read` parses a
 * whole body as one document, so it reads one line and reads none of them and
 * two of them alike as malformed. The body is split here instead, and each line
 * is read through the package's own envelope, at the address it validated and
 * behind the key it carries.
 *
 * The scrollback only. Nothing is followed, and a line said after the answer is
 * a line the next asking carries.
 */
export async function scrollback(
  reaching: Reaching,
): Promise<Reading<readonly Logged[]>> {
  const where = address(reaching.at);
  if (!where.ok) return { ok: false, problem: where.problem };
  if (reaching.token.trim() === "") return { ok: false, problem: refused() };

  const body = await said(reaching, `${where.base}${SCROLLBACK}`);
  if (!body.ok) return { ok: false, problem: body.problem };

  return everyLine(body.value);
}

/**
 * The body one request came back with, or why it did not.
 */
async function said(reaching: Reaching, url: string): Promise<Reading<string>> {
  try {
    const answer = await reaching.sending(url, {
      method: "GET",
      redirect: "error",
      headers: { [TOKEN_HEADER]: reaching.token, Accept: "application/json" },
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });
    const body = await answer.text();
    if (answer.ok) return { ok: true, value: body };
    // The client package's own reading, rather than a second copy of it. The
    // scrollback is the one answer here that is not one document, so `read` can
    // not do this on the way past — which is the caller `refusalIn` is offered
    // for. Everything else this surface asks for is read through `Client`, and
    // gets the same reading without asking.
    return { ok: false, problem: refusalIn(answer.status, body) };
  } catch {
    return { ok: false, problem: unreachable() };
  }
}

/**
 * Each line of the body, read as its own envelope.
 *
 * A body carrying one thing this package cannot read is refused whole. Half a
 * scrollback drawn beside no account of what happened to the rest is a screen
 * claiming to show what a service said.
 */
function everyLine(body: string): Reading<readonly Logged[]> {
  const lines: Logged[] = [];

  for (const line of body.split("\n")) {
    if (line.trim() === "") continue;

    const envelope = parse(line);
    if (!envelope.ok) return { ok: false, problem: envelope.problem };
    if (!isKind(envelope.value, "log")) {
      return { ok: false, problem: malformed() };
    }

    lines.push(envelope.value.data);
  }

  return { ok: true, value: lines };
}
