import { describe, expect, it } from "vitest";
import {
  interruptedBy,
  interruptsNothing,
  protocolWord,
  stoppingForms,
  stoppingKey,
  stoppingServices,
  wholeStack,
  unfinishedLine,
  unreadLine,
  type Unfinished,
  type Unread,
} from "./inflight";
import {
  expanse,
  nothingComing,
  silentClient as silent,
  twoComing,
} from "../api/inflights";
import * as m from "../paraglide/messages.js";

describe("what a stop would interrupt", () => {
  it("says it is being checked, and holds the yes, until the stack answers", () => {
    expect(interruptedBy(undefined, true)).toStrictEqual({
      said: m.inflight_checking(),
      downloads: [],
      unread: [],
      ready: false,
      finishing: false,
    });
  });

  it("says it could not find out, and still offers both choices where the act takes them", () => {
    const refused = {
      ok: false as const,
      problem: { kind: "unreachable" as const, message: "No." },
    };
    expect(interruptedBy(refused, true)).toStrictEqual({
      said: m.inflight_unknown_choose(),
      downloads: [],
      unread: [],
      ready: true,
      finishing: true,
    });
    expect(interruptedBy(refused, false)).toMatchObject({
      said: m.inflight_unknown(),
      finishing: false,
    });
  });

  it("adds nothing where the stack names nothing", () => {
    expect(
      interruptedBy({ ok: true, value: nothingComing }, true),
    ).toStrictEqual(interruptsNothing);
    expect(interruptsNothing).toStrictEqual({
      said: undefined,
      downloads: [],
      unread: [],
      ready: true,
      finishing: false,
    });
  });

  it("offers letting them finish where the act can, and says they are interrupted where it cannot", () => {
    const read = { ok: true as const, value: twoComing };
    expect(interruptedBy(read, true)).toStrictEqual({
      said: m.inflight_choose(),
      downloads: twoComing.downloads,
      unread: [],
      ready: true,
      finishing: true,
    });
    expect(interruptedBy(read, false)).toMatchObject({
      said: m.inflight_interrupted(),
      finishing: false,
    });
  });
});

describe("what an act would stop", () => {
  it("is named the same for the same forms and services, and apart otherwise", () => {
    expect(stoppingKey(stoppingForms(["usenet"]))).toBe(
      stoppingKey({ forms: ["usenet"], services: [] }),
    );
    expect(stoppingKey(stoppingServices(["sabnzbd"]))).not.toBe(
      stoppingKey(stoppingForms(["sabnzbd"])),
    );
    expect(wholeStack).toStrictEqual(stoppingForms([]));
  });
});

describe("one download", () => {
  it("says what it is, how far along, and the kind of client holding it", () => {
    expect(unfinishedLine(expanse)).toBe(
      m.inflight_line({
        name: expanse.name,
        progress: 62,
        client: m.inflight_usenet(),
      }),
    );
    expect(protocolWord("torrent")).toBe(m.inflight_torrent());
    expect(protocolWord("sideways" as Unfinished["protocol"])).toBe(
      m.inflight_other(),
    );
  });
});

describe("a download client that did not say what it is downloading", () => {
  it("is named with why, and that nobody can tell whether anything is downloading", () => {
    const why = [
      ["silent", m.inflight_unread_silent],
      ["refused", m.inflight_unread_refused],
      ["unasked", m.inflight_unread_unasked],
      ["asleep", m.inflight_unread_other],
    ] as const;
    for (const [because, says] of why) {
      expect(
        unreadLine({ ...silent, because: because as Unread["because"] }),
      ).toBe(says({ service: "sabnzbd" }));
    }
  });

  it("counts as a download: both choices where the act takes them, and an interruption where it does not", () => {
    const alone = {
      ok: true as const,
      value: { ...nothingComing, unread: [silent] },
    };
    const lines = [m.inflight_unread_silent({ service: "sabnzbd" })];
    expect(interruptedBy(alone, true)).toStrictEqual({
      said: m.inflight_unread_choose(),
      downloads: [],
      unread: lines,
      ready: true,
      finishing: true,
    });
    expect(interruptedBy(alone, false)).toMatchObject({
      said: m.inflight_unread(),
      unread: lines,
      finishing: false,
    });
    expect(
      interruptedBy(
        { ok: true, value: { ...twoComing, unread: [silent] } },
        true,
      ),
    ).toMatchObject({
      said: m.inflight_choose(),
      downloads: twoComing.downloads,
      unread: lines,
    });
  });
});
