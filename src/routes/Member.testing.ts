/**
 * What the household view's suites open it with: the session a member signed
 * in with, the address it is served at, and the view opened over a transport.
 */
import { render } from "@testing-library/svelte";
import type { Fetching, Sending } from "@lemonfiber/sdk-ts";
import { vi } from "vitest";
import { enveloped, replying } from "../api/bodies";
import { kitsDoor, kitsTelling } from "../api/hearings";
import Member from "./Member.svelte";
import { arrival, kitsId, kitsNothingPartWay, kitsShelf, yours } from "./mine";
import type { Subscribing } from "../api/webpush";

/** Built rather than written, so no scanner reads it as a real one. */
export const session = ["a", "session", "secret"].join("-");
export const here = "http://127.0.0.1:7777";

/** What lemonfiber says to a session that no longer stands. */
export const nobody =
  "This request carried no token or session this run admits.";

/** One reply, or a request that never arrives. */
export type Said = { status: number; body: string } | "nothing";

/** One reply lemonfiber gives. */
export type Replied = Exclude<Said, "nothing">;

export const ok = (body: string): Replied => ({ status: 200, body });

/** One request as the transport was handed it. */
export interface Sent {
  readonly url: URL;
  readonly method: string;
  readonly body: Record<string, unknown> | undefined;
}

/** A transport answering each request with whatever `say` says of it now. */
export function answering(say: (sent: Sent) => Said | Promise<Said>): {
  sending: Sending;
  sent: Sent[];
} {
  const sent: Sent[] = [];
  const sending: Sending = vi.fn(
    async (url: string, init: { method: string; body?: string }) => {
      const one: Sent = {
        url: new URL(url),
        method: init.method,
        body:
          init.body === undefined
            ? undefined
            : (JSON.parse(init.body) as Record<string, unknown>),
      };
      sent.push(one);
      const said = await say(one);
      if (said === "nothing") throw new Error("the connection closed");
      return replying(said.status, said.body);
    },
  );
  return { sending, sent };
}

/** Kit's reads answered, each path in `beside` with its reply. */
export function kitsReading(beside: Readonly<Record<string, Replied>>): {
  sending: Sending;
  sent: Sent[];
} {
  const answers: Readonly<Record<string, Replied>> = {
    "/api/requests": ok(enveloped("household", yours)),
    "/api/held": ok(enveloped("held", kitsShelf)),
    "/api/held/f01": ok(enveloped("title", arrival)),
    "/api/watching": ok(enveloped("part-way", kitsNothingPartWay)),
    "/api/front-door": ok(enveloped("front-door", kitsDoor)),
    "/api/notify/mine": ok(enveloped("notify-mine", kitsTelling)),
    ...beside,
  };
  return answering(
    (one) => answers[one.url.pathname] ?? { status: 403, body: "" },
  );
}

/** The stream is refused a member, and nothing here opens it. */
export const fetching: Fetching = vi.fn(() =>
  Promise.resolve({ ok: false, status: 500, body: null }),
);

/** The household view, opened for Kit over `sending`, with this browser's push manager where it has one. */
export function signedIn(
  sending: Sending,
  subscribing?: Subscribing,
): {
  onrefused: ReturnType<typeof vi.fn>;
} {
  const onrefused = vi.fn();
  render(Member, {
    reaching: { at: here, token: session, sending, fetching, subscribing },
    member: kitsId,
    onrefused,
  });
  return { onrefused };
}
