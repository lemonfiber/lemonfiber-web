import { render, screen } from "@testing-library/svelte";
import { createRawSnippet, flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import Item from "./Item.svelte";
import { drawn } from "../lib/qr";
import { everyState, toneFor, wordFor } from "../lib/state";
import * as m from "../paraglide/messages.js";

const actions = createRawSnippet(() => ({
  render: () => `<button type="button">Fix it for me</button>`,
}));

const more = createRawSnippet(() => ({
  render: () => `<p>Two downloads are still coming down.</p>`,
}));

const stuck = {
  state: "stopped",
  eyebrow: "Needs you",
  title: "A download is stuck, and won't try again on its own",
  prose:
    "It finished downloading but couldn't be filed into your library. It failed twice, so Sonarr gave up.",
} as const;

const refusal = {
  said: "The data location is not there.",
  meaning: "Nothing was started.",
  remedies: [
    { action: "Connect the drive" },
    { action: "Name the location again", detail: "lemonfiber settings" },
  ],
  own: true,
};

describe("Item", () => {
  it("heads the row with what happened", () => {
    render(Item, stuck);
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent(
      stuck.title,
    );
  });

  it("says the state in the row's own words", () => {
    render(Item, stuck);
    expect(screen.getByText(stuck.eyebrow)).toBeInTheDocument();
  });

  it("carries the prose that says what it means", () => {
    render(Item, stuck);
    expect(screen.getByText(stuck.prose)).toBeInTheDocument();
  });

  it("marks the row with the trust behind it", () => {
    render(Item, stuck);
    expect(
      screen.getByRole("img", { name: wordFor("stopped") }),
    ).toBeInTheDocument();
  });

  it("offers the actions it was given", () => {
    render(Item, { ...stuck, actions });
    expect(
      screen.getByRole("button", { name: "Fix it for me" }),
    ).toBeInTheDocument();
  });

  it("says what else it was given under its lines", () => {
    render(Item, { ...stuck, more });
    expect(
      screen.getByText("Two downloads are still coming down."),
    ).toBeInTheDocument();
  });

  it("says what it leaves behind it, and draws no list of that where it is not told", () => {
    const lines = { named: "What it came to", said: ["Stopped: lidarr."] };
    const { rerender } = render(Item, { ...stuck, lines });
    expect(screen.queryByRole("list", { name: m.left_heading() })).toBeNull();
    void rerender({
      ...stuck,
      lines: {
        ...lines,
        left: [
          {
            said: "A scheduled run of recyclarr is still going.",
            act: "This command ends it sooner.",
            commands: ["docker stop 3f2a9c0b1d4e"],
          },
        ],
      },
    });
    flushSync();
    expect(
      screen.getByRole("list", { name: m.left_heading() }),
    ).toHaveTextContent("docker stop 3f2a9c0b1d4e");
  });

  it("lists what more there is to say, one fact a line, under its name", () => {
    render(Item, {
      ...stuck,
      lines: {
        named: "What it came to",
        said: ["Started: radarr.", "Stopped: lidarr."],
      },
    });

    const list = screen.getByRole("list", { name: "What it came to" });
    expect(
      [...list.querySelectorAll("li")].map((line) => line.textContent),
    ).toStrictEqual(["Started: radarr.", "Stopped: lidarr."]);
  });

  it("lists nothing where there is nothing more to say", () => {
    render(Item, stuck);
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("offers nothing where there is nothing to press", () => {
    const { container } = render(Item, stuck);
    expect(container.querySelector(".acts")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("the severity a row carries", () => {
  it.each(everyState)(
    "terminates %s in a port of its own severity",
    (state) => {
      const { container } = render(Item, { ...stuck, state });
      const tone = toneFor(state);
      expect(container.querySelector(".port")?.classList.contains(tone)).toBe(
        tone !== "calm",
      );
    },
  );

  // The eyebrow beside the port already says what the port means.
  it("leaves the port's drawing unannounced", () => {
    const { container } = render(Item, stuck);
    const drawings = container.querySelectorAll("svg[aria-hidden='true']");
    expect(drawings).toHaveLength(1);
  });

  it("tints only the row that wants you now", () => {
    const { container } = render(Item, { ...stuck, state: "known" });
    expect(container.querySelector(".item.alarm")).toBeNull();
  });

  it("tints the row that wants you now", () => {
    const { container } = render(Item, stuck);
    expect(container.querySelector(".item.alarm")).not.toBeNull();
  });
});

describe("what a row hands to somebody", () => {
  const codes = [
    {
      text: ["http:", "", "lemonfiber.local:5055", "join", "7f3a"].join("/"),
      label: "Code: sign in",
    },
    {
      text: ["http:", "", "lemonfiber.local:5056", "decline", "4b2d"].join("/"),
      label: "Code: decline",
    },
  ] as const;

  it("draws each as a code from exactly its text, named for a reader who cannot see it", () => {
    render(Item, { ...stuck, codes });
    for (const { text, label } of codes) {
      expect(
        screen.getByRole("img", { name: label }).querySelector("path"),
      ).toHaveAttribute("d", drawn(text).path);
    }
  });

  it("draws no code where it is handed none, or an empty list", () => {
    for (const handed of [undefined, []]) {
      const { container, unmount } = render(Item, { ...stuck, codes: handed });
      expect(container.querySelector("svg.code")).toBeNull();
      unmount();
    }
  });
});

describe("when a row's state changes while it is on screen", () => {
  it("changes its mark and its port together", async () => {
    const { container, rerender } = render(Item, { ...stuck, state: "known" });
    expect(container.querySelector(".item.alarm")).toBeNull();

    await rerender({ state: "stopped" });

    expect(container.querySelector(".item.alarm")).not.toBeNull();
    expect(
      screen.getByRole("img", { name: wordFor("stopped") }),
    ).toBeInTheDocument();
  });

  it("draws a refusal with every way out and the command that takes it", () => {
    render(Item, { ...stuck, prose: refusal });
    expect(screen.getByText(refusal.said)).toBeInTheDocument();
    expect(screen.getByText(refusal.meaning)).toBeInTheDocument();
    expect(screen.getByText("Connect the drive")).toBeInTheDocument();
    expect(screen.getByText("lemonfiber settings").tagName).toBe("CODE");
  });
});
