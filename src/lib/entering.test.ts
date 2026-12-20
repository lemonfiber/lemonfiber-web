import { describe, expect, it } from "vitest";
import {
  changedByEntering,
  entering,
  everyEntering,
  givenForEnter,
  isEntering,
} from "./entering";
import { enteredKey } from "../api/entered";
import { madeSet, values } from "../api/values";

const enter = {
  doing: "settings-secret",
  secret: "gluetun:wireguard-key",
  value: "an-example-key",
} as const;

describe("entering a secret", () => {
  it("is the one request it makes", () => {
    expect(everyEntering).toStrictEqual(["settings-secret"]);
    expect(isEntering("settings-secret")).toBe(true);
    expect(isEntering("settings-set")).toBe(false);
  });

  it("sends the secret and the value typed for it, and asks nothing first", () => {
    expect(givenForEnter(enter)).toStrictEqual({
      secret: "gluetun:wireguard-key",
      value: "an-example-key",
    });
    expect(entering.given(enter)).toStrictEqual(givenForEnter(enter));
    expect(entering.question(enter)).toBeUndefined();
  });

  it("changed the services held back only where a value is held now", () => {
    expect(changedByEntering({ kind: "settings", report: enteredKey })).toBe(
      true,
    );
    const { entered } = enteredKey;
    expect(
      changedByEntering({
        kind: "settings",
        report: {
          ...enteredKey,
          entered:
            entered === undefined || entered === null
              ? null
              : { ...entered, held: false },
        },
      }),
    ).toBe(false);
    expect(changedByEntering({ kind: "settings", report: madeSet })).toBe(
      false,
    );
    expect(changedByEntering({ kind: "settings", report: values })).toBe(false);
    expect(changedByEntering({ kind: "unread" })).toBe(false);
  });
});
