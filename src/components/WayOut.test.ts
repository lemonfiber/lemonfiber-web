import { cleanup, render, screen, within } from "@testing-library/svelte";
import type { Problem } from "@lemonfiber/sdk-ts";
import { describe, expect, it } from "vitest";
import { linesIn } from "./lines";
import { wholeIn } from "./whole";
import Said from "./Said.svelte";
import WayOut from "./WayOut.svelte";
import { vocabulary } from "../api/vocabularies";
import { Explained, explainedIn } from "../lib/explained.svelte";
import * as m from "../paraglide/messages.js";

const told = {
  said: "The data location is not there.",
  meaning: "Nothing was started.",
  detail: "/Volumes/Media",
  remedies: [
    { action: "Connect the drive, then start again" },
    {
      action: "Name the location again",
      detail: "lemonfiber config set DATA_ROOT /Volumes/Media",
    },
    { action: "Look at what is stored", detail: null },
  ],
  own: true,
};

const ways = () =>
  within(screen.getByRole("list", { name: m.way_out() })).getAllByRole(
    "listitem",
  );

describe("WayOut", () => {
  it("says what it means and what it names, and gives every way out in order", () => {
    render(WayOut, { told });

    expect(screen.getByText("Nothing was started.")).toBeVisible();
    expect(screen.getByText("/Volumes/Media")).toBeVisible();
    const [first, second, third, ...rest] = ways();
    expect(rest).toEqual([]);
    expect(first).toHaveTextContent(m.way_out_first());
    expect(first).toHaveTextContent("Connect the drive, then start again");
    expect(second).toHaveTextContent(m.way_out_or());
    expect(third).toHaveTextContent(m.way_out_or());
  });

  it("holds each command word for word, on a line of its own", () => {
    render(WayOut, { told });

    const command = screen.getByText(
      "lemonfiber config set DATA_ROOT /Volumes/Media",
    );
    expect(command.tagName).toBe("CODE");
    expect(command.closest("ol")?.querySelectorAll("code")).toHaveLength(1);
  });

  it("draws what lemonfiber sent as text, never as markup", () => {
    const sent = '<img src="x" onerror="alert(1)"><b>now</b>';
    const { container } = render(WayOut, {
      told: {
        said: sent,
        meaning: sent,
        detail: sent,
        remedies: [{ action: sent, detail: sent }],
      },
    });

    expect(container.querySelector("img, b")).toBeNull();
    expect(screen.getAllByText(sent)).toHaveLength(4);
  });

  it("draws nothing where nothing was explained", () => {
    render(WayOut, { told: "It did not start." });
    expect(screen.queryByRole("list")).toBeNull();
    expect(document.body).toHaveTextContent("");
  });

  it("gives no list where there is no way out", () => {
    render(WayOut, { told: { said: "No.", remedies: [] } });
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("shows a command set in a sentence as code, without its backticks", () => {
    render(WayOut, {
      told: {
        said: "No.",
        remedies: [{ action: "Run `lemonfiber up` again" }],
      },
    });
    expect(screen.getByText("lemonfiber up").tagName).toBe("CODE");
    expect(document.body).not.toHaveTextContent("`");
  });

  it("draws its lines the way it was handed, where it was handed one", () => {
    const explained = new Explained();
    explained.hold({ ok: true, value: vocabulary });
    render(WayOut, {
      props: {
        told: { said: "No.", meaning: "Seeding stopped.", remedies: [] },
      },
      context: new Map<symbol, unknown>([
        ...explainedIn(explained),
        linesIn(Said),
      ]),
    });
    expect(screen.getByRole("button", { name: "Seeding" })).toBeVisible();
  });

  /** How a detail is drawn, where `own` says who wrote it. */
  const drawnAs = (detail: string, own?: boolean) => {
    const said = "No.";
    const remedies = [{ action: "Do it", detail }];
    render(WayOut, {
      told: own === undefined ? { said, remedies } : { said, remedies, own },
    });
    return screen.getByText(detail, { normalizer: (one) => one });
  };

  it.each([
    ["lemonfiber seed", true],
    ["lemonfiber seed; other", false],
    ["lemonfiber seed\rother", false],
    ["/Volumes/Media", false],
    ["docker compose restart", false],
  ])(
    "offers %j, which lemonfiber wrote, to be copied: %s",
    (detail, offered) => {
      const drawn = drawnAs(detail, true);
      expect(drawn.classList.contains("copy")).toBe(offered);
      expect(drawn.tagName === "CODE").toBe(offered);
    },
  );

  it.each([false, undefined])(
    "offers no command to be copied where lemonfiber is not known to have written it: %s",
    (own) => {
      const drawn = drawnAs("lemonfiber forget --confirm", own);
      expect(drawn.tagName).toBe("SPAN");
      expect(drawn).not.toHaveClass("copy");
    },
  );

  it("draws what else a refusal holds on the operator's screens, as text, and none of it on a member's", () => {
    const problem: Problem = {
      kind: "failed",
      message: told.said,
      retryAfterSeconds: 8,
    };
    const props = { told: { ...told, problem } };
    const more = () => screen.queryByRole("list", { name: m.way_out_beside() });

    render(WayOut, { props });
    expect(more()).toBeNull();
    cleanup();

    render(WayOut, {
      props,
      context: new Map([wholeIn(() => ["<b>It waits.</b>"])]),
    });
    expect(more()).toHaveTextContent("<b>It waits.</b>");
  });
});
