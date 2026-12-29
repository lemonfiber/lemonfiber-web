import { describe, expect, it } from "vitest";
import { restored } from "../api/archived";
import { leavesWork, leftByRestore, type RestoreDone } from "./afterrestore";
import { leftBy } from "./aftermath";
import type { Came } from "./came";
import { readingOf, recordOf } from "./work";
import * as m from "../paraglide/messages.js";

const { done: nothingLeft } = restored;
if (nothingLeft === undefined || nothingLeft === null)
  throw new Error("the sample is of a restore that went through");

const done = (over: Partial<RestoreDone>): RestoreDone => ({
  ...nothingLeft,
  ...over,
});
const came = (over: Partial<RestoreDone>): Came => ({
  kind: "restore",
  report: { ...restored, done: done(over) },
});
const left = (over: Partial<RestoreDone>) => leftByRestore(done(over));
const plain = (said: string, act: string) => ({ said, act, commands: [] });

const plex: RestoreDone["stranded"][number] = {
  service: "plex",
  uid: 1001,
  gid: 1001,
  directories: ["/srv/lemonfiber/config/plex"],
  unread: ["/srv/lemonfiber/mounts/plex"],
  commands: ["docker stop plex"],
};
const giveBack = ["docker stop plex", "chown -R 1001:1001 /srv/plex"];

const key = (
  became: RestoreDone["core_keys"][number]["became"],
  over: Partial<RestoreDone["core_keys"][number]["key"]> = {},
): RestoreDone["core_keys"][number] => ({
  became,
  key: {
    service: "gatus",
    plugin: "gatus",
    opens: "events",
    renewed: "seed",
    revoke: "lemonfiber credentials revoke gatus",
    ...over,
  },
});

describe("what a restore leaves to be done", () => {
  it("is nothing where the stack names nothing", () => {
    expect(leftByRestore(nothingLeft)).toStrictEqual([]);
    expect(leftBy(came({}))).toStrictEqual([]);
    expect(
      leftBy({ kind: "restore", report: { ...restored, done: null } }),
    ).toStrictEqual([]);
  });

  it("names each service that cannot use its files, with every command before the stack starts", () => {
    expect(left({ stranded: [plex], give_back: giveBack })).toStrictEqual([
      {
        said: [
          m.restored_stranded({ service: "plex" }),
          m.restored_unread({
            service: "plex",
            path: "/srv/lemonfiber/mounts/plex",
          }),
        ].join(" "),
        act: m.restored_give_back(),
        commands: giveBack,
      },
      plain(m.restored_files_later(), m.restored_files_again()),
    ]);
  });

  it("says files that could not be read as not known, and where they are found again", () => {
    const unread = { ...plex, directories: [] };
    expect(left({ stranded: [unread] })).toStrictEqual([
      plain(
        m.restored_unread({
          service: "plex",
          path: "/srv/lemonfiber/mounts/plex",
        }),
        m.restored_files_later(),
      ),
    ]);
  });

  it("shows each key that works again with the command that revokes it, and that the list won't say so", () => {
    const revoke = "lemonfiber keys revoke home-assistant";
    expect(
      left({ keys_again: [{ name: "home-assistant", revoke }] }),
    ).toStrictEqual([
      {
        said: m.restored_key_again({ name: "home-assistant" }),
        act: m.restored_key_revoke(),
        commands: [revoke],
      },
      plain(m.restored_keys_later(), m.restored_keys_all()),
    ]);
  });

  it("says what became of each key lemonfiber made, and what gives another", () => {
    const events = m.core_key_events({ service: "gatus" });
    expect(
      left({
        core_keys: [
          key("dropped"),
          key("replaced", { opens: "metrics", renewed: "letting-through" }),
          { ...key("untold", { renewed: "nothing" }), why: "no record" },
          key("untold", {
            opens: "other" as "events",
            renewed: "other" as "seed",
          }),
        ],
        core_keys_unread: "the record could not be read",
      }),
    ).toStrictEqual([
      plain(m.restored_core_dropped({ key: events }), m.core_key_seed()),
      plain(
        m.restored_core_replaced({
          key: m.core_key_metrics({ service: "gatus" }),
        }),
        m.core_key_letting(),
      ),
      plain(
        m.restored_core_untold({ key: events, why: "no record" }),
        m.core_key_by_hand(),
      ),
      plain(
        m.restored_core_untold_plain({
          key: m.core_key_other({ service: "gatus" }),
        }),
        m.core_key_renewed_other(),
      ),
      plain(
        m.restored_core_unread({ why: "the record could not be read" }),
        m.restored_core_unread_act(),
      ),
    ]);
  });

  it("names each code that no longer works and each file that lost its rights", () => {
    expect(
      left({
        claims_revoked: ["homepage"],
        raised: [{ service: "plex", paths: ["/srv/a", "/srv/b"] }],
      }),
    ).toStrictEqual([
      plain(m.restored_claim({ name: "homepage" }), m.restored_claim_again()),
      plain(
        m.restored_raised({ service: "plex", paths: "/srv/a, /srv/b" }),
        m.restored_raised_act(),
      ),
    ]);
  });

  it("names each command that goes on as it was, this console among them, with what starts it again", () => {
    expect(
      left({
        outdated: [
          { name: "ui", command: "lemonfiber ui" },
          { name: "watch", command: "lemonfiber watch", why: "it is busy" },
        ],
      }),
    ).toStrictEqual([
      {
        said: m.restored_console_outdated(),
        act: m.restored_outdated_again(),
        commands: ["lemonfiber ui"],
      },
      {
        said: `${m.restored_outdated({ name: "watch" })} ${m.restored_outdated_why({ why: "it is busy" })}`,
        act: m.restored_outdated_again(),
        commands: ["lemonfiber watch"],
      },
    ]);
  });

  it("names every directory it left, and who deletes it", () => {
    expect(
      left({
        set_aside: [{ plugin: "gatus", at: "/srv/aside" }],
        earlier: [{ at: "/srv/earlier" }],
        undeleted: ["/srv/old"],
      }),
    ).toStrictEqual([
      plain(
        m.restored_set_aside({ plugin: "gatus", at: "/srv/aside" }),
        m.restored_set_aside_act(),
      ),
      plain(
        m.restored_earlier({ at: "/srv/earlier" }),
        m.restored_earlier_act(),
      ),
      plain(
        m.restored_undeleted({ path: "/srv/old" }),
        m.restored_undeleted_act(),
      ),
    ]);
  });
});

describe("how a restore that left something reads", () => {
  const read = (over: Partial<RestoreDone>) =>
    readingOf(
      recordOf("1", "restore", false, {}, { at: "settled", came: came(over) }),
    );

  it("is neither fully done nor failed while files or a key are left", () => {
    for (const over of [
      { stranded: [plex] },
      { keys_again: [{ name: "a", revoke: "b" }] },
    ]) {
      expect(leavesWork(done(over))).toBe(true);
      expect(read(over)).toStrictEqual({
        state: "part",
        eyebrow: m.eyebrow_restore_left(),
        prose: m.work_restore_left(),
      });
    }
  });

  it("is done where it left nothing of either", () => {
    expect(read({ undeleted: ["/srv/old"] }).state).toBe("known");
  });
});
