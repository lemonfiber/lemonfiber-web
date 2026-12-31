/**
 * What an install or an update changes about which service fills what, and the
 * choice each of them leads to.
 *
 * A capability another service goes on filling is named with both sides: who
 * fills it, and the plugin's own, which does nothing for it until it is chosen.
 * A capability left contested is named with every service that then reaches
 * nothing for it. Once the plugin is installed, each is a choice that can be
 * asked for there, until it has been made.
 */
import type { Filler } from "./filling";
import type { PluginInstall } from "./plugged";
import { given } from "./readout";
import type { Work } from "./work";
import * as m from "../paraglide/messages.js";

/** A service that can be chosen. */
type Candidate = PluginInstall["standing_by"][number]["candidate"];

/** One capability with a choice to make, and what is said of it. */
export interface Lead {
  /** The capability, as a choice names it. */
  readonly capability: string;
  /** What the install changes about it. */
  readonly lines: readonly string[];
  /** Every service that can be chosen for it. */
  readonly candidates: readonly Candidate[];
}

/** Each capability another service goes on filling until the plugin's is chosen. */
function standingLeads(install: PluginInstall): readonly Lead[] {
  return install.standing_by.map(
    ({ capability, filler, candidate, running }) => ({
      capability,
      lines: [
        m.lead_stands({ capability, called: filler.called }),
        m.lead_waits({ capability, called: candidate.called }),
        ...(running === false
          ? [m.lead_not_running({ capability, called: filler.called })]
          : []),
      ],
      candidates: [candidate],
    }),
  );
}

/**
 * What one ask left contested loses, in lines: who fills it until then, and
 * that it reaches nothing. One that goes on as it was last told takes no change
 * until the choice is made.
 */
function contestLines(
  { capability, by, now, goes_on: goesOn }: PluginInstall["contests"][number],
  installed: boolean,
): readonly string[] {
  if (goesOn && given(now)) {
    return [m.lead_goes_on({ capability, by, called: now.called })];
  }
  return [
    ...(given(now) && !installed
      ? [m.lead_stops_being_asked({ capability, by, called: now.called })]
      : []),
    m.lead_contested({ capability, by }),
  ];
}

/** Each capability left contested, once, with every service that asks for it. */
function contestedLeads(
  install: PluginInstall,
  installed: boolean,
): readonly Lead[] {
  const found = new Map<string, Lead>();
  for (const one of install.contests) {
    const { capability, candidates } = one;
    found.set(capability, {
      capability,
      lines: [
        ...(found.get(capability)?.lines ?? []),
        ...contestLines(one, installed),
      ],
      candidates,
    });
  }
  return [...found.values()];
}

/** Every choice an install or an update leads to, read before its yes. */
export function leadsBefore(install: PluginInstall): readonly Lead[] {
  return [...contestedLeads(install, false), ...standingLeads(install)];
}

/** Whether the filler of `capability` was chosen by any of `chosen`. */
function isChosen(chosen: readonly Work[], capability: string): boolean {
  return chosen.some(
    (one) =>
      one.at === "done" &&
      one.came.kind === "substitution" &&
      one.came.report.applied &&
      one.came.report.substitution.capability === capability,
  );
}

/** Every choice an install or an update that was written leads to, without those made since. */
export function leadsAfter(
  work: Work,
  chosen: Filler["work"],
): readonly Lead[] {
  if (work.at !== "done" || work.came.kind !== "plugins") return [];
  const { report } = work.came;
  const install = report.install ?? report.update?.install;
  if (install?.recorded !== true) return [];
  return [...contestedLeads(install, true), ...standingLeads(install)].filter(
    ({ capability }) => !isChosen(chosen, capability),
  );
}
