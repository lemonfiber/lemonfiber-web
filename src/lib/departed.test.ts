import { describe, expect, it } from "vitest";
import { linesOf } from "./came";
import { departureLines, type Departure } from "./departed";
import { departureOffer, removedKit, wouldRemove } from "../api/departures";
import * as m from "../paraglide/messages.js";

const name = "Kit";

/** The request service could not be asked what it holds for them. */
const unread =
  "the request service could not be asked what it holds for them, so what it holds is not counted and not removed";

describe("what taking somebody out would cost", () => {
  it("names itself, the accounts, the requests and the watch history in the stack's words", () => {
    expect(departureLines(wouldRemove)).toStrictEqual([
      m.came_rehearsed(),
      m.reading_named({ offer: departureOffer }),
      m.came_remove_both_would({ name }),
      m.came_remove_requests_would({ count: 3 }),
      wouldRemove["watch-history"],
    ]);
  });

  it.each([
    [0, m.came_remove_requests_none_would()],
    [1, m.came_remove_request_would()],
  ])("counts %i requests in words", (requests, said) => {
    expect(departureLines({ ...wouldRemove, requests })[3]).toBe(said);
  });

  it("says where no request service account was found, and why in lemonfiber's words", () => {
    const reading: Departure = {
      ...wouldRemove,
      "asks-through-the-request-service": false,
      requests: 0,
      findings: [unread],
    };
    expect(departureLines(reading)).toStrictEqual([
      m.came_rehearsed(),
      m.reading_named({ offer: departureOffer }),
      m.came_remove_media_would({ name }),
      m.came_remove_requests_none_would(),
      wouldRemove["watch-history"],
      unread,
    ]);
  });
});

describe("what taking somebody out cost", () => {
  it("says they are gone from both, and what went with them", () => {
    expect(departureLines(removedKit)).toStrictEqual([
      m.came_remove_both({ name }),
      m.came_remove_requests({ count: 3 }),
      removedKit["watch-history"],
    ]);
  });

  it.each([
    [0, m.came_remove_requests_none()],
    [1, m.came_remove_request()],
  ])("counts %i requests gone in words", (requests, said) => {
    expect(departureLines({ ...removedKit, requests })[1]).toBe(said);
  });

  it("names them where how far it got is a word this page has no word for, and says what went with them", () => {
    const wider = {
      ...removedKit,
      revoked: "suspended",
    } as unknown as Departure;
    expect(departureLines(wider)).toStrictEqual([
      m.named_unrecognised({ name }),
      m.came_remove_requests({ count: 3 }),
      removedKit["watch-history"],
    ]);
  });

  it.each([
    ["everywhere", true, m.came_remove_both({ name })],
    ["everywhere", false, m.came_remove_media({ name })],
    ["media-server-only", true, m.came_remove_media_only({ name })],
    ["media-server-only", false, m.came_remove_media_unread({ name })],
    ["nothing", true, m.came_remove_nothing({ name })],
  ] as const)(
    "says how far it got where it reached %s, the request service asked %s",
    (revoked, asked, said) => {
      const report: Departure = {
        ...removedKit,
        revoked,
        "asks-through-the-request-service": asked,
      };
      expect(departureLines(report)[0]).toBe(said);
    },
  );

  it("is what a record of one lists", () => {
    expect(linesOf({ kind: "removal", report: removedKit })).toStrictEqual(
      departureLines(removedKit),
    );
  });
});
