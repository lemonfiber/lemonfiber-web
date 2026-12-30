import { piecesOf } from "./terms";
import { quoted } from "./machine";
import { describe, expect, it } from "vitest";
import { forgotten, kept, removed, stored, surveyed } from "../api/removals";
import { whenOf } from "./instant";
import { bytes } from "./figures";
import { storedLines, uninstallLines, type Uninstalled } from "./removed";
import { stayingLines, type Backups } from "./staying";
import * as m from "../paraglide/messages.js";

const when = whenOf(1_798_362_000);
const newest = "lemonfiber-whole_stack-20261227T090000Z.tar.gz";
const size = bytes(48_000_000);

const lying = m.staying_at({ at: kept.at, count: "2", size });
const restoring = m.staying_restore({
  command: `lemonfiber restore ${newest}`,
});
const byHand = m.staying_by_hand({ by_hand: kept.by_hand });
const every = [
  lying,
  restoring,
  m.staying_newest({ when }),
  m.staying_marked({ name: newest, when }),
  byHand,
];

describe("the backups a removal leaves", () => {
  it("are said with where they lie, that they hold credentials, how one is put back and how they go", () => {
    expect(stayingLines(kept)).toStrictEqual(every);
    expect(lying).toContain("passwords and keys");
  });

  it("give the command that puts one back as one that runs where its path holds a space", () => {
    const spaced = "/Volumes/My Media/newest.tar.gz";
    expect(stayingLines({ ...kept, newest: spaced })).toContain(
      m.staying_restore({ command: `lemonfiber restore '${spaced}'` }),
    );
    expect(stayingLines({ ...kept, newest: spaced })).toContain(m.posix_line());
    expect(stayingLines(kept)).not.toContain(m.posix_line());
  });

  it("are said without what is not known: no newest, and no date", () => {
    const none: Backups = {
      ...kept,
      archives: 0,
      newest: null,
      newest_made: null,
      marked: [],
    };
    expect(stayingLines(none)).toStrictEqual([
      m.staying_at({ at: kept.at, count: "0", size }),
      byHand,
    ]);
    const undated = {
      ...kept,
      newest_made: null,
      marked: [{ name: newest, made: null }],
    } as unknown as Backups;
    expect(stayingLines(undated)).toStrictEqual([
      lying,
      restoring,
      m.staying_marked_undated({ name: newest }),
      byHand,
    ]);
  });

  it("are named letter for letter where their directory holds backticks", () => {
    const at = "/srv/`old` it's";
    const by_hand = `rm -r "${at}"`;
    const drawn = stayingLines({
      ...kept,
      at,
      newest: `${at}/one.tar.gz`,
      by_hand,
    }).map((line) =>
      piecesOf(line, undefined)
        .map((piece) => piece.text)
        .join(""),
    );
    expect(drawn[0]).toContain(`${at}.`);
    expect(drawn[1]).toContain(
      `lemonfiber restore ${quoted(`${at}/one.tar.gz`)}`,
    );
    expect(drawn.at(-1)).toContain(by_hand);
  });

  it("are said before the yes and in what it came to, and not where none stays", () => {
    const before: Uninstalled = {
      ...surveyed,
      manifest: { ...surveyed.manifest, backups: kept },
    };
    expect(uninstallLines(before)).toEqual(expect.arrayContaining(every));

    const after: Uninstalled = {
      ...surveyed,
      removal: {
        state: "complete",
        gone: [],
        credentials: [],
        not_backed_up: false,
        backups: kept,
      },
    };
    expect(uninstallLines(after)).toEqual(
      expect.arrayContaining([m.remove_nothing_gone(), ...every]),
    );

    for (const report of [surveyed, removed]) {
      expect(uninstallLines(report)).not.toContain(byHand);
    }
  });
});

describe("backups that are all that is left", () => {
  const alone = { ...kept, alone: true };
  const said = m.staying_alone({ at: kept.at, count: "2", size });

  it("are said to be, by a removal and by a forget", () => {
    const manifest = { ...surveyed.manifest, backups: alone };
    expect(uninstallLines({ ...surveyed, manifest })).toContain(said);
    expect(storedLines({ ...stored, only_backups: alone })).toContain(said);
  });

  it("are not said to stay by a forget, which takes them, nor to be left once it has", () => {
    const listed = storedLines({ ...stored, only_backups: alone });
    expect(listed).not.toContain(lying);
    expect(storedLines({ ...forgotten, only_backups: alone })).not.toContain(
      said,
    );
  });
});
