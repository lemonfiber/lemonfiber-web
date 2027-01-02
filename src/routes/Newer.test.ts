import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { confessions, nameOf, newerOf, slips, wordsOf } from "../newer.testing";
import { drawnAt, everyStandingNewer } from "./newer.testing";
import * as m from "../paraglide/messages.js";

const PAGES = ["/", "/checks", "/storage", "/logs", "/requests", "/settings"];

/** The words no page says as it opens: none is drawn from them, or a control opens what says them. */
const UNSAID: readonly string[] = [
  "bandwidth: Limit at down.limit.as",
  "bandwidth: Limit at up.limit.as",
  "bandwidth: Resolved at down.resolved.is",
  "bandwidth: Resolved at up.resolved.is",
  "bandwidth: RespiteStanding at respite.standing",
  "copying: CopiedScope at running.scope.scope",
  "dashboard: Criticality at services.data.criticality",
  "dashboard: FrontDoorReaches at door.data.beside.reaches",
  "dashboard: PanelArray_of_Downloader at downloaders.panel",
  "dashboard: PanelArray_of_Service at services.panel",
  "dashboard: ServiceState at services.data.state",
  "doctor: ProblemSeverity at findings.verdict.severity",
  "hosting: Manager at manager",
  "household: MemberStanding at members.standing",
  "household: Restriction at members.access.restriction",
  "household: TakenOut at members.taken_out",
  "household: Unrated at members.access.unrated",
  "household: WayIn at members.way_in",
  "log: Stream at stream",
  "outbound: OutboundReach at ours.reach",
  "quality: Disposition at disposition",
  "space: Freshness at volumes.reading.as",
  "space: Level at level",
  "space: Level at volumes.level",
  "space: Role at volumes.role",
  "status: Awaiting at disturbs.fetching.until",
  "status: Awaiting at disturbs.stopping_after_downloads.until",
  "status: Criticality at services.criticality",
  "status: RunHealth at scheduled.health",
  "status: TakesAway at disturbs.fetching.bound",
  "status: TakesAway at disturbs.restarting.bound",
  "status: TakesAway at disturbs.starting.bound",
  "status: TakesAway at disturbs.stopping.bound",
  "status: TakesAway at disturbs.stopping_after_downloads.bound",
  "status: TakesAway at disturbs.switching.bound",
  "version: ChangelogState at changelog.state",
  "wiring: ValueOrigin at wired.origin.origin",
];

/** The process the suite runs in, as far as hearing what it did not catch. */
interface Running {
  readonly on: (what: string, heard: (why: Error) => void) => void;
  readonly off: (what: string, heard: (why: Error) => void) => void;
}
const { process } = globalThis as unknown as { readonly process: Running };

/** What went wrong away from the drawing, such as in an effect. */
const thrown: string[] = [];
const caught = (why: Error): void => {
  thrown.push(why.message);
};

/** Each word a page has drawn no differently, and each some page has said it has no word for. */
const unsaid = new Set<string>();
const said = new Set<string>();

beforeAll(() => {
  process.on("uncaughtException", caught);
});
afterAll(() => {
  process.off("uncaughtException", caught);
});

describe("a page drawn from an answer holding a word this console was not built with", () => {
  it.each(PAGES)(
    "says it has no word for it, and draws the rest: %s",
    async (place) => {
      const usual = await drawnAt(place);
      const faults: string[] = [];
      const judge = (name: string, text: string): void => {
        if (slips(text) > slips(usual.text)) faults.push(`${name}: a slip`);
        if (text.includes(m.undrawn())) faults.push(`${name}: not drawn`);
        if (text === usual.text) unsaid.add(name);
        else {
          said.add(name);
          if (confessions(text) <= confessions(usual.text)) {
            faults.push(`${name}: changed without saying so`);
          }
        }
      };
      for (const kind of usual.kinds.filter((one) => one !== "capabilities")) {
        for (const word of wordsOf(kind)) {
          const { text } = await drawnAt(place, newerOf(kind, word));
          judge(`${kind}: ${nameOf(word)}`, text);
        }
      }
      if (usual.kinds.includes("capabilities")) {
        const { text } = await drawnAt(place, everyStandingNewer());
        judge("capabilities", text);
      }
      expect(faults).toStrictEqual([]);
      expect(thrown).toStrictEqual([]);
    },
    300_000,
  );

  it("leaves unsaid only what no page says as it opens", () => {
    expect([...unsaid].filter((name) => !said.has(name)).sort()).toStrictEqual(
      UNSAID,
    );
  });
});
