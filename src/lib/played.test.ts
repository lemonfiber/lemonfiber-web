import { describe, expect, it, vi } from "vitest";
import { deviceAt, deviceOf, PASS, passIn, renewalIn } from "./played";
import type { Keeping } from "./keeping";

/** Built rather than written, so no scanner reads it as a real address. */
const at = (query: string): string =>
  ["https:", "", "door.example.test", `master.m3u8${query}`].join("/");

/** Storage holding `held`, recording what is set. */
function keeping(held: Record<string, string> = {}): Keeping {
  return {
    getItem: (key) => held[key] ?? null,
    setItem: (key, value) => {
      held[key] = value;
    },
  };
}

describe("the pass in an address", () => {
  it("is read from the one parameter a pass travels in", () => {
    expect(passIn(at(`?item=f01&${PASS}=a-pass`))).toBe("a-pass");
  });

  it("is nothing where the address carries none, or is no address", () => {
    expect(passIn(at("?item=f01"))).toBeUndefined();
    expect(passIn("not an address")).toBeUndefined();
  });
});

describe("when a new pass is asked for", () => {
  const now = 1_800_000_000_000;

  it("is half the time left", () => {
    expect(renewalIn(now / 1000 + 120, now)).toBe(60_000);
  });

  it("is never longer than half a pass's life, however slow this clock runs", () => {
    expect(renewalIn(now / 1000 + 3600, now)).toBe(150_000);
  });

  it("is never sooner than ten seconds, however fast this clock runs", () => {
    expect(renewalIn(now / 1000 - 600, now)).toBe(10_000);
  });
});

describe("the device this browser plays on", () => {
  it("is the one it kept for the member", () => {
    const kept = "a-kept-device-1";
    expect(deviceOf(keeping({ [deviceAt("kit")]: kept }), "kit")).toBe(kept);
  });

  it("is a new one, kept, where none was or what was kept is no device id", () => {
    const held: Record<string, string> = { [deviceAt("kit")]: "short" };
    const made = deviceOf(keeping(held), "kit");
    expect(made).toMatch(/^[0-9a-f]{32}$/);
    expect(held[deviceAt("kit")]).toBe(made);
    expect(deviceOf(keeping(held), "kit")).toBe(made);
  });

  it("is kept for each member apart", () => {
    const held: Record<string, string> = {};
    expect(deviceOf(keeping(held), "kit")).not.toBe(
      deviceOf(keeping(held), "sam"),
    );
  });

  it("is a new one each time where this browser keeps nothing, or keeping throws", () => {
    expect(deviceOf(undefined, "kit")).toMatch(/^[0-9a-f]{32}$/);
    const throwing: Keeping = {
      getItem: vi.fn(() => {
        throw new Error("storage is switched off");
      }),
      setItem: vi.fn(),
    };
    expect(deviceOf(throwing, "kit")).toMatch(/^[0-9a-f]{32}$/);
  });
});
