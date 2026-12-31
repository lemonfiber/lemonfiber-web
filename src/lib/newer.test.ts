import { describe, expect, it } from "vitest";
import { EXAMPLES } from "@lemonfiber/sdk-ts/examples";
import { API_VERSION, type Envelope } from "@lemonfiber/sdk-ts";
import { outcomeOf } from "../api/outcome";
import { codesOf, linesOf } from "./came";
import { failureOf } from "./failed";
import { confessions, nameOf, newerOf, slips, wordsOf } from "../newer.testing";

/** What a record says of an answer of `kind` holding `data`. */
function saidOf(kind: string, data: unknown): readonly string[] {
  const came = outcomeOf({
    api_version: API_VERSION,
    kind,
    data,
  } as unknown as Envelope);
  codesOf(came);
  failureOf(came);
  return linesOf(came);
}

describe("what a record says of a report holding a word this console was not built with", () => {
  it("is every line it says otherwise, and never a known word for the new one", () => {
    const faults: string[] = [];
    for (const [kind, { answer }] of Object.entries(EXAMPLES)) {
      const usual = saidOf(kind, answer.data).join("\n");
      for (const word of wordsOf(kind)) {
        const lines = saidOf(kind, newerOf(kind, word).data);
        const text = lines.join("\n");
        const isSaid = confessions(text) > confessions(usual);
        if (
          slips(text) > slips(usual) ||
          lines.includes("") ||
          (text !== usual && !isSaid)
        ) {
          faults.push(`${kind}: ${nameOf(word)}`);
        }
      }
    }
    expect(faults).toStrictEqual([]);
  });
});
