/**
 * What an install writes on this machine, line by line, and how each starting
 * file it ships carries a secret.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { verbatim } from "./terms";
import * as m from "../paraglide/messages.js";

/** What an install came to, or would come to. */
type PluginInstall = NonNullable<ByKind["plugins"]["data"]["install"]>;

/** One thing an install writes. */
type PluginChange = PluginInstall["changes"][number];

/** One placeholder a starting file names a secret by. */
type PluginPlaceholder = PluginChange["placeholders"][number];

/** The form a placeholder writes its secret's value in, in words. */
function formWords(placeholder: PluginPlaceholder): string {
  switch (placeholder.form) {
    case "bcrypt":
    case "pbkdf2":
      return m.plug_placeholder_form_pbkdf2();
    case "plain":
      return m.plug_placeholder_form_plain();
    default:
      return m.plug_placeholder_form_other();
  }
}

/** What a starting file has put into it where it names a secret, a line each. */
function placeholderLines(change: PluginChange): readonly string[] {
  const { path } = change;
  return change.placeholders.map((one) =>
    m.plug_writes_placeholder({
      path: verbatim(path),
      secret: one.secret,
      form: formWords(one),
    }),
  );
}

/** The placeholders one version of a starting file names, a line each, or that it names none. */
export function shippedLines(
  placeholders: readonly PluginPlaceholder[],
): readonly string[] {
  if (placeholders.length === 0) return [m.plug_placeholders_none()];
  return placeholders.map((one) =>
    m.plug_placeholder({ secret: one.secret, form: formWords(one) }),
  );
}

/** One change an install makes, in a line naming where it lands. */
function changeLine(change: PluginChange): string {
  const { path } = change;
  switch (change.puts) {
    case "directory":
      return m.plug_writes_directory({ path: verbatim(path) });
    case "document":
      return m.plug_writes_document({ path: verbatim(path) });
    case "key":
      return m.plug_writes_key({ path: verbatim(path) });
    case "secrets":
      return m.plug_writes_secrets({ path: verbatim(path) });
    case "starting":
      return m.plug_writes_starting({ path: verbatim(path) });
    case "upstream":
      return m.plug_writes_upstream({ path: verbatim(path) });
    default:
      return m.plug_writes_other({ path: verbatim(path) });
  }
}

/**
 * What an install would write, line by line: every change in the order it is
 * made, every bundled setting it changes and why, and each of its services that
 * writes the files of another as it runs. What it changes about who
 * fills what is told in `./leads`.
 */
export function writesLines(install: PluginInstall): readonly string[] {
  const lines = install.changes.flatMap((change) => [
    changeLine(change),
    ...placeholderLines(change),
  ]);
  for (const one of install.overrides) {
    lines.push(m.plug_overrides({ setting: one.setting, why: one.why }));
  }
  if (lines.length === 0) lines.push(m.plug_writes_nothing());
  for (const { adapter, upstream, at } of install.sharing) {
    lines.push(m.plug_shares_files({ adapter, upstream, at: verbatim(at) }));
  }
  return lines;
}
