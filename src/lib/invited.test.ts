import { describe, expect, it } from "vitest";
import { linesOf } from "./came";
import {
  householdLines,
  invitationLines,
  maybeSignedIn,
  type Housed,
  type Invited,
} from "./invited";
import { saidOfPolicy } from "./household";
import { requestsUnreachable } from "../api/obstacles";
import {
  filtering,
  joinable,
  offered,
  reissued,
  reissuedPlainly,
  wouldOffer,
  wouldReissue,
} from "../api/invitations";
import { readingOf, recordOf } from "./work";
import * as m from "../paraglide/messages.js";

const standing = m.came_invite_hours({ hours: "72" });

/** A house that waits on the operator for everything, as a ruling left it. */
const household: Housed = {
  rehearsed: false,
  available: true,
  findings: [],
  noted: [],
  members: [],
  policy: "everything-waits",
  allows: "five things a month",
};

/** A house nothing could be read from. */
const unread: Housed = {
  rehearsed: false,
  available: false,
  findings: [requestsUnreachable],
  noted: [],
  members: [],
};

describe("what offering an account came to", () => {
  it("says what it would make, for how long, and on what terms", () => {
    expect(invitationLines(wouldOffer)).toStrictEqual([
      m.came_invite_would({ name: "Sam" }),
      standing,
      m.came_invite_limit({ limit: "12 and under" }),
      m.unrated_held_back(),
      filtering,
      m.came_invite_untried(),
    ]);
  });

  it("says the account was made once it was", () => {
    expect(invitationLines(offered)).toStrictEqual([
      m.came_invite_made({ name: "Sam" }),
      standing,
      m.came_invite_limit({ limit: "12 and under" }),
      m.unrated_held_back(),
      filtering,
    ]);
  });

  it("says a password was taken off, and for how long the offer stands", () => {
    expect(invitationLines(reissued)).toStrictEqual([
      m.came_invite_reset({ name: "Kit" }),
      standing,
    ]);
  });

  it("says what was found where an account already stood", () => {
    const waiting: Invited = { ...reissued, standing: "waiting" };
    const joined: Invited = { ...reissued, standing: "joined" };
    expect(invitationLines(waiting)[0]).toBe(
      m.came_invite_waiting({ name: "Kit" }),
    );
    expect(invitationLines(joined)[0]).toBe(
      m.came_invite_joined({ name: "Kit" }),
    );
  });

  // A later build may find something this one has no words for, and a line
  // saying so is better than none.
  it("says so where what was found, or linked, is past its words", () => {
    const later = {
      ...reissued,
      standing: "moved",
      linked: "pending",
    } as unknown as Invited;
    expect(invitationLines(later)).toStrictEqual([
      m.came_invite_other({ name: "Kit" }),
      standing,
      m.came_invite_link_other(),
    ]);
  });

  it("leaves how long the offer stands to its link, where there is one", () => {
    expect(invitationLines(joinable)).not.toContain(standing);
  });

  it("says the request service could not be told about them yet", () => {
    expect(invitationLines({ ...reissued, linked: "not-yet" })).toContain(
      m.came_invite_unlinked(),
    );
  });

  it("says what it set no limit on, and a request service not held to it yet", () => {
    const unlimited: Invited = {
      ...offered,
      applied: {
        filtering,
        libraries: [],
        limit: null,
        requesting: "not-yet",
        unrated: "let-through",
      },
    };
    expect(invitationLines(unlimited)).toStrictEqual([
      m.came_invite_made({ name: "Sam" }),
      standing,
      m.unrated_let_through(),
      filtering,
      m.came_invite_unheld(),
    ]);
  });

  it("names the offers withdrawn and accounts switched off on the way", () => {
    const tidied: Invited = {
      ...reissued,
      withdrawn: ["Rory", "Lou"],
      suspended: ["Max"],
    };
    expect(invitationLines(tidied)).toStrictEqual([
      m.came_invite_reset({ name: "Kit" }),
      standing,
      m.came_invite_withdrawn({ names: "Rory, Lou" }),
      m.came_invite_suspended({ names: "Max" }),
    ]);
  });
});

describe("a reading of an offer going to somebody found in an unknown way", () => {
  it("is not said to be an offer that would be made", () => {
    expect(
      invitationLines({
        ...offered,
        rehearsed: true,
        standing: "borrowed" as "made",
      })[0],
    ).toBe(m.came_invite_other({ name: "Sam" }));
  });
});

describe("an offer to somebody whose account is held elsewhere", () => {
  it("says they accept with that account, and that a share made before is taken back too", () => {
    const report: Invited = {
      ...offered,
      own_account: "media.example.com",
      shared_before: true,
    };
    const added = [
      m.came_invite_own_account({ host: "media.example.com" }),
      m.came_invite_shared_before({ name: "Sam" }),
    ];
    expect(invitationLines(report)).toStrictEqual(
      expect.arrayContaining(added),
    );
    expect(
      added.filter((line) => invitationLines(offered).includes(line)),
    ).toStrictEqual([]);
  });
});

describe("what a new way in came to", () => {
  it("says what one after a lost device would come to, place by place", () => {
    expect(invitationLines(wouldReissue).slice(0, 3)).toStrictEqual([
      m.came_reissue_would({ name: "Kit" }),
      "Every device is signed out of the media server.",
      "Everybody signs in again where the household asks for titles.",
    ]);
    expect(maybeSignedIn(wouldReissue)).toBe(false);
  });

  it("says first where somebody is still signed in, then what is not known", () => {
    expect(invitationLines(reissuedPlainly)).toStrictEqual([
      m.came_invite_reset({ name: "Kit" }),
      "They are still signed in where the household asks for titles.",
      "Whether lemonfiber signed them out could not be told.",
      "Every device is signed out of the media server.",
    ]);
  });

  it("never reads as signed out everywhere where one place says otherwise", () => {
    expect(maybeSignedIn(reissuedPlainly)).toBe(true);
    const [out] = reissuedPlainly.signed_out;
    expect(
      maybeSignedIn({
        ...reissuedPlainly,
        signed_out: out === undefined ? [] : [out],
      }),
    ).toBe(false);
    const read = (report: Invited) =>
      readingOf(
        recordOf(
          "1",
          "reissue",
          false,
          { name: "Kit" },
          { at: "settled", came: { kind: "invitation", report } },
        ),
      );
    expect(read(reissuedPlainly)).toStrictEqual({
      state: "part",
      eyebrow: m.eyebrow_signed_in(),
      prose: m.work_signed_in({ name: "Kit" }),
    });
    expect(read(reissued).state).toBe("known");
  });
});

describe("the household as an act on it left it", () => {
  it("is what a record of a ruling or a limit carries", () => {
    expect(linesOf({ kind: "household", report: household })).toStrictEqual(
      householdLines(household),
    );
    expect(linesOf({ kind: "invitation", report: offered })).toStrictEqual(
      invitationLines(offered),
    );
  });

  it("says the policy, what it allows, what else is worth saying, and what could not be read", () => {
    const noted = ["Kit has used every film this month allows."];
    expect(
      householdLines({ ...household, noted, findings: [requestsUnreachable] }),
    ).toStrictEqual([
      saidOfPolicy("everything-waits"),
      "five things a month",
      ...noted,
      requestsUnreachable.said,
      requestsUnreachable.remedy,
    ]);
  });

  it("says a policy nobody could read as that", () => {
    expect(householdLines(unread)).toStrictEqual([
      saidOfPolicy(undefined),
      requestsUnreachable.said,
      requestsUnreachable.remedy,
    ]);
  });
});
