import { describe, expect, it } from "vitest";
import { bytes, rate, share, tally } from "./figures";

describe("bytes", () => {
  // Each count beside the text the terminal writes for it.
  it.each([
    [0, "0 B"],
    [512, "512 B"],
    [1023, "1023 B"],
    [1024, "1.0 KiB"],
    [1536, "1.5 KiB"],
    [3 * 1024 ** 2, "3.0 MiB"],
    [10.5 * 1024 ** 3, "10.5 GiB"],
    [2 * 1024 ** 4, "2.0 TiB"],
    [2 * 1024 ** 3 - 1, "2.0 GiB"],
    [1024 ** 3 + 550 * 1024 ** 2, "1.5 GiB"],
    [1024 ** 2 - 1, "1024.0 KiB"],
    [412_000_000_000, "383.7 GiB"],
    [1024 ** 5, "1024.0 TiB"],
  ])("writes %d as the terminal does: %s", (count, written) => {
    expect(bytes(count)).toBe(written);
  });

  // Bytes free measures what is there, and less than none is not a state a
  // disk can be in.
  it("reads a count below nothing as nothing", () => {
    expect(bytes(-1)).toBe("0 B");
  });

  it("counts whole bytes", () => {
    expect(bytes(511.6)).toBe("512 B");
  });
});

describe("rate", () => {
  it("writes a count of bytes a second", () => {
    expect(rate(3 * 1024 ** 2)).toBe("3.0 MiB/s");
    expect(rate(12_000_000)).toBe("11.4 MiB/s");
  });
});

describe("tally", () => {
  it("writes a whole number", () => {
    expect(tally(0)).toBe("0");
    expect(tally(12)).toBe("12");
  });
});

describe("share", () => {
  it("turns a percentage into the share a bar is drawn from", () => {
    expect(share(0)).toBe(0);
    expect(share(62)).toBeCloseTo(0.62);
    expect(share(100)).toBe(1);
  });
});
