import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SPEAKING_EVERY, speaking } from "./speaking";
import { reachedFrom, read } from "../offered.testing";

/** The page as the browser says it is now: shown or hidden. */
function becomes(state: DocumentVisibilityState): void {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => state,
  });
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("a member's page saying it is in use", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    becomes("visible");
    vi.useRealTimers();
  });

  it("says so as it opens", () => {
    const say = vi.fn();
    const stop = speaking(say);

    expect(say).toHaveBeenCalledTimes(1);
    stop();
  });

  it("says so each time it is shown again, and not as it is hidden", () => {
    const say = vi.fn();
    const stop = speaking(say);

    becomes("hidden");
    expect(say).toHaveBeenCalledTimes(1);
    becomes("visible");
    expect(say).toHaveBeenCalledTimes(2);
    stop();
  });

  it("says so a day after it last did while it stays open", () => {
    const say = vi.fn();
    const stop = speaking(say);

    vi.advanceTimersByTime(SPEAKING_EVERY - 1);
    expect(say).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    expect(say).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(SPEAKING_EVERY);
    expect(say).toHaveBeenCalledTimes(3);
    stop();
  });

  it("counts the day again from each time it is shown", () => {
    const say = vi.fn();
    const stop = speaking(say);

    vi.advanceTimersByTime(SPEAKING_EVERY / 2);
    becomes("visible");
    vi.advanceTimersByTime(SPEAKING_EVERY - 1);
    expect(say).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(1);
    expect(say).toHaveBeenCalledTimes(3);
    stop();
  });

  it("says nothing more once stopped", () => {
    const say = vi.fn();
    speaking(say)();

    becomes("visible");
    vi.advanceTimersByTime(SPEAKING_EVERY);
    expect(say).toHaveBeenCalledTimes(1);
  });

  it("waits a day by default", () => {
    expect(SPEAKING_EVERY).toBe(86_400_000);
  });
});

describe("what says a member's page is in use", () => {
  it("is the page a member signs in to, as the session it holds", () => {
    expect(reachedFrom("src/main.ts")).toContain("src/lib/speaking.ts");
    expect(read("src/App.svelte")).toMatch(/\binUse\(/);
  });

  it("is never the worker", () => {
    const worker = [...reachedFrom("src/waking.ts")].map(read).join("\n");

    expect(worker).not.toMatch(/\binUse\b|\bspoken\b|\bspeaking\b|"spoke"/);
  });
});
