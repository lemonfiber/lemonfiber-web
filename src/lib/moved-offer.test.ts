import { describe, expect, it } from "vitest";
import { rereadAfter } from "./moved-offer";
import { undone } from "../api/reports";
import type { RefusalCode } from "@lemonfiber/sdk-ts";
import type { Work } from "./work";

/** A record of putting the last repair back. */
const putBack: Work = {
  id: "12",
  doing: "undo",
  scoped: false,
  given: {},
  at: "done",
  job: undefined,
  came: { kind: "undo", report: undone },
};

/** A request turned down under a code. */
const declined = (code: RefusalCode, over: object = {}): Work =>
  ({
    ...putBack,
    at: "declined",
    came: undefined,
    said: { said: "It moved.", remedies: [], own: true, code },
    ...over,
  }) as unknown as Work;

describe("a yes to an undo that deletes something else than was read", () => {
  it("asks for the reading again, and for nothing else that was refused", () => {
    expect(rereadAfter(declined("UNDO-6"))).toStrictEqual({ dry_run: true });
    expect(rereadAfter(declined("UNDO-7"))).toStrictEqual({ dry_run: true });
    expect(rereadAfter(declined("LIFE-10"))).toBeUndefined();
    expect(rereadAfter(declined("UNDO-7", { doing: "reset" }))).toBeUndefined();
  });

  it("never asks again after a reading that was refused, nor after one put back", () => {
    expect(
      rereadAfter(declined("UNDO-7", { given: { dry_run: true } })),
    ).toBeUndefined();
    expect(rereadAfter(putBack)).toBeUndefined();
  });
});
