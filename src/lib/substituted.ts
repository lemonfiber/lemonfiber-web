/**
 * What choosing a service to fill a capability came to, or would come to, in
 * lines a reader can carry.
 *
 * A choice is worked out before anything is written. Asked for without an
 * offer, it writes nothing and answers with what would fill the capability,
 * what fills it now, every service that asks for it, the setting it writes,
 * what the operator said about it, and, most of all, anything it would leave with
 * nothing filling it: a service filling two capabilities that is replaced for
 * one stops filling the other, and each grant of a credential it ends. The same
 * lines are said in the past once the choice is written.
 *
 * What lemonfiber writes into the report is its own and is passed through
 * unchanged. The words around it live in `messages/`.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { againLines } from "./again";
import { endedLines } from "./ended";
import { listed } from "./listed";
import { said } from "./said";
import { unvettedLines } from "./unvetted";
import type { Called } from "./whose";
import * as m from "../paraglide/messages.js";

/** What a choice of filler came to, or would come to. */
export type Substituted = ByKind["substitution"]["data"];

/** The change itself. */
export type Substitution = Substituted["substitution"];

/** What the choice leaves without a filler and what it leaves behind. */
function leavesLines(change: Substitution, done: boolean): readonly string[] {
  return [
    ...change.leaves_unfilled.map((left) => {
      const said = { by: left.by, capability: left.capability };
      return done ? m.fill_left(said) : m.fill_leaves(said);
    }),
    ...change.leaves_behind.map((kept) => {
      const said = { said: kept.said, capability: kept.capability };
      return done ? m.fill_left_behind(said) : m.fill_leaves_behind(said);
    }),
  ];
}

/** The parts the choice starts again and stops, and any it could not. */
function partsLines(report: Substituted): readonly string[] {
  const { starts_called: starts, stops_called: stops } = report.substitution;
  const done = report.applied;
  const lines: string[] = [];
  if (starts.length > 0) {
    const services = listed(starts);
    lines.push(
      done ? m.fill_started({ services }) : m.fill_starts({ services }),
    );
  }
  if (stops.length > 0) {
    const services = listed(stops);
    lines.push(
      done ? m.fill_stopped({ services }) : m.fill_stops({ services }),
    );
  }
  const restarts = report.restarts ?? [];
  if (restarts.length > 0) {
    const services = listed(restarts);
    lines.push(
      done ? m.fill_restarted({ services }) : m.fill_restarts({ services }),
    );
  }
  lines.push(...againLines(report.created_again, !done));
  for (const one of report.unran ?? []) {
    lines.push(m.fill_unran({ service: one.service, because: one.because }));
  }
  return lines;
}

/**
 * A choice of filler, line by line, said in the tense its report calls for,
 * each grant it ends naming the operator's own by what `called` names it.
 */
export function substitutedLines(
  report: Substituted,
  called: Called,
): readonly string[] {
  const change = report.substitution;
  const done = report.applied;
  const { capability, now, was, why } = change;
  const lines: string[] = [
    done
      ? m.fill_did({ capability, service: now })
      : m.fill_would({ capability, service: now }),
    was === undefined || was === null
      ? m.fill_was_nothing()
      : m.fill_was({ service: was }),
  ];
  if (change.asked_by.length > 0) {
    lines.push(m.fill_asked_by({ services: listed(change.asked_by) }));
  }
  lines.push(
    ...change.along.map(({ capability: also, called: by }) =>
      done
        ? m.fill_along_did({ capability: also, called: by })
        : m.fill_along({ capability: also, called: by }),
    ),
    ...leavesLines(change, done),
    ...partsLines(report),
    m.fill_setting({ setting: change.setting }),
    ...endedLines(report.ended, done, called),
  );
  const signing = report.signing_in;
  if (said(signing)) lines.push(signing);
  if (why !== undefined && why !== null && why !== "") {
    lines.push(m.fill_why({ why }));
  }
  return [...lines, ...unvettedLines(report.unvetted)];
}
