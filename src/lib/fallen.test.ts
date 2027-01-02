import { describe, expect, it } from "vitest";
import { linesOf } from "./came";
import { failureOf } from "./failed";
import { fallenLines, type Down } from "./fallen";
import { lowLine, type Low } from "./low";
import { bytes } from "./figures";
import { proofLines, reprovedLines } from "./proving";
import { wouldInstall } from "../api/plugs";
import * as m from "../paraglide/messages.js";

const name = "Sonarr";
const fell: Down = { service: "sonarr", name, how: "stopped" };

/** A start that ran, with one service that did not stay up. */
const start = {
  action: "up",
  command: ["compose", "up", "-d"],
  plan: {
    dropped: [],
    filtered: [],
    footprint: { estimated_mib: 64, unestimated: [] },
    forms: [],
    profiles: [],
    services: ["sonarr"],
  },
  rehearsed: false,
  status: 0,
  restarts: [],
  stack_edits: [],
  condition: "partial",
  down: [fell],
};

describe("a service that did not stay up", () => {
  it("is said by how it was seen not to, and never as failed where the wait ended first", () => {
    const how: readonly (readonly [string, string])[] = [
      ["keeps-restarting", m.came_down_restarting({ name })],
      ["stopped", m.came_down_stopped({ name })],
      ["undecided", m.came_down_undecided({ name })],
      ["evicted", m.came_down_other({ name })],
    ];
    for (const [way, says] of how) {
      expect(fallenLines([{ ...fell, how: way as Down["how"] }])).toStrictEqual(
        [says],
      );
    }
    expect(m.came_down_undecided({ name })).not.toMatch(/fail|restart/u);
  });

  it("is said with what the disk says and the last lines it wrote, letter for letter", () => {
    const because = "The disk it keeps its files on is full.";
    expect(
      fallenLines([
        { ...fell, because, said: ["<b>disk full</b>", "exit `1`"] },
      ]),
    ).toStrictEqual([
      m.came_down_stopped({ name }),
      because,
      m.came_wrote({ name }),
      "<b>disk full</b>",
      "`` exit `1` ``",
    ]);
    expect(fallenLines(undefined)).toStrictEqual([]);
  });

  it("is named once in what the start came to, and keeps it from looking done", () => {
    const report = {
      ...start,
      services: [
        {
          id: "sonarr",
          name,
          state: "stopped",
          forms: ["tv"],
          criticality: "core",
        },
      ],
    };
    const came = { kind: "lifecycle", report } as unknown as Parameters<
      typeof linesOf
    >[0];
    const lines = linesOf(came);
    expect(lines).toContain(m.came_down_stopped({ name }));
    expect(lines).not.toContain(m.came_not_up({ names: name }));
    expect(failureOf(came)).toBe("part");
  });
});

describe("the last lines a service wrote where asking it established nothing", () => {
  it("stand under the proof, before an install and after proving again", () => {
    const [proof] = wouldInstall.proofs;
    if (proof === undefined) throw new Error("the install owes no proof");
    const failed = {
      ...proof,
      of: "komga",
      came_to: { outcome: "unproven", why: "No answer." },
      said: ["listening on 25600"],
    } as unknown as typeof proof;
    const wrote = [m.came_wrote({ name: "komga" }), "listening on 25600"];
    expect(proofLines(failed).slice(-2)).toStrictEqual(wrote);
    const again = {
      plugin: "komga",
      proofs: [failed, { ...failed, of: null }],
      kept: [],
      cleared: true,
    } as unknown as Parameters<typeof reprovedLines>[0];
    const lines = reprovedLines(again);
    expect(lines).toStrictEqual(expect.arrayContaining(wrote));
    expect(lines).toContain(m.came_wrote({ name: proof.proof }));
  });
});

describe("a disk that is low", () => {
  it("is said by what it holds, where it is and how much is free, or that it was not read", () => {
    const low = (over: object): Low => ({
      role: "data",
      at: "/mnt/media",
      point: "/mnt",
      committed: 0,
      level: "critical",
      reading: { as: "live" },
      free: 2048,
      ...over,
    });
    const at = "/mnt/media";
    const roles: readonly (readonly [string, string])[] = [
      ["data", m.low_data()],
      ["services", m.low_services()],
      ["images", m.low_images()],
      ["scratch", m.low_other()],
    ];
    for (const [role, held] of roles) {
      expect(lowLine(low({ role }))).toBe(
        m.low_free({ held, at, free: bytes(2048) }),
      );
    }
    expect(lowLine(low({ free: null }))).toBe(
      m.low_unread({ held: m.low_data(), at }),
    );
  });
});
