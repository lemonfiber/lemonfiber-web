import { describe, expect, it } from "vitest";
import { describedOf, descriptionOf } from "./described";

describe("what a setting or a value is for", () => {
  it("is what lemonfiber says, as written", () => {
    expect(descriptionOf({ description: "How many days `x` is kept." })).toBe(
      "How many days `x` is kept.",
    );
  });

  it("is nothing where lemonfiber says nothing", () => {
    expect(descriptionOf({})).toBeUndefined();
    expect(descriptionOf({ description: null })).toBeUndefined();
    expect(descriptionOf({ description: "" })).toBeUndefined();
  });

  it("is given for each value that says it, in their order", () => {
    expect(
      describedOf([
        { value: "on", description: "Carries the plans out." },
        { value: "maybe" },
        { value: "held", description: "Holds the plans." },
      ]),
    ).toStrictEqual([
      { name: "on", description: "Carries the plans out." },
      { name: "held", description: "Holds the plans." },
    ]);
  });
});
