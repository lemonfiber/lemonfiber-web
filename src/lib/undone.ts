/**
 * What putting a run of changes back came to, in lines a reader can carry:
 * what went back and what putting it back did, what did not and why, and what
 * going back means beyond the change itself. A grant given back or ended says
 * whose credential it carries.
 *
 * The words around what lemonfiber says live in `messages/`.
 */
import { deletingLines } from "./deleting";
import type { ByKind } from "@lemonfiber/sdk-ts";
import { carried, type Called } from "./whose";
import * as m from "../paraglide/messages.js";

/** What putting back a run of changes came to. */
export type Undone = ByKind["undo"]["data"];

/** What putting one change back did. */
type Reversal = Undone["reversed"][number]["action"];

/** Giving a grant back to a plugin, or ending one it was given. */
type Regrant = Extract<Reversal, { does: "regrant" }>;

/** A change put back whose words do not turn on what else is said of it. */
type Plain = Exclude<Reversal, { does: "regrant" | "unask" | "run" }>;

/**
 * What giving a grant back or ending one did, in a few words naming whose
 * credential it carries, the operator's own by what `called` names it.
 */
function regrantWords(action: Regrant, called: Called): string {
  const named = {
    plugin: action.plugin,
    carried: carried(action.grant, called),
  };
  return action.give
    ? m.came_undo_regrant_give(named)
    : m.came_undo_regrant_end(named);
}

/** What putting one change back did, where it is said the same whatever it was. */
function plainWords(does: Plain["does"]): string {
  switch (does) {
    case "remove":
      return m.came_undo_remove();
    case "restore":
      return m.came_undo_restore();
    case "delete":
      return m.came_undo_delete();
    case "withdraw":
      return m.came_undo_withdraw();
    case "repin":
      return m.came_undo_repin();
    case "reconfigure":
      return m.came_undo_reconfigure();
    case "rewind":
      return m.came_undo_rewind();
    case "revoke":
      return m.came_undo_revoke();
    case "reinstate":
      return m.came_undo_reinstate();
    case "revoke-device":
      return m.came_undo_revoke_device();
    case "reinstate-device":
      return m.came_undo_reinstate_device();
    case "push-endpoint":
      return m.came_undo_push_endpoint();
    case "rehold":
      return m.came_undo_rehold();
    case "resettle":
      return m.came_undo_resettle();
    case "move-back":
      return m.came_undo_move_back();
    case "keep-copy":
      return m.came_undo_keep_copy();
    case "leave":
      return m.came_undo_leave();
    case "let-in":
      return m.came_undo_let_in();
    case "rename-back":
      return m.came_undo_rename_back();
    case "unreplaced":
      return m.came_undo_unreplaced();
    case "unrepinned":
      return m.came_undo_unrepinned();
    case "keep-metadata":
      return m.came_undo_keep_metadata();
    case "unsynced":
      return m.came_undo_unsynced();
    case "unrouted":
      return m.came_undo_unrouted();
    case "reseed":
      return m.came_undo_reseed();
    case "unmoved":
      return m.came_undo_unmoved();
    case "regrab":
      return m.came_undo_regrab();
    case "leave-cleaned":
      return m.came_undo_leave_cleaned();
    default:
      return m.came_undo_other();
  }
}

/** What putting one change back did, in a few words. */
function reversalWords(action: Reversal, called: Called): string {
  if (action.does === "regrant") return regrantWords(action, called);
  if (action.does === "unask") {
    return action.whole ? m.came_undo_unask_whole() : m.came_undo_unask_kept();
  }
  if (action.does === "run") {
    return action.running ? m.came_undo_run_start() : m.came_undo_run_stop();
  }
  return plainWords(action.does);
}

/** What putting a run of changes back came to, line by line. */
export function undoLines(report: Undone, called: Called): readonly string[] {
  const lines: string[] = [];
  if (report.rehearsed) lines.push(m.came_rehearsed());
  for (const one of report.reversed) {
    const back = {
      target: one.target,
      does: reversalWords(one.action, called),
    };
    lines.push(
      report.rehearsed ? m.came_undo_would(back) : m.came_undo_reversed(back),
    );
  }
  for (const one of report.left) {
    lines.push(m.came_undo_left({ target: one.target, because: one.because }));
  }
  for (const one of report.noted ?? []) {
    lines.push(m.came_undo_noted({ target: one.target, because: one.because }));
  }
  lines.push(...(report.deletes ?? []).flatMap(deletingLines));
  if (lines.length === 0) lines.push(m.came_undo_nothing());
  return lines;
}
