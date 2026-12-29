/**
 * How a record of an act that ended without going through reads: failed, done
 * in part, waiting for a yes, or with nothing run at all; and how a run of the
 * checks reads that found something, which went through as a run and still
 * wants its reader.
 */
import type { Came, Checked, Lifecycle } from "./came";
import { failureOf, isHeldChoice, isUnrun, type Failure } from "./failed";
import { listed } from "./listed";
import { gradingOf } from "./verdict";
import * as m from "../paraglide/messages.js";

/** What such a record says of itself. */
interface Short {
  readonly state: "stopped" | "part" | "known";
  readonly eyebrow: string;
  readonly prose: string;
}

/** How a record of an act that ended and did not go through reads. */
function failedReading(failure: Failure): Short {
  return failure === "whole"
    ? {
        state: "stopped",
        eyebrow: m.eyebrow_failed(),
        prose: m.work_failed(),
      }
    : {
        state: "stopped",
        eyebrow: m.eyebrow_failed_part(),
        prose: m.work_failed_part(),
      };
}

/**
 * How a record of an act that ran nothing reads: held back, or waiting for a
 * yes to the parts of this build it would install first.
 */
function unrunReading(report: Lifecycle): Short {
  const parts = report.installing ?? [];
  return parts.length === 0
    ? { state: "known", eyebrow: m.eyebrow_unrun(), prose: m.work_unrun() }
    : {
        state: "part",
        eyebrow: m.eyebrow_unrun(),
        prose: m.work_unanswered({
          parts: listed(parts.map(({ plugin }) => plugin)),
        }),
      };
}

/** How a run of the checks reads by what it found, or nothing where it found nothing. */
function checkedReading(overall: Checked["overall"]): Short | undefined {
  const { prose } = gradingOf(overall);
  switch (overall) {
    case "healthy":
      return undefined;
    case "degraded":
      return { state: "part", eyebrow: m.eyebrow_warned(), prose };
    case "broken":
      return { state: "stopped", eyebrow: m.eyebrow_broken(), prose };
    case "unknown":
      return { state: "stopped", eyebrow: m.eyebrow_unchecked(), prose };
    default:
      return { state: "part", eyebrow: m.standing_unrecognised(), prose };
  }
}

/** What a record of `came` reads where it did not go through, or nothing where it did. */
export function shortReading(came: Came): Short | undefined {
  const failure = failureOf(came);
  if (failure !== undefined) return failedReading(failure);
  if (came.kind === "doctor") return checkedReading(came.report.overall);
  if (isHeldChoice(came)) {
    return { state: "part", eyebrow: m.eyebrow_held(), prose: m.work_held() };
  }
  return isUnrun(came) ? unrunReading(came.report) : undefined;
}
