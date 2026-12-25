/**
 * What the first start of a service came to, in lines a record can carry.
 *
 * A first start asks a claim of the part in front of each service it starts,
 * and reports each as a seed reports a connection. A part it could not claim
 * is stopped again, with each service started with it, unless stopping it
 * failed too; a part lemonfiber's record says it holds whose holder could not
 * be checked is left running. Each proof owed a service it started is said
 * with what asking it came to, and every service a proof did not hold for is
 * stopped again. A start, an update, a setting changed and a secret entered
 * report these, and a seed and a reset report what they could not stop.
 *
 * What lemonfiber writes into a report, such as a service, an adapter or a
 * reason, is its own and is passed through unchanged. The words around it
 * live in `messages/`.
 */
import type {
  PluginProving,
  Unchecked,
  Unclaimed,
  Unstopped,
  Wiring,
} from "@lemonfiber/sdk-ts/contract";
import { wiringLines } from "./wired";
import { proofLines } from "./proving";
import { listed } from "./listed";
import { said } from "./said";
import * as m from "../paraglide/messages.js";

/** What a first start reports of its claims and its proofs. */
export interface FirstStart {
  readonly claimed?: readonly Wiring[];
  readonly unclaimed?: readonly Unclaimed[];
  readonly unchecked?: readonly Unchecked[];
  readonly proved?: readonly PluginProving[];
  readonly stopped?: readonly string[];
  readonly unasked?: string | null;
  readonly unstopped?: readonly Unstopped[];
}

/** One part a first start could not claim, in a line. */
function unclaimedLine({ service, adapter, why }: Unclaimed): string {
  return said(adapter)
    ? m.came_unclaimed_by({ service, adapter, why })
    : m.came_unclaimed({ service, why });
}

/** One part whose holder a start could not check, left running, in a line. */
function uncheckedLine({ service, adapter, why }: Unchecked): string {
  return m.came_unchecked({ service, adapter, why });
}

/** Every service an act could not stop again, each with why, line by line. */
export function unstoppedLines(
  unstopped: readonly Unstopped[],
): readonly string[] {
  return unstopped.map(({ service, because }) =>
    m.came_unstopped({ service, because }),
  );
}

/**
 * Each claim an act asked, as a seed reports one, and each part lemonfiber's
 * record says it holds whose holder it could not check, line by line.
 */
export function claimLines(
  claimed: readonly Wiring[],
  unchecked: readonly Unchecked[],
): readonly string[] {
  const lines: string[] =
    claimed.length === 0 ? [] : [m.came_claims(), ...wiringLines(claimed)];
  return [...lines, ...unchecked.map(uncheckedLine)];
}

/**
 * What a first start came to, line by line: each claim it asked, each part it
 * could not claim and every one of those it stopped again, each part it left
 * running unchecked, each proof owed a service it started, every service a
 * proof did not hold for, why the proofs could not be asked, and every
 * service it could not stop again.
 */
export function firstStartLines(report: FirstStart): readonly string[] {
  const unclaimed = report.unclaimed ?? [];
  const unstopped = report.unstopped ?? [];
  const lines = [
    ...claimLines(report.claimed ?? [], report.unchecked ?? []),
    ...unclaimed.map(unclaimedLine),
  ];
  const running = new Set(unstopped.map(({ service }) => service));
  const stoppedUnclaimed = unclaimed
    .map(({ service }) => service)
    .filter((service) => !running.has(service));
  if (stoppedUnclaimed.length > 0) {
    lines.push(m.came_unclaimed_stopped({ names: listed(stoppedUnclaimed) }));
  }
  lines.push(...(report.proved ?? []).flatMap(proofLines));
  const stopped = report.stopped ?? [];
  if (stopped.length > 0) {
    lines.push(m.came_proof_stopped({ names: listed(stopped) }));
  }
  if (said(report.unasked)) {
    lines.push(m.came_proofs_unasked({ why: report.unasked }));
  }
  return [...lines, ...unstoppedLines(unstopped)];
}
