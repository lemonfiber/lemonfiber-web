import { describe, expect, it } from "vitest";
import {
  automationEntry,
  automationsReadout,
  doingWord,
  provenLine,
  type Automation,
} from "./automations";
import { automated, unautomated } from "../api/health";
import { whenOf } from "./instant";
import * as m from "../paraglide/messages.js";

describe("the automations a stack runs, told", () => {
  it("names each automation by what runs it, with what it does, its proof and when it last ran", () => {
    const [announcing, syncing] = automationsReadout(automated).entries;
    expect(announcing).toStrictEqual({
      head: "ntfy",
      lines: [
        m.automation_announce(),
        m.automation_working(),
        m.automation_against({ against: "the household's channel" }),
        m.automation_checked({ when: whenOf(1_791_400_500) }),
      ],
    });
    expect(syncing).toStrictEqual({
      head: "recyclarr",
      lines: [
        m.automation_quality_sync(),
        m.automation_unproven(),
        "No read-back of the scores has run yet.",
        m.automation_against({ against: "sonarr" }),
        m.automation_never_checked(),
      ],
    });
    expect(automationsReadout(automated).lines).toStrictEqual([]);
  });

  it("says a stack running none runs none, and lists nothing", () => {
    expect(automationsReadout(unautomated)).toStrictEqual({
      lines: [m.automations_none()],
      entries: [],
    });
  });

  it("has words of its own for each thing an automation does", () => {
    expect(
      (
        [
          "cross-seed",
          "announce",
          "quality-sync",
          "cleanup",
          "playback-stats",
          "metrics",
        ] as const
      ).map(doingWord),
    ).toStrictEqual([
      m.automation_cross_seed(),
      m.automation_announce(),
      m.automation_quality_sync(),
      m.automation_cleanup(),
      m.automation_playback_stats(),
      m.automation_metrics(),
    ]);
    expect(doingWord("later" as Automation["kind"])).toBe(m.automation_other());
  });

  it("says an unknown proof as unknown, never as working", () => {
    const proof = { against: "sonarr" };
    expect(provenLine({ ...proof, state: "working" })).toBe(
      m.automation_working(),
    );
    expect(provenLine({ ...proof, state: "unknown" })).toBe(
      m.automation_unknown(),
    );
    expect(
      provenLine({
        ...proof,
        state: "later" as Automation["proof"]["state"],
      }),
    ).toBe(m.automation_proof_other());
    expect(
      automationEntry({
        kind: "metrics",
        name: "prometheus",
        proof: { ...proof, state: "unknown", checked: null, why: null },
      }).lines,
    ).toStrictEqual([
      m.automation_metrics(),
      m.automation_unknown(),
      m.automation_against({ against: "sonarr" }),
      m.automation_never_checked(),
    ]);
  });
});
