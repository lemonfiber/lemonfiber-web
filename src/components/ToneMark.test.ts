import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import ToneMark from "./ToneMark.svelte";
import { everyTone, severityWord } from "../lib/state";

/** The drawing, with the whitespace the template adds removed. */
function drawing(container: Element): string {
  const svg = container.querySelector("svg");
  return (svg?.innerHTML ?? "").replaceAll(/\s+/g, " ").trim();
}

describe("ToneMark", () => {
  // Colour is the last thing a mark says: the shape has to tell the
  // severities apart in greyscale.
  it("draws a different shape for every severity", () => {
    const drawings = everyTone.map((tone) => {
      const { container } = render(ToneMark, { tone });
      return drawing(container);
    });
    expect(new Set(drawings).size).toBe(everyTone.length);
    for (const d of drawings) expect(d).not.toBe("");
  });

  it.each(everyTone)("says %s to a screen reader when it is named", (tone) => {
    render(ToneMark, { tone, label: severityWord(tone) });
    expect(screen.getByText(severityWord(tone))).toBeInTheDocument();
  });

  it("says nothing when words beside it already do", () => {
    const { container } = render(ToneMark, { tone: "alarm" });
    expect(container.textContent.trim()).toBe("");
  });

  it("keeps the drawing itself out of the reading", () => {
    const { container } = render(ToneMark, {
      tone: "watch",
      label: severityWord("watch"),
    });
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("redraws when the severity changes on screen", async () => {
    const { container, rerender } = render(ToneMark, { tone: "calm" });
    const calm = drawing(container);

    await rerender({ tone: "alarm" });

    expect(drawing(container)).not.toBe(calm);
  });
});
