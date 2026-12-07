/**
 * What the checks could put right, or what putting it right came to, in lines
 * a record can carry.
 *
 * An offer is said repair by repair with what each would do; what was carried
 * out with how its check read once asked again; and what has been tried too
 * often with what is left to the operator. The words live in `messages/`.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import * as m from "../paraglide/messages.js";

/** What could be put right, or what putting it right came to. */
export type Repaired = ByKind["repair"]["data"];

/** One repair an offer holds: what it would do, and what else it changes. */
export type Offered = Repaired["offered"][number];

/** One repair carried out, and how the check read afterwards. */
type Mended = Repaired["mended"][number];

/** What one repair carried out came to, once the check was asked again. */
function mendedLine(one: Mended): string {
  const check = one.repair.check;
  switch (one.outcome.outcome) {
    case "fixed":
      return m.came_repair_fixed({ check });
    case "fix_failed":
      return m.came_repair_fix_failed({ check });
    case "stopped":
      return m.came_repair_stopped({ check, leaving: one.outcome.leaving });
    case "declined":
      return m.came_repair_declined({ check });
    case "would_overwrite":
      return m.came_repair_would_overwrite({ check });
    case "unmanaged":
      return m.came_repair_unmanaged({ check });
    default:
      return m.came_repair_unknown({ check });
  }
}

/**
 * What an offer holds, or what agreeing to one came to, line by line.
 *
 * An offer is what was read before agreeing, so each repair in it is said with
 * what it would do. What was carried out is said with how the check read once
 * it was asked again, and what has been tried too often is said with what is
 * left to the operator.
 */
export function repairLines(report: Repaired): readonly string[] {
  const lines: string[] = [];
  if (!report.acted) {
    for (const one of report.offered) {
      lines.push(m.came_repair_offered({ check: one.check, does: one.does }));
    }
  }
  for (const one of report.mended) lines.push(mendedLine(one));
  for (const one of report.beyond) {
    lines.push(
      m.came_repair_beyond({ check: one.check, action: one.remedy.action }),
    );
  }
  if (lines.length === 0) lines.push(m.came_repair_nothing());
  return lines;
}
