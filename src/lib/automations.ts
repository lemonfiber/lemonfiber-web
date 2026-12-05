/**
 * What the automation is doing: each automation this stack runs, what it
 * does, what runs it and whether it works, and none the stack does not run.
 *
 * A proof that is unknown is said as unknown, never as working, and an
 * automation that never ran is said to have never run.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { stamped, whenOf } from "./instant";
import { given, type Entry, type Readout } from "./readout";
import * as m from "../paraglide/messages.js";

/** Each automation this stack runs. */
export type Automations = ByKind["automations"]["data"];

/** One automation. */
export type Automation = Automations["automations"][number];

/** Whether an automation works. */
export type AutomationProof = Automation["proof"];

/** What an automation does, in words. */
export function doingWord(kind: Automation["kind"]): string {
  switch (kind) {
    case "cross-seed":
      return m.automation_cross_seed();
    case "announce":
      return m.automation_announce();
    case "quality-sync":
      return m.automation_quality_sync();
    case "cleanup":
      return m.automation_cleanup();
    case "playback-stats":
      return m.automation_playback_stats();
    case "metrics":
      return m.automation_metrics();
    default:
      return m.automation_other();
  }
}

/** What a proof came to, in a sentence. */
export function provenLine(proof: AutomationProof): string {
  switch (proof.state) {
    case "working":
      return m.automation_working();
    case "unproven":
      return m.automation_unproven();
    case "unknown":
      return m.automation_unknown();
    default:
      return m.automation_proof_other();
  }
}

/**
 * What a proof came to, why not where the stack says, what it ran against and
 * when it last ran, a sentence at a time.
 */
export function proofLines(proof: AutomationProof): readonly string[] {
  return [
    provenLine(proof),
    ...(given(proof.why) ? [proof.why] : []),
    m.automation_against({ against: proof.against }),
    stamped(proof.checked)
      ? m.automation_checked({ when: whenOf(proof.checked) })
      : m.automation_never_checked(),
  ];
}

/** One automation, as the entry a reading lists. */
export function automationEntry(automation: Automation): Entry {
  return {
    head: automation.name,
    lines: [doingWord(automation.kind), ...proofLines(automation.proof)],
  };
}

/** Each automation this stack runs, told. */
export function automationsReadout(automations: Automations): Readout {
  return {
    lines: automations.automations.length === 0 ? [m.automations_none()] : [],
    entries: automations.automations.map(automationEntry),
  };
}
