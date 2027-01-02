import { describe, expect, it } from "vitest";
import { listing, restored } from "../api/archived";
import { kept, removed } from "../api/removals";
import { strayLines } from "./bringing";
import type { Came } from "./came";
import { linesOf } from "./came";
import { adoptedUnkept } from "../api/moves";
import { stayingLines, type Backups } from "./staying";
import { piecesOf } from "./terms";

/** What lemonfiber gives to be typed or looked up, holding what a line reads as code. */
const AT = "/srv/`old` data";

/** Whether one of `lines` carries `AT` letter for letter, as one run of code. */
const carries = (lines: readonly string[]): boolean =>
  lines.some((line) =>
    piecesOf(line, undefined).some(({ text, code }) => code && text === AT),
  );

describe("a command or a path in a line", () => {
  it("is carried letter for letter for what a start left over", () => {
    expect(
      carries(strayLines({ left_over: [{ service: "sonarr", remove: AT }] })),
    ).toBe(true);
  });

  it.each<[string, Came]>([
    [
      "what a removal left behind",
      {
        kind: "uninstall",
        report: {
          ...removed,
          removal: {
            state: "partial",
            gone: [],
            credentials: [],
            not_backed_up: false,
            left: [{ name: "sonarr", why: "it is in use", by_hand: AT }],
          },
        },
      },
    ],
    [
      "a path no backup holds",
      { kind: "adoption", report: { ...adoptedUnkept, not_backed_up: [AT] } },
    ],
  ])("is carried letter for letter for %s", (_, came) => {
    expect(carries(linesOf(came))).toBe(true);
  });

  it("is carried letter for letter for an archive that stays, dated and undated", () => {
    for (const made of [1_798_362_000, null]) {
      const lying = { ...kept, marked: [{ name: AT, made }] };
      expect(carries(stayingLines(lying as unknown as Backups))).toBe(true);
    }
  });

  it("is carried letter for letter for where a backup's data was and is", () => {
    for (const relocation of [
      { was: AT, now: "/mnt/media" },
      { was: "/mnt/media", now: AT },
    ]) {
      const { would } = listing;
      const read = { ...listing, would: { ...would, relocation } };
      expect(carries(linesOf({ kind: "restore", report: read }))).toBe(true);
      const { scope } = would.manifest;
      const done = {
        from_version: "0.18.0",
        relocated: relocation,
        scope,
        set_aside: [],
      };
      const put = { ...restored, done };
      expect(carries(linesOf({ kind: "restore", report: put }))).toBe(true);
    }
  });
});
