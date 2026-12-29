/**
 * What a restore that went through leaves the operator to do, and what no longer
 * opens anything after it.
 *
 * Two things keep a restore from being fully done: a service whose own files
 * came back as another user's, which cannot use them until they are given back,
 * and a key that works again where nothing here says whether it was revoked. The
 * first comes before the stack is started. What could not be read is said as not
 * known, and never as fine.
 *
 * Every command is lemonfiber's own, passed through unchanged and in the order
 * it gives them.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import type { Left } from "./aftermath";
import { listed } from "./listed";
import { given } from "./readout";
import * as m from "../paraglide/messages.js";

/** What a restore did. */
export type RestoreDone = NonNullable<ByKind["restore"]["data"]["done"]>;

/** What became of one key lemonfiber made a service. */
type CoreKey = RestoreDone["core_keys"][number];

/** One command of lemonfiber's own that goes on with what it started with. */
type Outdated = RestoreDone["outdated"][number];

/** The name the web console goes by among lemonfiber's own commands. */
const CONSOLE = "ui";

/** One thing left behind with nothing to type. */
const untyped = (said: string, act: string): Left => ({
  said,
  act,
  commands: [],
});

/** Each service that cannot use its own files, what is not known, and how the files are given back. */
function strandedLeft(done: RestoreDone): readonly Left[] {
  if (done.stranded.length === 0) return [];
  const lines = done.stranded.flatMap(({ service, directories, unread }) => [
    ...(directories.length > 0 ? [m.restored_stranded({ service })] : []),
    ...unread.map((path) => m.restored_unread({ service, path })),
  ]);
  const said = lines.join(" ");
  const { give_back: commands } = done;
  return commands.length === 0
    ? [untyped(said, m.restored_files_later())]
    : [
        { said, act: m.restored_give_back(), commands },
        untyped(m.restored_files_later(), m.restored_files_again()),
      ];
}

/** Each key that works again, with the command that revokes it. */
function keysLeft(done: RestoreDone): readonly Left[] {
  const keys = done.keys_again.map(({ name, revoke }) => ({
    said: m.restored_key_again({ name }),
    act: m.restored_key_revoke(),
    commands: [revoke],
  }));
  return keys.length === 0
    ? []
    : [...keys, untyped(m.restored_keys_later(), m.restored_keys_all())];
}

/** What one key lemonfiber made is called: the service it was made for and what it opens. */
function nameOfCoreKey({ service, opens }: CoreKey["key"]): string {
  switch (opens) {
    case "events":
      return m.core_key_events({ service });
    case "metrics":
      return m.core_key_metrics({ service });
    default:
      return m.core_key_other({ service });
  }
}

/** What gives a service another key, once the one it had opens nothing. */
function renewedLine(renewed: CoreKey["key"]["renewed"]): string {
  switch (renewed) {
    case "seed":
      return m.core_key_seed();
    case "letting-through":
      return m.core_key_letting();
    case "nothing":
      return m.core_key_by_hand();
    default:
      return m.core_key_renewed_other();
  }
}

/** What became of one key lemonfiber made a service, and what gives it another. */
function coreKeyLeft({ key, became, why }: CoreKey): Left {
  const name = nameOfCoreKey(key);
  const act = renewedLine(key.renewed);
  switch (became) {
    case "dropped":
      return untyped(m.restored_core_dropped({ key: name }), act);
    case "replaced":
      return untyped(m.restored_core_replaced({ key: name }), act);
    default:
      return untyped(
        given(why)
          ? m.restored_core_untold({ key: name, why })
          : m.restored_core_untold_plain({ key: name }),
        act,
      );
  }
}

/** One command of lemonfiber's own that has to be started again. */
function outdatedLeft({ name, command, why }: Outdated): Left {
  const said =
    name === CONSOLE
      ? m.restored_console_outdated()
      : m.restored_outdated({ name });
  return {
    said: given(why) ? `${said} ${m.restored_outdated_why({ why })}` : said,
    act: m.restored_outdated_again(),
    commands: [command],
  };
}

/** Whether a restore left something that has to be done before all is as it was. */
export function leavesWork(done: RestoreDone): boolean {
  return done.stranded.length > 0 || done.keys_again.length > 0;
}

/** Everything a restore leaves behind it, what comes before a start first. */
export function leftByRestore(done: RestoreDone): readonly Left[] {
  const unread = done.core_keys_unread;
  return [
    ...strandedLeft(done),
    ...keysLeft(done),
    ...done.outdated.map(outdatedLeft),
    ...done.core_keys.map(coreKeyLeft),
    ...(given(unread)
      ? [
          untyped(
            m.restored_core_unread({ why: unread }),
            m.restored_core_unread_act(),
          ),
        ]
      : []),
    ...done.claims_revoked.map((name) =>
      untyped(m.restored_claim({ name }), m.restored_claim_again()),
    ),
    ...done.raised.map(({ service, paths }) =>
      untyped(
        m.restored_raised({ service, paths: listed(paths) }),
        m.restored_raised_act(),
      ),
    ),
    ...done.set_aside.map(({ plugin, at }) =>
      untyped(m.restored_set_aside({ plugin, at }), m.restored_set_aside_act()),
    ),
    ...done.earlier.map(({ at }) =>
      untyped(m.restored_earlier({ at }), m.restored_earlier_act()),
    ),
    ...done.undeleted.map((path) =>
      untyped(m.restored_undeleted({ path }), m.restored_undeleted_act()),
    ),
  ];
}
