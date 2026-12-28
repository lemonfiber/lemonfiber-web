import { describe, expect, it } from "vitest";
import { MOST, toldWith, type Lines } from "./told";

const after = (said: readonly string[]): Lines =>
  said.reduce<Lines>((lines, line) => toldWith(lines, "5c63", line), {});

describe("what a job said while it ran", () => {
  it("is kept under the job, in the order it was said", () => {
    const lines = toldWith(
      after(["Stopping sonarr.", "Fetching."]),
      "a1",
      "Hi.",
    );
    expect(lines).toStrictEqual({
      "5c63": ["Stopping sonarr.", "Fetching."],
      a1: ["Hi."],
    });
  });

  it("counts on in place, and starts a new line where more than the figures change", () => {
    expect(
      after([
        "Still starting: a, b, 5 seconds.",
        "Still starting: a, b, 10 seconds.",
        "Still starting: b, 15 seconds.",
      ]),
    ).toStrictEqual({
      "5c63": [
        "Still starting: a, b, 10 seconds.",
        "Still starting: b, 15 seconds.",
      ],
    });
  });

  it("keeps no more than its most, the newest ones", () => {
    const words = Array.from({ length: MOST + 2 }, (_, at) =>
      "x".repeat(at + 1),
    );
    expect(after(words)["5c63"]).toStrictEqual(words.slice(2));
  });
});
