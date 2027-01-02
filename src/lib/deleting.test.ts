import { describe, expect, it } from "vitest";
import { deletingLines, type Deleting } from "./deleting";
import { bytes } from "./figures";
import { changeLines } from "./history";
import { written } from "../api/histories";
import { deletingBlue } from "../api/reports";
import * as m from "../paraglide/messages.js";

const title = "Blue";
const whole = m.undo_deletes_whole({ title });

describe("the files an undo deletes", () => {
  it("are said before the yes with how many, for which title, and that everything held for it goes", () => {
    expect(deletingLines(deletingBlue)).toStrictEqual([
      m.undo_deletes_sized({
        title,
        count: "10",
        size: bytes(1_073_741_824),
      }),
      whole,
    ]);
    expect(deletingLines({ ...deletingBlue, bytes: null })).toStrictEqual([
      m.undo_deletes({ title, count: "10" }),
      whole,
    ]);
  });

  it("are said as uncounted, with why where the stack says it, where no number could be read", () => {
    expect(
      deletingLines({
        ...deletingBlue,
        files: null,
        uncounted: "Lidarr did not answer.",
      })[0],
    ).toBe(
      "The files held for Blue would be deleted. How many there are could not be read. Lidarr did not answer.",
    );
    expect(deletingLines({ ...deletingBlue, files: null })[0]).toBe(
      "The files held for Blue would be deleted. How many there are could not be read.",
    );
  });

  it("are said to be gone only where the stack says that none stands", () => {
    const why = "Lidarr did not answer.";
    const came: readonly (readonly [unknown, string])[] = [
      [{ outcome: "gone" }, m.undo_deletes_gone({ title })],
      [
        { outcome: "kept", files: 2, bytes: 2048 },
        m.undo_deletes_left({ title, count: "2", size: bytes(2048) }),
      ],
      [
        { outcome: "kept", files: null, bytes: null },
        m.undo_deletes_left_uncounted({ title }),
      ],
      [{ outcome: "unread", why }, m.undo_deletes_unread({ title, why })],
      [{ outcome: "shelved" }, m.undo_deletes_other({ title })],
    ];
    for (const [became, says] of came) {
      expect(
        deletingLines({ ...deletingBlue, became } as Deleting),
      ).toStrictEqual([says]);
    }
  });

  it("mark a change in the history whose undo deletes them, and what became of them there", () => {
    const lines = changeLines({
      ...written,
      deletes_files: true,
      deleted: { ...deletingBlue, became: { outcome: "gone" } },
    });
    expect(lines).toContain(m.history_deletes());
    expect(lines).toContain(m.undo_deletes_gone({ title }));
    expect(changeLines(written)).not.toContain(m.history_deletes());
  });
});
