import { malformed, type Fetching, type Sending } from "@lemonfiber/sdk-ts";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Reaching } from "./asking";
import { enveloped, replying } from "./bodies";
import { inUse, spoken } from "./inuse";
import { SPEAKING_EVERY } from "../lib/speaking";
import { yours } from "../routes/mine";

/** Built rather than written, so no scanner reads it as a real one. */
const session = ["a", "session", "secret"].join("-");
const here = "http://127.0.0.1:7777";

const fetching: Fetching = () =>
  Promise.resolve({ ok: true, status: 200, body: null });

const saying = (status: number, body = ""): Sending =>
  vi.fn(() => Promise.resolve(replying(status, body)));

const reaching = (sending: Sending): Reaching => ({
  at: here,
  token: session,
  sending,
  fetching,
});

const renewed = {
  member: "kit",
  lasts_until: "2027-01-14",
  rehearsed: false,
} as const;

describe("saying a member's page is in use", () => {
  it("posts the action naming nothing, and answers until when the grant holds", async () => {
    const sending = saying(200, enveloped("renewed", renewed));

    const came = await spoken(reaching(sending));

    expect(came).toEqual({ at: "answered", value: renewed });
    const [url, init] = vi.mocked(sending).mock.calls[0] ?? [];
    expect(url).toBe(`${here}/api/actions/spoke`);
    expect(init?.method).toBe("POST");
    expect(JSON.parse(init?.body ?? "")).toEqual({});
  });

  it("refuses an answer calling itself something else", async () => {
    expect(
      await spoken(reaching(saying(200, enveloped("household", yours)))),
    ).toEqual({ at: "unanswered", problem: malformed() });
  });
});

describe("a member's page in use", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("says so as it opens and a day after, and nothing once stopped", () => {
    vi.useFakeTimers();
    const sending = saying(200, enveloped("renewed", renewed));
    const stop = inUse(reaching(sending));

    expect(sending).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(SPEAKING_EVERY);
    expect(sending).toHaveBeenCalledTimes(2);
    stop();
    vi.advanceTimersByTime(SPEAKING_EVERY);
    expect(sending).toHaveBeenCalledTimes(2);
  });

  it("goes on where it was refused", async () => {
    const sending = saying(403, "");
    const stop = inUse(reaching(sending));

    await vi.waitFor(() => {
      expect(sending).toHaveBeenCalledTimes(1);
    });
    stop();
  });
});
