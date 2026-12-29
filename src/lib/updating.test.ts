import { describe, expect, it } from "vitest";
import {
  everyUpdating,
  givenForUpdate,
  isUpdating,
  movesApart,
  standingPlan,
  titleOfPlan,
  titleOfUpdate,
  updating,
  yesTo,
} from "./updating";
import { wholeStack } from "./inflight";
import type { Work } from "./work";
import { moved, plan } from "../api/lines";
import * as m from "../paraglide/messages.js";

/** A record of an update asked for, answered with what it came to. */
const answered = (
  id: string,
  came: Extract<Work, { at: "done" }>["came"],
): Work => ({
  id,
  doing: "update",
  scoped: false,
  given: {},
  at: "done",
  job: undefined,
  came,
});

describe("what the updates panel asks for", () => {
  it("is the one request it makes, and nothing else", () => {
    expect(everyUpdating.every(isUpdating)).toBe(true);
    expect(isUpdating("bandwidth")).toBe(false);
  });

  // Unconfirmed, the request is itself what is read before the yes.
  it("reads what would change first, and moves on a yes under it", () => {
    expect(updating.question({ doing: "update" })).toBeUndefined();
    expect(givenForUpdate({ doing: "update" })).toStrictEqual({});
    expect(
      givenForUpdate({
        doing: "update",
        confirm: true,
        wait: true,
        offer: "update-offer-1",
        approved: [],
      }),
    ).toStrictEqual({ confirm: true, wait: true, offer: "update-offer-1" });
    expect(
      givenForUpdate({
        doing: "update",
        confirm: true,
        wait: true,
        offer: "update-offer-1",
        approved: ["render@plex"],
      }),
    ).toStrictEqual({
      confirm: true,
      wait: true,
      offer: "update-offer-1",
      approved: ["render@plex"],
    });
  });

  it("names the one service it moves, asked and agreed to alike", () => {
    expect(
      givenForUpdate({ doing: "update", service: "sonarr" }),
    ).toStrictEqual({ service: "sonarr" });
    expect(
      givenForUpdate({
        doing: "update",
        service: "sonarr",
        confirm: true,
        wait: false,
        offer: "update:sonarr",
        approved: [],
      }),
    ).toStrictEqual({
      service: "sonarr",
      confirm: true,
      wait: false,
      offer: "update:sonarr",
    });
  });

  it("reads what is downloading in the whole stack, one service's update included, before the yes alone", () => {
    expect(updating.stops?.({ doing: "update" })).toStrictEqual(wholeStack);
    expect(
      updating.stops?.({ doing: "update", service: "sonarr" }),
    ).toStrictEqual(wholeStack);
    expect(
      updating.stops?.({
        doing: "update",
        service: "sonarr",
        confirm: true,
        wait: true,
        offer: "update:sonarr",
        approved: [],
      }),
    ).toBeUndefined();
  });
});

describe("the plan standing on the screen", () => {
  it("is the newest one read, with its steps and what is coming down", () => {
    expect(
      standingPlan([answered("7", { kind: "update", report: plan })]),
    ).toStrictEqual({
      id: "7",
      steps: plan.changes,
      offer: plan.offer,
      service: undefined,
      parts: [],
      stops: [
        m.update_stops_backup({ services: "caddy, sonarr" }),
        m.update_stops_proxy({ service: "caddy" }),
      ],
    });
  });

  it("names the one service it moves, where it was asked for one", () => {
    const one: Work = {
      ...answered("12", { kind: "update", report: plan }),
      given: { service: "sonarr" },
    };
    expect(standingPlan([one])?.service).toBe("sonarr");
  });

  it("is gone once it was taken, or where there is nothing to take", () => {
    const current = { ...plan, state: "current" as const, changes: [] };
    expect(
      standingPlan([answered("8", { kind: "update", report: moved })]),
    ).toBeUndefined();
    expect(
      standingPlan([answered("9", { kind: "update", report: current })]),
    ).toBeUndefined();
  });

  it("stands where every image is current and a part is behind this build", () => {
    const behind = {
      ...plan,
      state: "current" as const,
      changes: [],
      moves: [{ plugin: "plex", service: "plex", from: "1.2.0" }],
    };
    const standing = standingPlan([
      answered("9", { kind: "update", report: behind }),
    ]);
    expect(standing?.steps).toStrictEqual([]);
    expect(standing?.parts.map((part) => part.plugin)).toStrictEqual(["plex"]);
  });

  it("is nothing while the newest is under way, or came to no plan", () => {
    const going: Work = {
      id: "10",
      doing: "update",
      scoped: false,
      given: {},
      at: "under-way",
      job: "5c63",
    };
    expect(standingPlan([going])).toBeUndefined();
    expect(standingPlan([answered("11", { kind: "unread" })])).toBeUndefined();
    expect(standingPlan([])).toBeUndefined();
  });
});

describe("a plan read for a yes", () => {
  const whole = {
    id: "7",
    steps: plan.changes,
    offer: plan.offer,
    service: undefined,
    parts: [],
    stops: [],
  };
  const alone = {
    ...whole,
    steps: plan.changes.slice(0, 1),
    service: "sonarr",
  };

  it("is agreed to under its offer, naming the service where it moves one", () => {
    expect(yesTo(whole, "finish", [])).toStrictEqual({
      doing: "update",
      confirm: true,
      wait: true,
      offer: plan.offer,
      approved: [],
    });
    expect(yesTo(alone, "unsaid", ["render@plex"])).toStrictEqual({
      doing: "update",
      confirm: true,
      wait: false,
      offer: plan.offer,
      approved: ["render@plex"],
      service: "sonarr",
    });
  });

  it("says the downloads named beside it are interrupted, where that was agreed to", () => {
    const yes = yesTo(whole, "interrupt", []);
    expect(yes).toMatchObject({ wait: false, interrupt: true });
    expect(updating.given(yes)).toStrictEqual({
      confirm: true,
      wait: false,
      interrupt: true,
      offer: plan.offer,
    });
  });

  const stopping = (changes: object): readonly string[] | undefined => {
    const report = { ...plan, ...changes };
    return standingPlan([answered("7", { kind: "update", report })])?.stops;
  };

  it("names what it stops for its backup, and that nothing answers at the household's names", () => {
    expect(stopping({})).toStrictEqual([
      m.update_stops_backup({ services: "caddy, sonarr" }),
      m.update_stops_proxy({ service: "caddy" }),
    ]);
  });

  it("names what it stops without a backup, and no proxy where none stops", () => {
    expect(
      stopping({ backs_up: false, interrupts: ["sonarr"], proxy: null }),
    ).toStrictEqual([m.update_stops_moving({ services: "sonarr" })]);
  });

  it("says nothing of stopping where the stack names nothing", () => {
    expect(stopping({ interrupts: [] })).toStrictEqual([]);
    expect(stopping({ interrupts: undefined })).toStrictEqual([]);
  });

  it("is headed by the whole stack's versions, or by the service it moves", () => {
    expect(titleOfPlan(whole)).toBe(m.update_plan_title());
    expect(titleOfPlan(alone)).toBe(m.update_one_title({ service: "sonarr" }));
  });

  it("offers moving each step alone only where the whole stack has several", () => {
    expect(movesApart(whole)).toBe(true);
    expect(movesApart(alone)).toBe(false);
    expect(movesApart({ ...whole, steps: plan.changes.slice(0, 1) })).toBe(
      false,
    );
  });
});

describe("a record of an update", () => {
  it("is headed by the service it moved, where it moved one alone", () => {
    const record = answered("13", { kind: "update", report: moved });
    expect(titleOfUpdate(record)).toBe(m.doing_update_title());
    expect(titleOfUpdate({ ...record, given: { service: "sonarr" } })).toBe(
      m.doing_update_one_title({ service: "sonarr" }),
    );
  });
});
