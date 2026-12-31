import { describe, expect, it } from "vitest";
import { explainedBy, refusedBy, refusedFor, sentenceOf } from "./refused";

const remedies = [
  { action: "Connect the drive, then start again" },
  {
    action: "Name the location again",
    detail: "lemonfiber config set DATA_ROOT /Volumes/Media",
  },
];

describe("what a refusal says", () => {
  it("is its sentence alone where it explained nothing", () => {
    const told = refusedBy({ kind: "failed", message: "It did not start." });

    expect(told).toBe("It did not start.");
    expect(sentenceOf(told)).toBe("It did not start.");
    expect(explainedBy(told)).toBeUndefined();
  });

  it("carries what it means, what it names and every way out, in order", () => {
    const told = refusedBy({
      kind: "failed",
      message: "The data location is not there.",
      meaning: "Nothing was started.",
      detail: "ENOENT",
      remedies,
    });

    expect(sentenceOf(told)).toBe("The data location is not there.");
    expect(explainedBy(told)).toEqual({
      said: "The data location is not there.",
      meaning: "Nothing was started.",
      detail: "ENOENT",
      remedies,
      own: true,
    });
  });

  it("is told apart by the name the contract lists its code under", () => {
    const told = refusedBy({
      kind: "failed",
      message: "Docker does not answer.",
      meaning: "Nothing was removed.",
      code: "KEPT-4",
    });
    expect(refusedFor(told, "USE_UNKNOWN")).toBe(true);
    expect(refusedFor(told, "IN_USE")).toBe(false);
    expect(refusedFor("It did not start.", "USE_UNKNOWN")).toBe(false);
    expect(refusedFor(undefined, "USE_UNKNOWN")).toBe(false);
  });

  it("gives no way out where only one of the others came", () => {
    for (const one of [{ meaning: "Nothing changed." }, { detail: "EACCES" }]) {
      const told = refusedBy({ kind: "failed", message: "No.", ...one });

      expect(explainedBy(told)).toEqual({
        said: "No.",
        ...one,
        remedies: [],
        own: true,
      });
    }
  });
});
