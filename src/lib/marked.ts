/**
 * What a proof owed a service that did not hold left on it, as the status read
 * and what is installed carry it: whether the service was stopped again or left
 * running, and, to the operator alone, each such proof with what it came to and
 * why one left running could not be stopped.
 *
 * A mark without its proofs is one withheld from whoever is reading, and reads
 * as that: never as one where every proof held.
 */
import type { Stack } from "./wire";
import { wroteLines } from "./fallen";
import { verdictLine } from "./proving";
import { said } from "./said";
import * as m from "../paraglide/messages.js";

/** One mark, on the service it is on. */
export type Mark = Stack["marked"][number];

/** Whether a mark is on a service left running. */
function leftRunning(mark: Mark): boolean {
  return mark.stands.is === "running";
}

/** The marks, those left running first, each kind in the order it was read. */
export function markedFirst(marks: readonly Mark[]): readonly Mark[] {
  return [
    ...marks.filter((mark) => leftRunning(mark)),
    ...marks.filter((mark) => !leftRunning(mark)),
  ];
}

/** The mark on one service, by its id, where it carries one. */
export function markOn(
  marks: readonly Mark[],
  service: string,
): Mark | undefined {
  return marks.find((mark) => mark.service === service);
}

/** How a marked service stands, in a tag. */
export function markTag(mark: Mark): string {
  switch (mark.stands.is) {
    case "running":
      return m.marked_tag_running();
    case "stopped":
      return m.marked_tag_stopped();
    default:
      return m.marked_tag_other();
  }
}

/**
 * One mark, line by line: how the service stands, called by `service`, why
 * one left running could not be stopped, each proof that did not hold with
 * what it came to, or that those are not shown here, and what clears it.
 */
export function markLines(
  mark: Mark,
  service: string = mark.service,
): readonly string[] {
  const { stands } = mark;
  const lines: string[] = [];
  switch (stands.is) {
    case "running": {
      lines.push(m.marked_running({ service }));
      const because = stands.because;
      if (said(because)) lines.push(m.marked_running_because({ because }));
      break;
    }
    case "stopped":
      lines.push(m.marked_stopped({ service }));
      break;
    default:
      lines.push(m.marked_other({ service }));
  }
  const proofs = mark.proofs;
  if (proofs === undefined || proofs === null) {
    lines.push(
      leftRunning(mark) ? m.marked_withheld_running() : m.marked_withheld(),
    );
  } else {
    for (const proof of proofs) {
      lines.push(
        m.marked_proof({ proof: proof.proof, of: proof.of }),
        proof.establishes,
        verdictLine(proof.proof, proof.came_to),
        ...wroteLines(proof.of, proof.said),
      );
    }
  }
  lines.push(m.marked_until());
  return lines;
}
