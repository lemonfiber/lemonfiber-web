/**
 * What keeping a copy of the stack came to, in lines a record can carry.
 *
 * A backup answers with where the archive went and what it covers; a restore
 * with what the archive holds and what putting it back would overwrite, or with
 * what it put back; a support bundle with what it holds, how it was made, and
 * where it is or would go. Each is a finished action's outcome, read the way
 * every other one is.
 *
 * Sentences lemonfiber writes into a report, such as how much of the logs a
 * bundle took, are its own and are passed through unchanged. The words around
 * them live in `messages/`.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { bytes } from "./figures";
import { whenOf } from "./instant";
import { listed } from "./listed";
import { unkeptByBackup, unkeptLines } from "./unkept";
import { verbatim } from "./terms";
import * as m from "../paraglide/messages.js";

/** The backups this machine keeps, by the names they were written under. */
export type Archives = ByKind["archives"]["data"];

/** Where a backup was written, and what it covers. */
export type Backed = ByKind["backup"]["data"];

/** What a restore would overwrite, and what it put back where it did. */
export type Restored = ByKind["restore"]["data"];

/** What a support bundle holds, and where it is if it was written. */
export type Bundled = ByKind["bundle"]["data"];

/** An archive taken against another data location than this machine's. */
export type Relocation = NonNullable<Restored["would"]["relocation"]>;

/** Where an archive's data was and is, each as it stands in a sentence. */
function relocatedWords({ was, now }: Relocation): Relocation {
  return { was: verbatim(was), now: verbatim(now) };
}

/** How much of the stack an archive covers. */
type Scope = Backed["scope"];

/** What an archive covers, in a few words. */
export function scopeWords(scope: Scope): string {
  switch (scope.scope) {
    case "whole_stack":
      return m.came_scope_whole();
    case "service":
      return m.came_scope_service({ name: scope.name });
    case "existing":
      return m.came_scope_existing({ project: scope.project });
    default:
      return m.came_scope_other();
  }
}

/** Where a backup went, what it covers, and what retention took with it. */
export function backupLines(report: Backed): readonly string[] {
  const lines: string[] = [];
  if (report.rehearsed) lines.push(m.came_rehearsed());
  lines.push(
    m.came_backup_path({
      path: verbatim(report.path),
      scope: scopeWords(report.scope),
    }),
  );
  if (report.sensitive) lines.push(m.came_sensitive());
  const unkept = unkeptByBackup(report);
  if (unkept !== undefined && report.rehearsed) {
    lines.push(
      m.unkept_would({
        parts: listed(unkept.parts.map((one) => verbatim(one))),
      }),
    );
  } else {
    lines.push(...unkeptLines(unkept));
  }
  if (report.pruned.length > 0) {
    lines.push(m.came_backup_pruned({ names: listed(report.pruned) }));
  }
  if (!report.pace.brisk) {
    lines.push(
      m.came_backup_slow({
        moved: bytes(report.pace.moved),
        budget: bytes(report.pace.budget),
      }),
    );
  }
  return lines;
}

/**
 * What an archive holds and what restoring it would come to, or what it put
 * back where it did.
 */
export function restoreLines(report: Restored): readonly string[] {
  const { done, would } = report;
  if (done !== undefined && done !== null) {
    const lines = [
      m.came_restore_done({
        scope: scopeWords(done.scope),
        version: done.from_version,
      }),
    ];
    if (done.relocated !== undefined && done.relocated !== null) {
      lines.push(m.came_restore_repointed(relocatedWords(done.relocated)));
    }
    return [...lines, ...asideLines(done), ...absentLines(report)];
  }
  const lines = [
    m.came_restore_would({
      scope: scopeWords(would.manifest.scope),
      taken: whenOf(would.manifest.created_at),
      version: would.manifest.product_version,
    }),
  ];
  if (would.relocation !== undefined && would.relocation !== null) {
    lines.push(m.came_restore_relocation(relocatedWords(would.relocation)));
  }
  if (would.downgrade) lines.push(m.came_restore_downgrade());
  if (would.manifest.sensitive) lines.push(m.came_sensitive());
  return [...lines, ...absentLines(report)];
}

/** What each plugin update that was cut off had kept, and where that is now. */
function asideLines(done: NonNullable<Restored["done"]>): readonly string[] {
  return done.set_aside.map(({ plugin, at }) =>
    m.came_restore_set_aside({ plugin, at: verbatim(at) }),
  );
}

/** That the data location the restored settings name is not on this machine, where it is not. */
function absentLines(report: Restored): readonly string[] {
  const at = report.data_location;
  return at === undefined || at === null || at.there
    ? []
    : [m.came_restore_data_absent({ path: verbatim(at.path) })];
}

/** What a bundle holds, how it was made, and where it is or would go. */
export function bundleLines(report: Bundled): readonly string[] {
  const { contents } = report;
  const size = bytes(report.bytes);
  const lines: string[] = [];
  if (report.path !== undefined && report.path !== null) {
    lines.push(m.came_bundle_written({ path: verbatim(report.path), size }));
  } else if (report.would_go !== undefined && report.would_go !== null) {
    lines.push(m.came_bundle_would({ path: verbatim(report.would_go), size }));
  }
  lines.push(
    m.came_bundle_taken({
      when: whenOf(contents.taken.at),
      lemonfiber: contents.taken.lemonfiber,
      stack: contents.taken.stack,
    }),
    m.came_bundle_window({ window: contents.terms.window }),
    contents.terms.filenames
      ? m.came_bundle_filenames_shown()
      : m.came_bundle_filenames_replaced(),
  );
  if (contents.terms.revealed.length > 0) {
    lines.push(
      m.came_bundle_revealed({ names: listed(contents.terms.revealed) }),
    );
  }
  lines.push(contents.terms.unreplaced);
  if (contents.missing.length > 0) {
    lines.push(m.came_bundle_missing({ names: listed(contents.missing) }));
  }
  return lines;
}

/** What backing up, putting back or gathering a bundle came to. */
export type Kept =
  | { readonly kind: "backup"; readonly report: Backed }
  | { readonly kind: "restore"; readonly report: Restored }
  | { readonly kind: "bundle"; readonly report: Bundled };

/** What backing up, putting back or gathering a bundle came to, line by line. */
export function keptLines(kept: Kept): readonly string[] {
  switch (kept.kind) {
    case "backup":
      return backupLines(kept.report);
    case "restore":
      return restoreLines(kept.report);
    case "bundle":
      return bundleLines(kept.report);
  }
}
