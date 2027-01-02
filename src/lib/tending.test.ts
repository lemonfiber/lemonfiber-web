import { describe, expect, it } from "vitest";
import {
  changedTheHousehold,
  everyTending,
  givenForTend,
  isTending,
  leftTheHouseholdUnsure,
  offerTyped,
  policyChosen,
  quotaTyped,
  standingHandoff,
  standingInvitation,
  standingRemoval,
  standingRenewal,
  tending,
  termsTyped,
  type Terms,
} from "./tending";
import type { Work } from "./work";
import {
  offered,
  reissued,
  wouldOffer,
  wouldReissue,
} from "../api/invitations";
import { connectedSam, readyForSam } from "../api/handoffs";
import { departureOffer, removedKit, wouldRemove } from "../api/departures";

/** A record of one asking, answered at once with what it came to. */
const answered = (
  id: string,
  given: Work["given"],
  came: Extract<Work, { at: "done" }>["came"],
): Work => ({
  id,
  doing: "invite",
  scoped: false,
  given,
  at: "done",
  job: undefined,
  came,
});

const limited: Terms = { ageLimit: 12, holdUnrated: true };
const open: Terms = { ageLimit: undefined, holdUnrated: true };

describe("what the household panels ask for", () => {
  it("is every request they make, and nothing else", () => {
    expect(everyTending.every(isTending)).toBe(true);
    expect(isTending("up")).toBe(false);
  });
});

describe("an offer as typed", () => {
  it("takes an empty age as no limit", () => {
    expect(termsTyped(" ", true)).toStrictEqual(open);
  });

  it("takes a whole age as the limit, with what has no rating", () => {
    expect(termsTyped("12", false)).toStrictEqual({
      ageLimit: 12,
      holdUnrated: false,
    });
  });

  it("is nothing where the age typed is not a whole number", () => {
    expect(termsTyped("twelve", true)).toBeUndefined();
    expect(termsTyped("0", true)).toBeUndefined();
  });

  it("names the person, trimmed, on the terms typed", () => {
    expect(offerTyped(" Sam ", limited, true)).toStrictEqual({
      doing: "invite",
      name: "Sam",
      terms: limited,
      withCode: true,
    });
  });

  it("is nothing where it names nobody, or its terms are not whole", () => {
    expect(offerTyped("  ", limited, false)).toBeUndefined();
    expect(offerTyped("Sam", undefined, false)).toBeUndefined();
  });
});

describe("limits as typed", () => {
  it("chooses the policy a value names, or keeps the one given", () => {
    expect(policyChosen("within-a-limit", "trusted")).toBe("within-a-limit");
    expect(policyChosen("sometimes", "trusted")).toBe("trusted");
    expect(policyChosen(null, "everything-waits")).toBe("everything-waits");
  });

  it("takes both numbers as a limit", () => {
    expect(quotaTyped("5", " 30 ")).toStrictEqual({
      quota: { requests: 5, days: 30 },
    });
  });

  it("takes neither as no limit named", () => {
    expect(quotaTyped("", " ")).toStrictEqual({ quota: undefined });
  });

  // Half a limit is a figure over no period, and lemonfiber refuses it.
  it("is nothing where only one is typed, or either is not a count", () => {
    expect(quotaTyped("5", "")).toBeUndefined();
    expect(quotaTyped("", "30")).toBeUndefined();
    expect(quotaTyped("five", "30")).toBeUndefined();
  });
});

describe("what each asking sends", () => {
  it("asks what an offer would make, naming the limit where there is one", () => {
    expect(
      givenForTend({
        doing: "invite",
        name: "Sam",
        terms: limited,
        withCode: false,
      }),
    ).toStrictEqual({ name: "Sam", age_limit: 12, unrated: "block" });
    expect(
      givenForTend({
        doing: "invite",
        name: "Sam",
        terms: { ageLimit: 15, holdUnrated: false },
        withCode: false,
      }),
    ).toStrictEqual({ name: "Sam", age_limit: 15, unrated: "allow" });
  });

  // With no limit there is nothing for a word about unrated content to qualify.
  it("sends the name alone for an offer with no limit", () => {
    expect(
      givenForTend({
        doing: "invite",
        name: "Sam",
        terms: open,
        withCode: false,
      }),
    ).toStrictEqual({ name: "Sam" });
  });

  it("makes the offer on a yes, on the same terms", () => {
    expect(
      givenForTend({
        doing: "invite",
        name: "Sam",
        terms: limited,
        withCode: true,
        confirm: true,
      }),
    ).toStrictEqual({
      name: "Sam",
      age_limit: 12,
      unrated: "block",
      with_code: true,
      confirm: true,
    });
  });

  it("names the person a device is handed to", () => {
    expect(
      givenForTend({ doing: "household-handoff", name: "Sam" }),
    ).toStrictEqual({ name: "Sam" });
  });

  it("names who a new way in is for, with a code and a lost device only where chosen", () => {
    const plain = { name: "Kit", withCode: false, lost: false };
    expect(givenForTend({ doing: "reissue", ...plain })).toStrictEqual({
      name: "Kit",
    });
    const all = { name: "Kit", withCode: true, lost: true };
    expect(givenForTend({ doing: "reissue", ...all })).toStrictEqual({
      name: "Kit",
      with_code: true,
      lost: true,
    });
    expect(
      givenForTend({ doing: "reissue", ...all, confirm: true }),
    ).toStrictEqual({
      name: "Kit",
      with_code: true,
      lost: true,
      confirm: true,
    });
  });

  it("says what the house may ask for, with a limit where one is set", () => {
    expect(
      givenForTend({
        doing: "household-allow",
        limits: {
          name: undefined,
          policy: "within-a-limit",
          quota: { requests: 5, days: 30 },
        },
      }),
    ).toStrictEqual({ policy: "within-a-limit", requests: 5, days: 30 });
  });

  it("says what one person may ask for", () => {
    expect(
      givenForTend({
        doing: "household-allow",
        limits: { name: "Kit", policy: "everything-waits", quota: undefined },
      }),
    ).toStrictEqual({ name: "Kit", policy: "everything-waits" });
  });

  it("names the request ruled on, and why one is turned down", () => {
    expect(
      givenForTend({
        doing: "household-approve",
        request: "44",
        title: "A film",
      }),
    ).toStrictEqual({ request: "44" });
    expect(
      givenForTend({
        doing: "household-decline",
        request: "44",
        title: "A film",
        reason: "We have it on disc.",
      }),
    ).toStrictEqual({ request: "44", reason: "We have it on disc." });
  });
});

describe("the new way in standing on the screen", () => {
  const read: Work = {
    ...answered(
      "9",
      { name: "Kit", with_code: true, lost: true },
      { kind: "invitation", report: wouldReissue },
    ),
    doing: "reissue",
  };

  it("is the newest one read after a lost device, with what it was read on", () => {
    expect(standingRenewal([read])).toStrictEqual({
      id: "9",
      name: "Kit",
      withCode: true,
      lost: true,
    });
  });

  it("is nothing once it was given, while it is asked, or where none was", () => {
    const given: Work = {
      ...answered(
        "10",
        { name: "Kit" },
        { kind: "invitation", report: reissued },
      ),
      doing: "reissue",
    };
    const unread: Work = {
      ...answered("11", { name: "Kit" }, { kind: "unread" }),
      doing: "reissue",
    };
    const refused: Work = {
      id: "12",
      doing: "reissue",
      scoped: false,
      given: { name: "Kit", lost: true },
      at: "declined",
      said: "The account was switched off.",
    };
    expect(standingRenewal([given, read])).toBeUndefined();
    expect(standingRenewal([unread])).toBeUndefined();
    expect(standingRenewal([refused, read])).toBeUndefined();
    expect(standingRenewal([])).toBeUndefined();
    expect(leftTheHouseholdUnsure(refused)).toBe(true);
    expect(leftTheHouseholdUnsure(given)).toBe(false);
    expect(leftTheHouseholdUnsure({ ...refused, doing: "invite" })).toBe(false);
  });

  it("asks nothing apart: the form it is asked from says what it does", () => {
    expect(
      tending.question({
        doing: "reissue",
        name: "Kit",
        withCode: false,
        lost: false,
      }),
    ).toBeUndefined();
  });
});

describe("whether the household has changed", () => {
  it("has once an account was offered, or anything was ruled or limited", () => {
    expect(changedTheHousehold({ kind: "invitation", report: offered })).toBe(
      true,
    );
    expect(
      changedTheHousehold({
        kind: "household",
        report: {
          rehearsed: false,
          available: true,
          findings: [],
          noted: [],
          members: [],
        },
      }),
    ).toBe(true);
  });

  it("has not while an offer is only read", () => {
    expect(
      changedTheHousehold({ kind: "invitation", report: wouldOffer }),
    ).toBe(false);
    expect(changedTheHousehold({ kind: "unread" })).toBe(false);
  });
});

describe("the offer standing on the screen", () => {
  const read = answered(
    "3",
    { name: "Sam", age_limit: 12, unrated: "block" },
    { kind: "invitation", report: wouldOffer },
  );

  it("is the newest offer read, with the terms it was read on", () => {
    expect(standingInvitation([read])).toStrictEqual({
      id: "3",
      name: "Sam",
      terms: limited,
      withCode: false,
    });
  });

  it("carries a word let through where that was asked", () => {
    const letting = answered(
      "4",
      { name: "Sam", age_limit: 12, unrated: "allow" },
      { kind: "invitation", report: wouldOffer },
    );
    expect(standingInvitation([letting])?.terms).toStrictEqual({
      ageLimit: 12,
      holdUnrated: false,
    });
  });

  it("carries a one-time code asked for with it", () => {
    const coded = answered(
      "4",
      { name: "Sam", with_code: true },
      { kind: "invitation", report: wouldOffer },
    );
    expect(standingInvitation([coded])?.withCode).toBe(true);
  });

  it("is gone once the offer has been made", () => {
    const made = answered(
      "5",
      { name: "Sam", confirm: true },
      { kind: "invitation", report: offered },
    );
    expect(standingInvitation([made, read])).toBeUndefined();
  });

  it("is nothing while the newest is under way, or came to no invitation", () => {
    const going: Work = {
      id: "6",
      doing: "invite",
      scoped: false,
      given: { name: "Sam" },
      at: "under-way",
      job: "5c63",
    };
    const unread = answered("7", { name: "Sam" }, { kind: "unread" });
    expect(standingInvitation([going, read])).toBeUndefined();
    expect(standingInvitation([unread])).toBeUndefined();
    expect(standingInvitation([])).toBeUndefined();
  });

  it("is about offers only, not a new password", () => {
    const reset: Work = {
      ...answered(
        "8",
        { name: "Kit" },
        { kind: "invitation", report: reissued },
      ),
      doing: "reissue",
    };
    expect(standingInvitation([reset])).toBeUndefined();
  });
});

describe("the hand-off standing under one person", () => {
  /** A hand-off asked for one person, answered with where it stands. */
  const handed = (
    id: string,
    name: string,
    came: Extract<Work, { at: "done" }>["came"],
  ): Work => ({
    ...answered(id, { name }, came),
    doing: "household-handoff",
  });

  it("is the newest one answered for them", () => {
    const first = handed("1", "Sam", { kind: "handoff", report: readyForSam });
    const later = handed("2", "Sam", {
      kind: "handoff",
      report: connectedSam,
    });
    expect(standingHandoff([later, first], "Sam")).toBe(connectedSam);
  });

  it("passes over somebody else's, and anything else asked", () => {
    const kit = handed("3", "Kit", { kind: "handoff", report: readyForSam });
    const sam = handed("4", "Sam", { kind: "handoff", report: readyForSam });
    const reset: Work = {
      ...answered(
        "5",
        { name: "Sam" },
        { kind: "invitation", report: reissued },
      ),
      doing: "reissue",
    };
    expect(standingHandoff([kit, reset, sam], "Sam")).toBe(readyForSam);
    expect(standingHandoff([kit], "Sam")).toBeUndefined();
    expect(standingHandoff([], "Sam")).toBeUndefined();
  });

  it("is nothing while the newest is under way, or came to no hand-off", () => {
    const sam = handed("6", "Sam", { kind: "handoff", report: readyForSam });
    const going: Work = {
      id: "7",
      doing: "household-handoff",
      scoped: false,
      given: { name: "Sam" },
      at: "under-way",
      job: "5c63",
    };
    const unread = handed("8", "Sam", { kind: "unread" });
    expect(standingHandoff([going, sam], "Sam")).toBeUndefined();
    expect(standingHandoff([unread, sam], "Sam")).toBeUndefined();
  });
});

describe("taking somebody out", () => {
  const read: Extract<Work, { at: "done" }> = {
    id: "6",
    doing: "remove",
    scoped: false,
    given: { name: "Kit" },
    at: "done",
    job: undefined,
    came: { kind: "removal", report: wouldRemove },
  };

  it("is read under their name, then carried out under the reading's own", () => {
    expect(isTending("remove")).toBe(true);
    expect(givenForTend({ doing: "remove", name: "Kit" })).toStrictEqual({
      name: "Kit",
    });
    expect(
      givenForTend({ doing: "remove", name: "Kit", offer: departureOffer }),
    ).toStrictEqual({ name: "Kit", offer: departureOffer });
  });

  it("changes the household once carried out, and not on a reading", () => {
    expect(changedTheHousehold({ kind: "removal", report: removedKit })).toBe(
      true,
    );
    expect(changedTheHousehold({ kind: "removal", report: wouldRemove })).toBe(
      false,
    );
  });

  it("stands for a yes while the newest removal is a reading", () => {
    expect(standingRemoval([read])).toStrictEqual({
      id: "6",
      name: "Kit",
      offer: departureOffer,
    });
    const made: Work = {
      ...read,
      id: "7",
      came: { kind: "removal", report: removedKit },
    };
    expect(standingRemoval([made, read])).toBeUndefined();
    const crossed: Work = { ...read, came: { kind: "unread" } };
    expect(standingRemoval([crossed])).toBeUndefined();
    const underWay: Work = {
      id: "8",
      doing: "remove",
      scoped: false,
      given: { name: "Kit" },
      at: "under-way",
      job: "j",
    };
    expect(standingRemoval([underWay])).toBeUndefined();
    expect(standingRemoval([])).toBeUndefined();
  });
});
