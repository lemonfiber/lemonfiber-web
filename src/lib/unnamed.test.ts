/**
 * What each sentence says of a word this console was not built with, where no
 * example answer of the contract holds one.
 */
import { describe, expect, it } from "vitest";
import { coveredWord, monitorEntry } from "./watcher";
import { flagSaid } from "./flagging";
import { grantLines, strayGrantLines, type Granted } from "./credentials";
import { NONE_CALLED } from "./whose";
import { isGrantDecidable } from "./decided";
import { itemName, providerLine } from "./subtitled";
import { markLines, markTag } from "./marked";
import { adoptedLines } from "./moved";
import { backendEntry, deliveryLine } from "./notifying";
import { occupantLines } from "./survey";
import { reachesLines, verificationLines } from "./plugged";
import { writesLines } from "./placing";
import { titleLine } from "./cleaned";
import { traceLines } from "./traced";
import { upgradeLines } from "./tuned";
import { stoppedAgain } from "../api/marks";
import { komgaGrant, waitingGrant } from "../api/credentials";
import { adopted } from "../api/moves";
import { drawn } from "../api/cleanups";
import { door, ntfy } from "../api/health";
import { sonarr } from "../api/surveys";
import { traced } from "../api/found";
import { costed } from "../api/qualities";
import { wouldInstall } from "../api/plugs";
import * as m from "../paraglide/messages.js";

/** `value`, which holds a word no answer is known to, handed on as any answer. */
const newer = (value: unknown): never => value as never;

describe("a word this console was not built with", () => {
  it("is not said to be a grant given or waiting, and neither act on it is offered", () => {
    const held: Granted = newer({ ...komgaGrant, state: "lent" });
    const said = m.credential_grant_other({
      plugin: held.plugin,
      carried: m.grant_carries({
        credential: held.credential,
        of: held.of ?? "",
      }),
      capability: held.for,
    });
    expect(grantLines(held, NONE_CALLED)).toStrictEqual([said]);
    expect(strayGrantLines(held, NONE_CALLED)).toStrictEqual([said]);
    expect(isGrantDecidable(held)).toBe(false);
    expect(isGrantDecidable(newer({ ...komgaGrant, owner: "household" }))).toBe(
      false,
    );
    expect([komgaGrant, waitingGrant].every(isGrantDecidable)).toBe(true);
  });

  it("is said of how a marked service stands", () => {
    const mark: typeof stoppedAgain = newer({
      ...stoppedAgain,
      stands: { is: "paused" },
    });
    expect(markTag(mark)).toBe(m.marked_tag_other());
    expect(markLines(mark)).toContain(
      m.marked_other({ service: mark.service }),
    );
  });

  it("is said of what a monitor covers and where it watches", () => {
    expect(coveredWord(newer({ room: "attic" }))).toBe(m.word_unrecognised());
    expect(monitorEntry(newer({ ...door, path: "satellite" })).lines).toContain(
      m.watcher_path_other(),
    );
    expect(monitorEntry({ ...door, path: "internal" }).lines).toContain(
      m.watcher_path_internal(),
    );
  });

  it("is said of who chose a way to notify, whether it is proven, and what a delivery came to", () => {
    const lines = (over: object): readonly string[] =>
      backendEntry(newer({ ...ntfy, ...over })).lines;
    for (const one of ["committee", { committee: "ours" }]) {
      expect(lines({ chosen_by: one })).toContain(m.notify_chosen_other());
      expect(lines({ proof: one })).toContain(m.notify_proof_other());
    }
    expect(
      deliveryLine(
        newer({ at: 9, kind: "backup", outcome: { bounced: "twice" } }),
      ),
    ).toMatch(/does not know how to show/);
  });

  it("is said of what a flagged subtitle came to", () => {
    expect(
      flagSaid({
        at: "answered",
        value: newer({ id: "e2", language: "Dutch", flagged: "queued" }),
      }),
    ).toBe(m.member_subtitle_other());
  });

  it("is said of a subtitle provider and of the kind of a title", () => {
    expect(providerLine(newer({ paused: { why: "It is late." } }))).toBe(
      m.said_unrecognised(),
    );
    expect(itemName(newer({ which: "music", id: 3 }))).toBe(
      m.subtitles_item_other({ id: "3" }),
    );
    expect(
      titleLine(newer({ title: "Blue", kind: "music", candidates: [] })),
    ).toContain(m.cleanup_kind_other());
    expect(drawn.titles.length).toBeGreaterThan(0);
  });

  it("is said of where a container keeps its files", () => {
    expect(
      occupantLines({ ...sonarr, library: newer({ mounted: "/x" }) }),
    ).toContain(m.said_unrecognised());
  });

  it("is said of what adopting did with a project", () => {
    expect(
      adoptedLines(newer({ ...adopted, stance: "deferred", project: "media" })),
    ).toContain(m.move_project_other({ project: "media" }));
  });

  it("is said of how sure a trace is, and nothing where it is certain", () => {
    expect(traceLines(newer({ ...traced, confidence: "likely" }))).toContain(
      m.trace_sure_other(),
    );
    expect(traceLines({ ...traced, confidence: "certain" })).not.toContain(
      m.trace_sure_other(),
    );
  });

  it("is said of what fetching a kind of media again takes", () => {
    const [tv] = costed.media;
    expect(
      upgradeLines(
        newer({ ...costed, media: [{ ...tv, total: { hours: 3 } }] }),
      ),
    ).toContain(m.came_upgrade_cost_other({ kind: "tv", preset: "balanced" }));
  });

  it("is said of how a plugin's service is reached, what its proofs were asked of and the form of a secret", () => {
    const reached = (tier: string): readonly string[] =>
      reachesLines({
        ...wouldInstall,
        would: {
          ...wouldInstall.would,
          services: newer([
            {
              service: "komga",
              reached: { tier, group: "x", port: 25600, hostname: "comics" },
            },
          ]),
        },
      });
    expect(reached("overlay")).toContain(
      m.plug_reached_other({ service: "komga" }),
    );
    expect(reached("proxied")).toContain(
      m.plug_reached_proxied({
        service: "komga",
        hostname: "comics",
        port: "25600",
      }),
    );
    expect(
      verificationLines(newer({ ...wouldInstall, against: "hearsay" })),
    ).toContain(m.plug_against_other());
    const written = (form: string): string =>
      writesLines({
        ...wouldInstall,
        changes: newer([
          {
            path: "config/x.yml",
            puts: "starting",
            placeholders: [{ form, name: "P", secret: "admin" }],
          },
        ]),
      }).join("\n");
    expect(written("scrypt")).toContain(m.plug_placeholder_form_other());
    for (const form of ["bcrypt", "pbkdf2"]) {
      expect(written(form)).toContain(m.plug_placeholder_form_pbkdf2());
    }
  });
});
